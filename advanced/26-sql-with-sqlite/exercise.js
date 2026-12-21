// ══════════════════════════════════════════════════════════════
//  EXERCISE 26 · SQL WITH SQLITE
//  Run: bun advanced/26-sql-with-sqlite/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     CREATE, INSERT, SELECT, JOIN, GROUP BY, transactions
//  USES AGAIN   custom errors (12), reduce and grouping (08), REST (24), validation (25)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

import { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";

const db = new DatabaseSync(":memory:");

// 1. Create two tables:
//      users      id, email (required, unique)
//      expenses   id, user_id (points at users, required), category (required),
//                 amount (whole number, required, above 0)
//    Deleting a user must delete their expenses as well.
const schema = undefined;
if (schema) db.exec(schema);

// 2. Add a user and return the id.
function addUser(email) {
  // your code here
}

// 3. Add many expenses [{ category, amount }] for one user. All or nothing: when
//    one of them is invalid, none may be saved, and the error is thrown again.
function addExpenses(userId, expenses) {
  // your code here
}

// 4. Total per category for one user, highest first:
//    [{ category: "rent", total: 900 }, { category: "food", total: 300 }]
function totals(userId) {
  // your code here
}

// 5. Every user with the number of their expenses, also users who have none.
//    [{ email, count }] sorted by email. Hint: LEFT JOIN keeps rows without a partner,
//    and COUNT(expenses.id) does not count the empty ones.
function userCounts() {
  // your code here
}

// 6. DELETE /expenses/:id → 204, or 404 with { error: "Expense not found" }.
//    Use only one SQL statement. Hint: run() tells you how many rows changed.
const app = new Hono();
// your code here

// ── Checks: do not change anything below ──────────────────────
const fails = (action) => { try { action(); return "accepted"; } catch { return "refused"; } };
const count = () => db.prepare("SELECT COUNT(*) AS n FROM expenses").get().n;

check("1 + 2. users, and no email twice", () => [Number(addUser("ravi@x.y")), Number(addUser("asha@x.y")), fails(() => { if (!addUser("asha@x.y")) return; })], [1, 2, "refused"]);
check("3. all or nothing", () => { addExpenses(2, [{ category: "food", amount: 100 }, { category: "rent", amount: 900 }, { category: "food", amount: 200 }]); const result = fails(() => addExpenses(2, [{ category: "fun", amount: 50 }, { category: "fun", amount: -1 }])); return [result, count()]; }, ["refused", 3]);
check("4. totals", () => totals(2), [{ category: "rent", total: 900 }, { category: "food", total: 300 }]);
check("5. counts, zero included", () => userCounts(), [{ email: "asha@x.y", count: 3 }, { email: "ravi@x.y", count: 0 }]);
check("6. delete once, then 404", async () => [(await app.request("/expenses/1", { method: "DELETE" })).status, await (await app.request("/expenses/1", { method: "DELETE" })).json()], [204, { error: "Expense not found" }]);
check("7. deleting a user removes their expenses", () => { db.prepare("DELETE FROM users WHERE id = 2").run(); return count(); }, 0);
