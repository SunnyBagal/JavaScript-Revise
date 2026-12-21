// ══════════════════════════════════════════════════════════════
//  SOLUTION 11 · CLOSURES
//  Run: bun intermediate/11-closures/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     functions that remember, private state, wrappers
//  USES AGAIN   callbacks (05), objects (07), rest and spread (09), throw (10)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return a function that gives the next id on each call: "user-1", "user-2", ...
function createIdGenerator(prefix) {
  let last = 0; // lives in the closure, invisible from outside
  return () => {
    last++;
    return `${prefix}-${last}`;
  };
}

// 2. Return a function that runs `fn` only the first time.
//    Later calls return the first result again without running fn.
function once(fn) {
  let called = false; // a flag, because the result itself could be undefined
  let result;
  return (...args) => {
    if (!called) {
      called = true;
      result = fn(...args); // pass on every argument we received
    }
    return result;
  };
}

// 3. Return an object with add(item), undo() and list().
//    undo removes the newest item and returns it. list returns a COPY.
//    Nobody may be able to change the inner array from outside.
function createHistory() {
  const items = []; // private: only the three methods below can see it
  return {
    add(item) {
      items.push(item);
    },
    undo() {
      return items.pop(); // push + pop is a stack (lesson 06)
    },
    list() {
      return [...items]; // a copy, so the caller cannot break our data
    },
  };
}

// 4. createLimiter(3) returns a function that says true for the first 3 calls
//    of each user, and false after that. Users are counted separately.
//    This is the heart of a rate limiter. You will build the real one later.
function createLimiter(max) {
  const counts = {}; // one number per user name
  return (user) => {
    counts[user] = (counts[user] ?? 0) + 1; // counting pattern (lesson 07)
    return counts[user] <= max;
  };
}

// 5. Return a function that runs all given functions from left to right.
//    pipe(trim, lower)("  HI ") → "hi"
function pipe(...steps) {
  return (input) => steps.reduce((value, step) => step(value), input); // each output feeds the next step
}

// ── Checks: do not change anything below ──────────────────────
check("1. ids count up, per generator", () => { const user = createIdGenerator("user"); const order = createIdGenerator("order"); return [user(), user(), order()]; }, ["user-1", "user-2", "order-1"]);
check("2. fn runs once", () => { let runs = 0; const start = once((name) => { runs++; return `hi ${name}`; }); return [start("Asha"), start("Ravi"), runs]; }, ["hi Asha", "hi Asha", 1]);
check("3. history is private", () => { const h = createHistory(); h.add("a"); h.add("b"); h.list().push("hacked"); return [h.undo(), h.list()]; }, ["b", ["a"]]);
check("4. limits per user", () => { const allow = createLimiter(2); return [allow("asha"), allow("asha"), allow("asha"), allow("ravi")]; }, [true, true, false, true]);
check("5. pipe", () => pipe((s) => s.trim(), (s) => s.toLowerCase(), (s) => `${s}!`)("  HI "), "hi!");
