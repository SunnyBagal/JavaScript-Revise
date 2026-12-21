// ══════════════════════════════════════════════════════════════
//  LESSON 26 · SQL WITH SQLITE
//  Run: bun advanced/26-sql-with-sqlite/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A database keeps data safe on disk, and SQL is how you ask for it.
//
//  PICTURE   Tables are connected by ids
//
//      authors                         books
//      ┌────┬───────────┐              ┌────┬───────────┬───────────┬───────┐
//      │ id │ name      │              │ id │ title     │ author_id │ price │
//      ├────┼───────────┤              ├────┼───────────┼───────────┼───────┤
//      │ 1  │ Haverbeke │ ◀─────────── │ 1  │ Eloquent  │ 1         │ 900   │
//      │ 2  │ Hunt      │ ◀─────────── │ 2  │ Pragmatic │ 2         │ 1200  │
//      └────┴───────────┘              └────┴───────────┴───────────┴───────┘
//        primary key                                 foreign key
//
//  WHY SQLITE FIRST   It is one file, with no server and nothing to install. The SQL
//                     you learn here is nearly the same in PostgreSQL (lesson 27).

import { DatabaseSync } from "node:sqlite"; // SQLite, built into Bun and Node

// ":memory:" lives in RAM and is gone when the program ends. For a real file
// write "app.db" instead.
const db = new DatabaseSync(":memory:");

// ── 1. CREATE TABLE ───────────────────────────────────────────

// The rules live in the database. Why: they hold for every program that ever
// writes to it, also for the one with a bug.
db.exec(`
  CREATE TABLE authors (
    id    INTEGER PRIMARY KEY,         -- unique number, filled in automatically
    name  TEXT NOT NULL UNIQUE         -- must exist, no two the same
  );

  CREATE TABLE books (
    id         INTEGER PRIMARY KEY,
    title      TEXT NOT NULL,
    price      INTEGER NOT NULL CHECK (price >= 0),
    author_id  INTEGER NOT NULL REFERENCES authors(id) ON DELETE CASCADE
                                       -- has to point at a real author,
                                       -- and disappears together with them
  );
`);

// ── 2. INSERT with placeholders ───────────────────────────────

// prepare compiles the SQL once, run executes it as often as you like.
// ? is a placeholder. The value travels separately from the SQL text.
const addAuthor = db.prepare("INSERT INTO authors (name) VALUES (?)");
const haverbeke = addAuthor.run("Haverbeke").lastInsertRowid; // the id it was given
const hunt = addAuthor.run("Hunt").lastInsertRowid;

const addBook = db.prepare("INSERT INTO books (title, price, author_id) VALUES (?, ?, ?)");
addBook.run("Eloquent JavaScript", 900, haverbeke);
addBook.run("Pragmatic Programmer", 1200, hunt);
addBook.run("Pragmatic Thinking", 700, hunt);

//    SQL INJECTION: never build SQL by gluing text together
//
//    `SELECT * FROM users WHERE name = '${input}'`
//    input:  ' OR '1'='1
//    result: SELECT * FROM users WHERE name = '' OR '1'='1'    ← every user!
//
//    With ? the input is only ever data. It cannot turn into a command.

// ── 3. SELECT ─────────────────────────────────────────────────

console.log("1. SELECT");

// all() gives a list of objects, get() one object or undefined.
console.table(db.prepare("SELECT id, title, price FROM books WHERE price < ? ORDER BY price DESC LIMIT 10").all(1000));
console.log(db.prepare("SELECT title FROM books WHERE id = ?").get(1).title);

//    SELECT   which columns     WHERE      which rows
//    FROM     which table       ORDER BY   in which order
//    LIMIT    at most how many  LIKE 'a%'  starts with a

// ── 4. UPDATE and DELETE ──────────────────────────────────────

console.log("\n2. UPDATE");

// Never forget WHERE. Without it, every row in the table changes.
const { changes } = db.prepare("UPDATE books SET price = price - 100 WHERE id = ?").run(1);
console.log(changes); // 1  changes = 0 would mean "no such book", so your 404

// ── 5. JOIN: put tables together ──────────────────────────────

console.log("\n3. JOIN");

// For each book, find the author whose id matches.
console.table(
  db.prepare(`
    SELECT books.title, authors.name AS author
    FROM books
    JOIN authors ON authors.id = books.author_id
    ORDER BY books.title
  `).all(),
);

// ── 6. GROUP BY: numbers per group ────────────────────────────

console.log("\n4. GROUP BY");

// The database does reduce (lesson 08) for you, on millions of rows.
console.table(
  db.prepare(`
    SELECT authors.name, COUNT(*) AS books, AVG(price) AS average
    FROM books JOIN authors ON authors.id = books.author_id
    GROUP BY authors.id
    ORDER BY books DESC
  `).all(),
);

// ── 7. Transactions: all or nothing ───────────────────────────

console.log("\n5. Transactions");

db.exec("CREATE TABLE accounts (name TEXT PRIMARY KEY, balance INTEGER NOT NULL CHECK (balance >= 0))");
db.exec("INSERT INTO accounts VALUES ('asha', 100), ('ravi', 0)");

//    BEGIN ─▶ add to ravi ─▶ take from asha ─▶ COMMIT     both are saved
//                                   ✗ ───────▶ ROLLBACK   as if nothing happened
function transfer(from, to, amount) {
  db.exec("BEGIN IMMEDIATE"); // from here on, nothing is final
  try {
    db.prepare("UPDATE accounts SET balance = balance + ? WHERE name = ?").run(amount, to);
    db.prepare("UPDATE accounts SET balance = balance - ? WHERE name = ?").run(amount, from); // CHECK may fail
    db.exec("COMMIT"); // make both permanent at the same moment
  } catch (error) {
    db.exec("ROLLBACK"); // undo everything since BEGIN
    throw error;
  }
}

transfer("asha", "ravi", 30);
try {
  transfer("asha", "ravi", 5000); // more than she has
} catch (error) {
  console.log("refused:", error.message);
}
console.table(db.prepare("SELECT * FROM accounts").all()); // 70 and 30: no money invented

// ── 8. Indexes: from slow to fast ─────────────────────────────

console.log("\n6. Indexes");

const plan = () => db.prepare("EXPLAIN QUERY PLAN SELECT * FROM books WHERE author_id = 2").get().detail;
console.log(plan()); // SCAN books: reads every row

// An index is a sorted list on the side, like the index of a book (lesson 13).
db.exec("CREATE INDEX books_author ON books (author_id)");
console.log(plan()); // SEARCH books USING INDEX: jumps straight there

// Rule of thumb: index the columns in WHERE, JOIN and ORDER BY. Not all of
// them, because every index makes writing a little slower.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    UPDATE without WHERE      changes every row
//    a query inside a loop     100 books = 100 queries. Use one JOIN ("N+1 problem")
//    text glued into SQL       SQL injection. Always use placeholders.
//
//  NEXT  Open exercise.js in this folder.
