// ══════════════════════════════════════════════════════════════
//  SOLUTION 39 · READY FOR PRODUCTION
//  Run: bun advanced/39-production/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     health checks, timeouts, circuit breaker, graceful shutdown, log redaction
//  USES AGAIN   closures (11), timers (15), races (17), middleware (25), rate limits (31)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { Hono } from "hono";

// 1. Return a copy of `data` in which the values of all secret keys are "[hidden]", at
//    any depth, also inside lists. Secret: password, token, authorization, cookie, in
//    any mix of capitals. The original must not change.
const SECRET = new Set(["password", "token", "authorization", "cookie"]);
function redact(data) {
  if (Array.isArray(data)) return data.map(redact); // the function calls itself: recursion
  if (data === null || typeof data !== "object") return data; // text, numbers: nothing to hide in there
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, SECRET.has(key.toLowerCase()) ? "[hidden]" : redact(value)]),
  );
}

// 2. A middleware that logs each request: log({ method, path, status, ms }) with ms as a
//    whole number. It has to log errors as well. In Hono, c.res is already the error
//    answer when next() comes back.
function requestLog(log) {
  return async (c, next) => {
    const start = performance.now();
    await next();
    log({ method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - start) });
  };
}

// 3. A circuit breaker around an async function.
//      After `failures` errors in a row it opens for `pause` ms. Meanwhile every call
//      throws Error("Circuit is open") without calling fn.
//      After the pause, ONE call may try. Works: closed again, counter 0.
//      Fails: open for another pause at once.
function circuitBreaker(fn, { failures, pause }) {
  let count = 0;
  let openUntil = 0;
  return async (...args) => {
    if (Date.now() < openUntil) throw new Error("Circuit is open");
    if (count >= failures) openUntil = Date.now() + pause; // half open: block others while one is testing
    try {
      const result = await fn(...args);
      count = 0;
      openUntil = 0;
      return result;
    } catch (error) {
      count++; // stays at or above the limit after a failed test
      if (count >= failures) openUntil = Date.now() + pause;
      throw error;
    }
  };
}

// 4. checkHealth({ db: async () => ..., redis: async () => ... }, ms) runs all checks at the
//    same time. A check fails when it throws or takes longer than `ms`. Return
//      { healthy: false, checks: { db: "ok", redis: "failed" } }
async function checkHealth(checks, ms) {
  const results = await Promise.all(
    Object.entries(checks).map(async ([name, check]) => {
      let timer;
      const alarm = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("too slow")), ms); });
      try {
        await Promise.race([check(), alarm]); // lesson 17
        return [name, "ok"];
      } catch {
        return [name, "failed"];
      } finally {
        clearTimeout(timer);
      }
    }),
  );
  return { healthy: results.every(([, result]) => result === "ok"), checks: Object.fromEntries(results) };
}

// 5. A shutdown helper.
//      add(name, close)   remember a cleanup function (it may be async)
//      run()              call them one after another, the LAST added first. An error in
//                         one must not stop the others. Return the names that failed.
//                         A second run() returns the same promise and closes nothing twice.
//    Why backwards: the server was started last, and has to stop before the database.
function createShutdown() {
  const steps = [];
  let running; // the promise of the first run

  async function closeAll() {
    const failed = [];
    for (const { name, close } of steps.toReversed()) {
      try {
        await close();
      } catch {
        failed.push(name);
      }
    }
    return failed;
  }

  return {
    add: (name, close) => { steps.push({ name, close }); },
    run: () => (running ??= closeAll()), // ??= only starts it the first time
  };
}

// ── Checks: do not change anything below ──────────────────────
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const outcome = (promise) => promise.then((value) => value, (error) => error.message);

check("1. secrets are hidden at any depth", () => { const data = { user: { name: "Asha", Password: "x" }, list: [{ token: "y", n: 1 }], none: null }; return [redact(data), data.list[0].token]; }, [{ user: { name: "Asha", Password: "[hidden]" }, list: [{ token: "[hidden]", n: 1 }], none: null }, "y"]);
check("2. every request is logged, errors too", async () => { const lines = []; const app = new Hono(); app.use(requestLog((line) => lines.push(line))); app.get("/ok", (c) => c.text("ok")); app.get("/bad", () => { throw new Error("x"); }); app.onError((_, c) => c.text("bad", 500)); await app.request("/ok"); await app.request("/bad"); return lines.map(({ ms, ...line }) => ({ ...line, ms: Number.isInteger(ms) })); }, [{ method: "GET", path: "/ok", status: 200, ms: true }, { method: "GET", path: "/bad", status: 500, ms: true }]);
check("3. circuit breaker", async () => { let calls = 0; let broken = true; const call = circuitBreaker(async () => { calls++; if (broken) throw new Error("down"); return "up"; }, { failures: 2, pause: 60 }); const out = [await outcome(call()), await outcome(call()), await outcome(call()), calls]; await wait(80); out.push(await outcome(call()), await outcome(call()), calls); broken = false; await wait(80); out.push(await outcome(call()), await outcome(call())); return out; }, ["down", "down", "Circuit is open", 2, "down", "Circuit is open", 3, "up", "up"]);
check("4. health", () => checkHealth({ db: async () => 1, redis: async () => { throw new Error("x"); }, slow: () => wait(300) }, 50), { healthy: false, checks: { db: "ok", redis: "failed", slow: "failed" } });
check("5. shutdown backwards, once, and past errors", async () => { const closed = []; const shutdown = createShutdown(); shutdown.add("db", async () => { closed.push("db"); }); shutdown.add("redis", async () => { throw new Error("x"); }); shutdown.add("server", async () => { await wait(10); closed.push("server"); }); const [failed] = await Promise.all([shutdown.run(), shutdown.run()]); return [closed, failed]; }, [["server", "db"], ["redis"]]);
