// ══════════════════════════════════════════════════════════════
//  LESSON 27 · POSTGRESQL
//  First: docker compose up -d
//  Run:   bun advanced/27-postgresql/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   PostgreSQL is a database server: many programs, many users, one safe
//                place for the data. It is the usual first choice for a backend.
//
//  PICTURE
//
//      SQLite                         PostgreSQL
//
//      your app ──▶ app.db            app 1 ──┐
//      (one file, one computer)       app 2 ──┼──▶ port 5432 ──▶ server ──▶ disk
//                                     app 3 ──┘
//
//      A connection is slow to open, so a POOL keeps some open and lends them out:
//
//      requests  ○ ○ ○ ○ ○ ○  ──▶  pool [▣ ▣ ▣]  ──▶  PostgreSQL

import postgres from "postgres"; // "postgres.js", a fast client with safe SQL templates

// ── 1. Connect ────────────────────────────────────────────────

//    postgres://  learn : learn  @ localhost : 5432 / learn
//                 user    password  computer    port   database
const url = process.env.DATABASE_URL ?? "postgres://learn:learn@localhost:5432/learn";

const sql = postgres(url, {
  max: 10, // pool size: at most 10 connections
  connect_timeout: 5, // seconds, so a dead server does not block us for long
  onnotice: () => {}, // hide messages such as "table does not exist, skipping"
});

try {
  await sql`SELECT 1`; // the cheapest question there is: are you there?
} catch (error) {
  console.log(`PostgreSQL does not answer (${error.code}). Start it with: docker compose up -d`);
  process.exit(1);
}
console.log("1. Connected");

// ── 2. Tables with better types ───────────────────────────────

// A schema is a folder for tables. This lesson stays inside its own.
await sql`DROP SCHEMA IF EXISTS lesson27 CASCADE`;
await sql`CREATE SCHEMA lesson27`;

await sql`
  CREATE TABLE lesson27.products (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- counts up by itself
    name       text NOT NULL UNIQUE,
    price      integer NOT NULL CHECK (price > 0),               -- paise, never decimals
    stock      integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
    details    jsonb NOT NULL DEFAULT '{}',                      -- JSON you can search in
    created_at timestamptz NOT NULL DEFAULT now()                -- a moment, stored in UTC
  )
`;

// ── 3. Queries ────────────────────────────────────────────────

console.log("\n2. Insert and select");

// This looks like text with ${ }, but it is not glued together. The library sends
// SQL and values separately, so SQL injection cannot happen.
// RETURNING hands back the new row. No second query needed.
const name = "Notebook";
const [created] = await sql`
  INSERT INTO lesson27.products (name, price, stock)
  VALUES (${name}, ${6000}, ${20})
  RETURNING id, name, created_at
`;
console.log(created); // created_at is already a Date

// Many rows in one query. Why: 1 trip to the database instead of 2.
const more = [
  { name: "Pen", price: 1000, stock: 100, details: { colour: "blue", refill: true } },
  { name: "Bag", price: 90000, stock: 3, details: { colour: "black" } },
];
await sql`INSERT INTO lesson27.products ${sql(more)}`; // turns the list into columns and values

const cheap = await sql`SELECT name, price FROM lesson27.products WHERE price < ${10000} ORDER BY price`;
console.table(cheap.map((row) => ({ ...row })));

// ── 4. Searching inside JSON ──────────────────────────────────

console.log("3. jsonb");

// ->> takes a field out of the JSON, as text.
const blue = await sql`SELECT name FROM lesson27.products WHERE details->>'colour' = 'blue'`;
console.log(blue.map((row) => row.name)); // [ 'Pen' ]
// Why: fixed data gets columns. Only data that differs per row goes into jsonb.

// ── 5. Upsert: insert or update ───────────────────────────────

console.log("\n4. Upsert");

// When the name exists already, change the stock instead of failing.
// EXCLUDED is the row that we tried to insert.
const [upserted] = await sql`
  INSERT INTO lesson27.products (name, price, stock) VALUES ('Pen', 1000, 50)
  ON CONFLICT (name) DO UPDATE SET stock = products.stock + EXCLUDED.stock
  RETURNING name, stock
`;
console.log({ ...upserted }); // stock 150

// ── 6. Two customers, one last item ───────────────────────────

console.log("\n5. Race conditions");

//    WRONG   read stock → 1       both customers read 1,
//            is it > 0? yes       both say yes,
//            write stock 0        both buy. One of them gets nothing.
//
//    RIGHT   check and change in ONE statement. The database lets them in one by one.
async function buy(product) {
  const rows = await sql`
    UPDATE lesson27.products SET stock = stock - 1
    WHERE name = ${product} AND stock > 0
    RETURNING stock
  `;
  return rows.length === 1; // no row changed means: sold out
}
const results = await Promise.all(Array.from({ length: 5 }, () => buy("Bag"))); // 5 buyers, 3 bags
console.log(results.filter(Boolean).length, "of 5 buyers got a bag"); // 3

// ── 7. Transactions ───────────────────────────────────────────

console.log("\n6. Transactions");

await sql`CREATE TABLE lesson27.orders (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, product text NOT NULL)`;

try {
  // sql.begin lends you one connection. When the function throws, everything is undone.
  // Inside, always use tx, not sql, or the query runs outside the transaction.
  await sql.begin(async (tx) => {
    await tx`INSERT INTO lesson27.orders (product) VALUES ('Notebook')`;
    await tx`UPDATE lesson27.products SET stock = stock - 500 WHERE name = 'Notebook'`; // CHECK fails
  });
} catch (error) {
  console.log(error.code, error.constraint_name); // 23514 products_stock_check
}
const [{ count }] = await sql`SELECT count(*)::int AS count FROM lesson27.orders`;
console.log("orders:", count); // 0  the order is gone as well

//    ERROR CODES WORTH KNOWING
//    23505   unique violation        → answer 409
//    23503   foreign key violation   → answer 400 or 404
//    23514   CHECK failed            → answer 400

// ── 8. Say goodbye ────────────────────────────────────────────

await sql.end(); // closes the pool. Without it the program would not end.

// ── WHAT NEXT IN REAL PROJECTS ────────────────────────────────
//
//    migrations     numbered files that change your tables step by step, kept in Git
//    Bun.sql        almost the same client, built into Bun
//    EXPLAIN ANALYZE SELECT ...   why is this query slow?
//    look inside    docker compose exec postgres psql -U learn
//
//  NEXT  Open exercise.js in this folder.
