// ══════════════════════════════════════════════════════════════
//  SOLUTION 26 · SQL WITH SQLITE
//  Run: bun advanced/26-sql-with-sqlite/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     CREATE, INSERT, SELECT, JOIN, GROUP BY, transactions
//  USES AGAIN   custom errors (12), reduce and grouping (08), REST (24), validation (25)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";

const db = new DatabaseSync(":memory:");

// 1. Create two tables:
//      users      id, email (required, unique)
//      expenses   id, user_id (points at users, required), category (required),
//                 amount (whole number, required, above 0)
//    Deleting a user must delete their expenses as well.
const schema = `
  CREATE TABLE users (
    id    INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE
  );
  CREATE TABLE expenses (
    id       INTEGER PRIMARY KEY,
    user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    amount   INTEGER NOT NULL CHECK (amount > 0)
  );
  CREATE INDEX expenses_user ON expenses (user_id); -- we always search by user
`;
if (schema) db.exec(schema);

// 2. Add a user and return the id.
function addUser(email) {
  return db.prepare("INSERT INTO users (email) VALUES (?)").run(email).lastInsertRowid;
}

// 3. Add many expenses [{ category, amount }] for one user. All or nothing: when
//    one of them is invalid, none may be saved, and the error is thrown again.
function addExpenses(userId, expenses) {
  const insert = db.prepare("INSERT INTO expenses (user_id, category, amount) VALUES (?, ?, ?)");
  db.exec("BEGIN");
  try {
    for (const { category, amount } of expenses) insert.run(userId, category, amount);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK"); // also removes the good ones that came before
    throw error;
  }
}

// 4. Total per category for one user, highest first:
//    [{ category: "rent", total: 900 }, { category: "food", total: 300 }]
function totals(userId) {
  return db
    .prepare(`
      SELECT category, SUM(amount) AS total
      FROM expenses
      WHERE user_id = ?
      GROUP BY category
      ORDER BY total DESC
    `)
    .all(userId)
    .map((row) => ({ ...row })); // plain objects, which are easier to compare and print
}

// 5. Every user with the number of their expenses, also users who have none.
//    [{ email, count }] sorted by email. Hint: LEFT JOIN keeps rows without a partner,
//    and COUNT(expenses.id) does not count the empty ones.
function userCounts() {
  return db
    .prepare(`
      SELECT users.email, COUNT(expenses.id) AS count
      FROM users
      LEFT JOIN expenses ON expenses.user_id = users.id
      GROUP BY users.id
      ORDER BY users.email
    `)
    .all()
    .map((row) => ({ ...row }));
}

// 6. DELETE /expenses/:id → 204, or 404 with { error: "Expense not found" }.
//    Use only one SQL statement. Hint: run() tells you how many rows changed.
const app = new Hono();
app.delete("/expenses/:id", (c) => {
  const { changes } = db.prepare("DELETE FROM expenses WHERE id = ?").run(Number(c.req.param("id")));
  return changes === 1 ? c.body(null, 204) : c.json({ error: "Expense not found" }, 404);
});

// ── Checks: do not change anything below ──────────────────────
const fails = (action) => { try { action(); return "accepted"; } catch { return "refused"; } };
const count = () => db.prepare("SELECT COUNT(*) AS n FROM expenses").get().n;

check("1 + 2. users, and no email twice", () => [Number(addUser("ravi@x.y")), Number(addUser("asha@x.y")), fails(() => { if (!addUser("asha@x.y")) return; })], [1, 2, "refused"]);
check("3. all or nothing", () => { addExpenses(2, [{ category: "food", amount: 100 }, { category: "rent", amount: 900 }, { category: "food", amount: 200 }]); const result = fails(() => addExpenses(2, [{ category: "fun", amount: 50 }, { category: "fun", amount: -1 }])); return [result, count()]; }, ["refused", 3]);
check("4. totals", () => totals(2), [{ category: "rent", total: 900 }, { category: "food", total: 300 }]);
check("5. counts, zero included", () => userCounts(), [{ email: "asha@x.y", count: 3 }, { email: "ravi@x.y", count: 0 }]);
check("6. delete once, then 404", async () => [(await app.request("/expenses/1", { method: "DELETE" })).status, await (await app.request("/expenses/1", { method: "DELETE" })).json()], [204, { error: "Expense not found" }]);
check("7. deleting a user removes their expenses", () => { db.prepare("DELETE FROM users WHERE id = 2").run(); return count(); }, 0);
