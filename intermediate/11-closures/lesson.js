// ══════════════════════════════════════════════════════════════
//  LESSON 11 · CLOSURES
//  Run: bun intermediate/11-closures/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A function remembers the variables around it, even after
//                the outer function has finished.
//
//  PICTURE
//
//      const counter = createCounter()
//
//      counter ──▶ ┌─ function ─────────────┐
//                  │ () => { count++ }      │
//                  │                        │
//                  │  backpack:  count = 0  │  ← travels with the function
//                  └────────────────────────┘
//
//      createCounter() has ended, but its "count" lives on in the backpack.

// ── 1. The basic idea ─────────────────────────────────────────

console.log("1. A function with a memory");

function createCounter() {
  let count = 0; // a normal local variable (lesson 05: scope)

  // We return a function. It uses count, so JavaScript keeps count alive.
  return () => {
    count++;
    return count;
  };
}

const visits = createCounter();
console.log(visits()); // 1
console.log(visits()); // 2  it remembered

// Every call to createCounter makes a new, separate count.
const clicks = createCounter();
console.log(clicks()); // 1  its own backpack
console.log(visits()); // 3

// ── 2. Private data ───────────────────────────────────────────

console.log("\n2. Private data");

function createWallet(balance) {
  // Nobody outside can reach balance. They can only use these methods.
  // Why: the rule "never below zero" cannot be skipped by accident.
  return {
    pay(amount) {
      if (amount > balance) throw new Error("Not enough money");
      balance -= amount;
      return balance;
    },
    peek: () => balance,
  };
}

const wallet = createWallet(100);
console.log(wallet.pay(30)); // 70
console.log(wallet.balance); // undefined  not reachable from outside

// ── 3. Functions that build functions ─────────────────────────

console.log("\n3. Configure now, use later");

// The outer call stores the settings, the inner function does the work.
// Why: every backend framework configures its middleware in this shape.
const createLogger = (prefix) => (message) => console.log(`[${prefix}] ${message}`);

const dbLog = createLogger("db");
const apiLog = createLogger("api");
dbLog("connected"); // [db] connected
apiLog("GET /users"); // [api] GET /users

// ── 4. Wrapping a function ────────────────────────────────────

console.log("\n4. Adding behaviour from outside");

// memoize wraps any one-argument function and remembers its answers.
function memoize(fn) {
  const answers = {}; // this cache sits in the backpack

  return (input) => {
    if (input in answers) return answers[input]; // seen before: skip the work
    answers[input] = fn(input); // first time: do it and remember it
    return answers[input];
  };
}

const slowSquare = (n) => {
  console.log("  working hard...");
  return n * n;
};
const fastSquare = memoize(slowSquare);

console.log(fastSquare(9)); // working hard... then 81
console.log(fastSquare(9)); // 81 immediately, no work done
// Why: this is caching. In lesson 30 the same idea runs on Redis.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    createCounter()()       makes a fresh counter each time, always 1
//    a cache that only grows keeps memory forever. Real caches expire.
//    using var in loops      all callbacks share one variable. Use let.
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    function returned from a function + variables it uses = closure
//    use it for: private state, configuration, wrapping
//
//  NEXT  Open exercise.js in this folder.
