// ══════════════════════════════════════════════════════════════
//  EXERCISE 11 · CLOSURES
//  Run: bun intermediate/11-closures/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     functions that remember, private state, wrappers
//  USES AGAIN   callbacks (05), objects (07), rest and spread (09), throw (10)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return a function that gives the next id on each call: "user-1", "user-2", ...
function createIdGenerator(prefix) {
  // your code here
}

// 2. Return a function that runs `fn` only the first time.
//    Later calls return the first result again without running fn.
function once(fn) {
  // your code here
}

// 3. Return an object with add(item), undo() and list().
//    undo removes the newest item and returns it. list returns a COPY.
//    Nobody may be able to change the inner array from outside.
function createHistory() {
  // your code here
}

// 4. createLimiter(3) returns a function that says true for the first 3 calls
//    of each user, and false after that. Users are counted separately.
//    This is the heart of a rate limiter. You will build the real one later.
function createLimiter(max) {
  // your code here
}

// 5. Return a function that runs all given functions from left to right.
//    pipe(trim, lower)("  HI ") → "hi"
function pipe(...steps) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
check("1. ids count up, per generator", () => { const user = createIdGenerator("user"); const order = createIdGenerator("order"); return [user(), user(), order()]; }, ["user-1", "user-2", "order-1"]);
check("2. fn runs once", () => { let runs = 0; const start = once((name) => { runs++; return `hi ${name}`; }); return [start("Asha"), start("Ravi"), runs]; }, ["hi Asha", "hi Asha", 1]);
check("3. history is private", () => { const h = createHistory(); h.add("a"); h.add("b"); h.list().push("hacked"); return [h.undo(), h.list()]; }, ["b", ["a"]]);
check("4. limits per user", () => { const allow = createLimiter(2); return [allow("asha"), allow("asha"), allow("asha"), allow("ravi")]; }, [true, true, false, true]);
check("5. pipe", () => pipe((s) => s.trim(), (s) => s.toLowerCase(), (s) => `${s}!`)("  HI "), "hi!");
