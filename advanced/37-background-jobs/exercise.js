// ══════════════════════════════════════════════════════════════
//  EXERCISE 37 · BACKGROUND JOBS WITH BULLMQ
//  Run: bun advanced/37-background-jobs/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     Queue, Worker, attempts, backoff, job ids, idempotency
//  USES AGAIN   closures (11), Map and Set (13), Hono and Zod (24, 25), Redis (30)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d
import { Queue, UnrecoverableError, Worker } from "bullmq";
import { Hono } from "hono";
import * as z from "zod";

const connection = { host: "localhost", port: 6379 };
const name = `exercise37-${crypto.randomUUID().slice(0, 8)}`; // a fresh queue for every run

// The world outside: a payment provider that fails now and then. Given.
const provider = {
  calls: 0,
  failNext: 0,
  charge(amount) {
    this.calls++;
    if (this.failNext > 0) { this.failNext--; throw new Error("provider is down"); }
    return `receipt for ${amount}`;
  },
};
const receipts = new Map(); // orderId → receipt. Stands for a table in your database.

// 1. The queue. Default options for every job: 4 attempts, exponential backoff starting
//    at 20 ms, and keep only the newest 100 completed jobs.
const payments = new Queue(name, {
  connection,
  // your code here
});

// 2. The work itself. data is { orderId, amount }.
//      amount above 10000                 → give up at once: UnrecoverableError "Limit exceeded"
//      a receipt for the order exists     → return it, do NOT charge again
//      otherwise                          → provider.charge(amount), store and return the receipt
async function processPayment(job) {
  // your code here
}
const worker = new Worker(name, processPayment, { connection });
worker.on("error", () => {});

// 3. The API answers at once and never waits for the provider.
//      POST /payments { orderId, amount }  → 202 { jobId }  (202 = accepted, not done yet)
//                                            Bad input → 400. amount: whole number above 0.
//      The same orderId twice must create only one job. Use it in the jobId: `pay-${orderId}`
//      GET /payments/:jobId                → { state } plus `receipt` when completed, or
//                                            `reason` when failed. Unknown → 404.
//      Hints: payments.getJob(id), job.getState(), job.returnvalue, job.failedReason
const app = new Hono();
// your code here

// ── Checks: do not change anything below ──────────────────────
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const call = async (method, path, body) => { const response = await app.request(path, { method, body: body && JSON.stringify(body) }); return [response.status, await response.json()]; };
const finished = async (id) => { for (let n = 0; n < 60; n++) { const [, body] = await call("GET", `/payments/${id}`); if (["completed", "failed"].includes(body.state)) return body; await wait(25); } return "never finished"; };

check("1. the options", () => { const options = payments.defaultJobOptions; return [options.attempts, options.backoff, options.removeOnComplete]; }, [4, { type: "exponential", delay: 20 }, 100]);
check("3a. accepted at once, finished later", async () => [await call("POST", "/payments", { orderId: "1", amount: 50 }), await finished("pay-1")], [[202, { jobId: "pay-1" }], { state: "completed", receipt: "receipt for 50" }]);
check("2a. survives two failures", async () => { provider.failNext = 2; await call("POST", "/payments", { orderId: "2", amount: 70 }); return finished("pay-2"); }, { state: "completed", receipt: "receipt for 70" });
check("2b. too much is refused after one try", async () => { await call("POST", "/payments", { orderId: "3", amount: 10_001 }); const result = await finished("pay-3"); return [result, (await payments.getJob("pay-3")).attemptsMade]; }, [{ state: "failed", reason: "Limit exceeded" }, 1]);
check("2c. a job that runs twice charges once", async () => { const before = provider.calls; const job = { data: { orderId: "twice", amount: 5 } }; const both = [await processPayment(job), await processPayment(job)]; return [both, provider.calls - before]; }, [["receipt for 5", "receipt for 5"], 1]);
check("3b. double clicks, bad input, unknown jobs", async () => { const before = provider.calls; await Promise.all([1, 2, 3].map(() => call("POST", "/payments", { orderId: "4", amount: 9 }))); await finished("pay-4"); return [provider.calls - before, (await call("POST", "/payments", { orderId: "5", amount: -1 }))[0], (await call("GET", "/payments/pay-99"))[0]]; }, [1, 400, 404]);
check("4. tidy up", async () => { await worker.close(); await payments.obliterate({ force: true }); return receipts.size; }, 4);
