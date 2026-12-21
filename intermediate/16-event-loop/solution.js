// ══════════════════════════════════════════════════════════════
//  SOLUTION 16 · THE EVENT LOOP
//  Run: bun intermediate/16-event-loop/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     stack, microtasks, tasks, blocking
//  USES AGAIN   array methods (08), closures (11), timers (15)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// Exercises 1 and 2 are puzzles. Read the code and write down the order.
// Do not run it in your head only: draw stack, microtasks and tasks on paper.

// 1.    setTimeout(() => print("1"), 0);
//       print("2");
//       Promise.resolve().then(() => print("3"));
//       print("4");
const puzzleOne = ["2", "4", "3", "1"]; // write it as ["…", "…", "…", "…"]

// 2.    print("a");
//       setTimeout(() => {
//         print("b");
//         Promise.resolve().then(() => print("c"));
//       }, 0);
//       setTimeout(() => print("d"), 0);
//       Promise.resolve().then(() => print("e"));
const puzzleTwo = ["a", "e", "b", "c", "d"];

// 3. Run fn after the current code, but before any timer.
function runSoon(fn) {
  Promise.resolve().then(fn); // a microtask. queueMicrotask(fn) does the same.
}

// 4. Call `handle` for every item, `size` items per slice. Between two slices,
//    let other work run (setImmediate or setTimeout 0). Call onDone at the end.
function processInSlices(items, size, handle, onDone) {
  let position = 0; // remembered between slices
  const slice = () => {
    items.slice(position, position + size).forEach((item) => handle(item)); // pagination (06)
    position += size;
    if (position < items.length) setImmediate(slice); // go to the back of the queue
    else onDone();
  };
  slice();
}

// ── Checks: do not change anything below ──────────────────────
const record = (program) => new Promise((resolve) => { const out = []; program((value) => out.push(value)); setTimeout(() => resolve(out), 50); });

check("1. first puzzle", () => puzzleOne, ["2", "4", "3", "1"]);
check("2. second puzzle", () => puzzleTwo, ["a", "e", "b", "c", "d"]);
check("3. soon, but not now", () => record((print) => { setTimeout(() => print("timer"), 0); runSoon(() => print("soon")); print("now"); }), ["now", "soon", "timer"]);
check("4. others get a turn between slices", () => record((print) => { setTimeout(() => print("other user"), 0); const start = performance.now(); processInSlices([1, 2, 3, 4, 5, 6, 7, 8], 2, (n) => { print(n); while (performance.now() - start < 5); }, () => print("done")); }).then((out) => [out.filter((x) => typeof x === "number"), out.indexOf("other user") < out.indexOf("done"), out.at(-1)]), [[1, 2, 3, 4, 5, 6, 7, 8], true, "done"]);
