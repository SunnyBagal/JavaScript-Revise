// ══════════════════════════════════════════════════════════════
//  EXERCISE 17 · PROMISES
//  Run: bun intermediate/17-promises/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     new Promise, then, catch, all, allSettled, race
//  USES AGAIN   closures (11), Map (13), timers (15), event loop (16)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return a promise that gives `value` after `ms` milliseconds.
function delay(ms, value) {
  // your code here
}

// 2. Old Node functions use a callback(error, result). Wrap one in a promise.
//    promisify(readConfig)("app") → a promise with the result, or a rejection
function promisify(fn) {
  // your code here
}

// 3. Reject with Error("Timed out") when `promise` takes longer than `ms`.
//    Hint: a race between the promise and a timer that rejects.
function withTimeout(promise, ms) {
  // your code here
}

// 4. Start all jobs at once (they are functions that return promises). Report:
//    { ok: [values...], failed: [error messages...] }
function runAll(jobs) {
  // your code here
}

// 5. Many users ask for the same id at the same moment. Load it only once and share
//    the promise. After it has finished, the next call may load again.
//    Hint: Map id → promise, removed in finally. Big sites call this "request coalescing".
function shareRequests(load) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
const readConfig = (name, callback) => setTimeout(() => (name === "app" ? callback(null, "port=3000") : callback(new Error("no such file"))), 5);
const message = (promise) => promise.then(() => "no error", (error) => error.message);
const sleep = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

check("1. delay", () => delay(20, "tea").then((value) => value), "tea");
check("2. promisify, both ways", async () => [await promisify(readConfig)("app"), await message(promisify(readConfig)("x"))], ["port=3000", "no such file"]);
check("3. timeout, both ways", async () => [await withTimeout(sleep(10, "quick"), 80), await message(withTimeout(sleep(200), 30))], ["quick", "Timed out"]);
check("4. runAll", () => runAll([() => sleep(20, "a"), () => Promise.reject(new Error("b broke")), () => sleep(5, "c")]), { ok: ["a", "c"], failed: ["b broke"] });
check("5. shared requests", async () => { let loads = 0; const get = shareRequests((id) => { loads++; return sleep(20, `user ${id}`); }); const both = await Promise.all([get(1), get(1)]); await get(1); return [both, loads]; }, [["user 1", "user 1"], 2]);
