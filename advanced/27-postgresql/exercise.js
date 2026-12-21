// ══════════════════════════════════════════════════════════════
//  EXERCISE 27 · POSTGRESQL
//  Run: bun advanced/27-postgresql/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     pools, RETURNING, upsert, atomic updates, sql.begin
//  USES AGAIN   custom errors (12), Promise.allSettled (17), REST (24), Zod (25), SQL (26)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d
import { Hono } from "hono";
import postgres from "postgres";
import * as z from "zod";

const sql = postgres(process.env.DATABASE_URL ?? "postgres://learn:learn@localhost:5432/learn", { onnotice: () => {}, connect_timeout: 5 });

// Given: a fresh pair of tables for a wallet app.
await sql`DROP SCHEMA IF EXISTS exercise27 CASCADE`;
await sql`CREATE SCHEMA exercise27`;
await sql`CREATE TABLE exercise27.wallets (
  owner   text PRIMARY KEY,
  balance integer NOT NULL DEFAULT 0 CONSTRAINT enough_money CHECK (balance >= 0)
)`;
await sql`CREATE TABLE exercise27.transfers (
  id     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sender text NOT NULL REFERENCES exercise27.wallets(owner),
  receiver text NOT NULL REFERENCES exercise27.wallets(owner),
  amount integer NOT NULL CHECK (amount > 0),
  created_at timestamptz NOT NULL DEFAULT now()
)`;

// 1. Add money to a wallet and return the new balance. Create the wallet when it
//    does not exist yet. One statement: INSERT ... ON CONFLICT ... RETURNING
async function deposit(owner, amount) {
  // your code here
}

// 2. Move money in a transaction: take it, give it, and write a row into transfers.
//    Return the id of the transfer. Throw an Error with a status when
//      the sender has too little money     → "Not enough money", 409
//      one of the wallets does not exist   → "Wallet not found", 404
//    Change both wallets in alphabetical order of the owner. Why: two opposite
//    transfers at the same time could otherwise wait for each other (a "deadlock").
async function transfer(sender, receiver, amount) {
  // your code here
}

// 3. The last transfers of one person, newest first, at most `limit`:
//    [{ direction: "out" or "in", other: "ravi", amount: 30 }]
//    Hint: CASE WHEN sender = ${owner} THEN 'out' ELSE 'in' END AS direction
async function history(owner, limit) {
  // your code here
}

// 4. POST /transfers with { sender, receiver, amount }
//      201 { id }     400 { error: "Invalid input" } (amount: whole number above 0)
//      Errors from transfer() become their own status with { error: message }.
const app = new Hono();
// your code here

// ── Checks: do not change anything below ──────────────────────
const balances = async () => Object.fromEntries((await sql`SELECT owner, balance FROM exercise27.wallets ORDER BY owner`).map((row) => [row.owner, row.balance]));
const errorOf = (promise) => promise.then(() => "no error", (error) => [error.status, error.message]);
const post = async (body) => { const response = await app.request("/transfers", { method: "POST", body: JSON.stringify(body) }); return [response.status, await response.json()]; };

check("1. deposit creates and adds", async () => [await deposit("asha", 70), await deposit("asha", 30), await deposit("ravi", 10)], [70, 100, 10]);
check("2a. a transfer moves money", async () => [typeof (await transfer("asha", "ravi", 40)), await balances()], ["number", { asha: 60, ravi: 50 }]);
check("2b. nothing changes when it fails", async () => [await errorOf(transfer("asha", "ravi", 999)), await errorOf(transfer("asha", "nobody", 5)), await balances()], [[409, "Not enough money"], [404, "Wallet not found"], { asha: 60, ravi: 50 }]);
check("2c. 20 opposite transfers at once", async () => { const all = await Promise.allSettled(Array.from({ length: 20 }, (_, n) => (n % 2 ? transfer("asha", "ravi", 5) : transfer("ravi", "asha", 5)))); return [all.filter((result) => result.status === "fulfilled").length, await balances()]; }, [20, { asha: 60, ravi: 50 }]);
check("3. history", async () => { await transfer("ravi", "asha", 1); await transfer("asha", "ravi", 2); return history("asha", 2); }, [{ direction: "out", other: "ravi", amount: 2 }, { direction: "in", other: "ravi", amount: 1 }]);
check("4. the API", async () => [(await post({ sender: "asha", receiver: "ravi", amount: 1 }))[0], await post({ sender: "asha", receiver: "ravi", amount: -5 }), await post({ sender: "asha", receiver: "ravi", amount: 9999 })], [201, [400, { error: "Invalid input" }], [409, { error: "Not enough money" }]]);
