// ══════════════════════════════════════════════════════════════
//  SOLUTION 15 · TIMERS
//  Run: bun intermediate/15-timers/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     setTimeout, setInterval, clearing, debounce
//  USES AGAIN   callbacks (05), closures (11), Map and Set (13), timestamps (14)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Call onTick with 3, 2, 1 (one per `gap` ms), then call onDone once.
//    The interval has to stop by itself.
function countdown(from, gap, onTick, onDone) {
  let left = from;
  const interval = setInterval(() => {
    if (left === 0) {
      clearInterval(interval); // stop first, then tell the caller
      onDone();
      return;
    }
    onTick(left);
    left--;
  }, gap);
}

// 2. Return a debounced version of fn: it runs once, `delay` ms after the LAST call,
//    with the arguments of that last call.
function debounce(fn, delay) {
  let timer; // shared by all calls, thanks to the closure
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// 3. A cache whose entries disappear after `ttl` ms (ttl = time to live).
//    get(key) returns undefined for expired entries. Redis works like this.
//    Hint: store the value together with the time at which it expires.
function createCache(ttl) {
  const entries = new Map();
  return {
    set(key, value) {
      entries.set(key, { value, expiresAt: Date.now() + ttl });
    },
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (Date.now() >= entry.expiresAt) {
        entries.delete(key); // clean up on the way, no timer per entry needed
        return undefined;
      }
      return entry.value;
    },
  };
}

// 4. schedule(job, gap) runs job every `gap` ms and returns a stop function.
//    Use a repeating setTimeout, so that jobs never overlap.
function schedule(job, gap) {
  let timer;
  const round = () => {
    job();
    timer = setTimeout(round, gap); // plan the next one after this one is finished
  };
  timer = setTimeout(round, gap);
  return () => clearTimeout(timer); // cancels whichever timer is waiting now
}

// ── Checks: do not change anything below ──────────────────────
// after(ms, read) waits and then reads the result. Lesson 17 explains how.
const after = (ms, read) => new Promise((resolve) => setTimeout(resolve, ms)).then(read);

check("1. countdown", () => { const out = []; countdown(3, 20, (n) => out.push(n), () => out.push("go")); return after(200, () => out); }, [3, 2, 1, "go"]);
check("2. debounce keeps the last call", () => { const out = []; const save = debounce((text) => out.push(text), 40); save("a"); save("ab"); setTimeout(() => save("abc"), 15); return after(150, () => out); }, ["abc"]);
check("3. entries expire", () => { const cache = createCache(60); cache.set("k", 1); const early = cache.get("k"); return after(100, () => [early, cache.get("k")]); }, [1, undefined]);
check("4. schedule can be stopped", () => { let runs = 0; const stop = schedule(() => runs++, 20); return after(150, () => { stop(); const seen = runs; return after(80, () => [seen >= 3, runs === seen]); }); }, [true, true]);
