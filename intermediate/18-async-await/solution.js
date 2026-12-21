// ══════════════════════════════════════════════════════════════
//  SOLUTION 18 · ASYNC AND AWAIT
//  Run: bun intermediate/18-async-await/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     async, await, parallel work, retry
//  USES AGAIN   errors (10), closures (11), custom errors (12), timers (15), promises (17)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 1. Load a user, then their orders AND their address at the same time.
//    Return { name, orders, city }. The api object has getUser(id),
//    getOrders(userId) and getAddress(userId). All three return promises.
async function loadProfile(api, id) {
  const user = await api.getUser(id); // needed first, the others depend on it
  const [orders, address] = await Promise.all([api.getOrders(user.id), api.getAddress(user.id)]);
  return { name: user.name, orders, city: address.city };
}

// 2. Try job up to `attempts` times. Wait `pause` ms after the first failure, and
//    twice as long after each further one. When all fail, throw the last error.
//    Errors that have a status below 500 are not worth repeating: throw at once.
async function retry(job, attempts, pause) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await job();
    } catch (error) {
      const isOurFault = error.status < 500; // 404 will still be 404 next time
      if (isOurFault || attempt === attempts) throw error;
      await wait(pause * 2 ** (attempt - 1));
    }
  }
}

// 3. Run `worker` for every item, but never more than `limit` at the same time.
//    Return the results in the order of the items.
//    Why: 1,000 requests at once would crush a database.
//    Hint: start `limit` runners. Each takes the next index until none is left.
async function mapWithLimit(items, limit, worker) {
  const results = [];
  let next = 0; // shared by all runners

  async function runner() {
    while (next < items.length) {
      const index = next++; // take a number. Safe: nothing can interrupt this line
      results[index] = await worker(items[index]); // stored by position, so order is kept
    }
  }

  await Promise.all(Array.from({ length: limit }, runner)); // start `limit` runners
  return results;
}

// 4. Return a lock. lock(job) runs jobs strictly one after another, even when they
//    are started at the same time, and returns the result of the job.
//    A failing job must not stop the ones after it.
function createLock() {
  let tail = Promise.resolve(); // the end of the waiting line
  return (job) => {
    const result = tail.then(job); // start when everyone before us is finished
    tail = result.catch(() => {}); // the line goes on, even if this job failed
    return result;
  };
}

// ── Checks: do not change anything below ──────────────────────
const slow = (value) => wait(40).then(() => value);
const api = { getUser: (id) => slow({ id, name: "Asha" }), getOrders: () => slow(["pen"]), getAddress: () => slow({ city: "Pune" }) };
const failing = (times, status) => { let runs = 0; const job = async () => { runs++; if (runs <= times) throw Object.assign(new Error("failed"), { status }); return "ok"; }; return { job, runs: () => runs }; };

check("1. profile, loaded in 2 steps instead of 3", async () => { const start = performance.now(); const profile = await loadProfile(api, 1); return [profile, performance.now() - start < 115]; }, [{ name: "Asha", orders: ["pen"], city: "Pune" }, true]);
check("2a. retry until it works", async () => { const f = failing(2, 503); return [await retry(f.job, 3, 5), f.runs()]; }, ["ok", 3]);
check("2b. give up in the end, or at once for a 404", async () => { const a = failing(9, 503); const b = failing(9, 404); const errors = [await retry(a.job, 3, 5).catch((e) => e.message), await retry(b.job, 3, 5).catch((e) => e.message)]; return [...errors, a.runs(), b.runs()]; }, ["failed", "failed", 3, 1]);
check("3. at most 2 at once, order kept", async () => { let active = 0; let peak = 0; const out = await mapWithLimit([30, 5, 20, 5], 2, async (ms) => { active++; peak = Math.max(peak, active); await wait(ms); active--; return ms * 2; }); return [out, peak]; }, [[60, 10, 40, 10], 2]);
check("4. the lock keeps order, also after an error", async () => { const lock = createLock(); const out = []; const step = (name, ms) => async () => { await wait(ms); out.push(name); return name; }; const all = await Promise.allSettled([lock(step("a", 30)), lock(async () => { throw new Error("x"); }), lock(step("c", 1))]); return [out, all.map((r) => r.status)]; }, [["a", "c"], ["fulfilled", "rejected", "fulfilled"]]);
