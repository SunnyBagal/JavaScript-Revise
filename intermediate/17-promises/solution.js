// ══════════════════════════════════════════════════════════════
//  SOLUTION 17 · PROMISES
//  Run: bun intermediate/17-promises/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     new Promise, then, catch, all, allSettled, race
//  USES AGAIN   closures (11), Map (13), timers (15), event loop (16)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return a promise that gives `value` after `ms` milliseconds.
function delay(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

// 2. Old Node functions use a callback(error, result). Wrap one in a promise.
//    promisify(readConfig)("app") → a promise with the result, or a rejection
function promisify(fn) {
  return (...args) =>
    new Promise((resolve, reject) => {
      // We add our own callback as the last argument.
      fn(...args, (error, result) => (error ? reject(error) : resolve(result)));
    });
}

// 3. Reject with Error("Timed out") when `promise` takes longer than `ms`.
//    Hint: a race between the promise and a timer that rejects.
function withTimeout(promise, ms) {
  let timer;
  const alarm = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Timed out")), ms);
  });
  return Promise.race([promise, alarm]).finally(() => clearTimeout(timer)); // no timer left behind
}

// 4. Start all jobs at once (they are functions that return promises). Report:
//    { ok: [values...], failed: [error messages...] }
function runAll(jobs) {
  return Promise.allSettled(jobs.map((job) => job())).then((results) => ({
    ok: results.filter((r) => r.status === "fulfilled").map((r) => r.value),
    failed: results.filter((r) => r.status === "rejected").map((r) => r.reason.message),
  }));
}

// 5. Many users ask for the same id at the same moment. Load it only once and share
//    the promise. After it has finished, the next call may load again.
//    Hint: Map id → promise, removed in finally. Big sites call this "request coalescing".
function shareRequests(load) {
  const running = new Map(); // id → the promise that is still working
  return (id) => {
    if (!running.has(id)) {
      running.set(id, load(id).finally(() => running.delete(id)));
    }
    return running.get(id); // everyone gets the same receipt
  };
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
