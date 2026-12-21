// ══════════════════════════════════════════════════════════════
//  LESSON 16 · THE EVENT LOOP
//  Run: bun intermediate/16-event-loop/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   JavaScript does one thing at a time. Everything else waits in a queue.
//
//  PICTURE   One cook, one stove, two trays of orders
//
//      ┌──────────────────┐        ┌─────────────────────────────┐
//      │   CALL STACK     │ ◀───── │ ① MICROTASKS  promises      │
//      │   runs one       │  when  └─────────────────────────────┘
//      │   function at    │  empty ┌─────────────────────────────┐
//      │   a time         │ ◀───── │ ② TASKS  timers, network    │
//      └──────────────────┘        └─────────────────────────────┘
//               │                               ▲
//               └── slow work (network, disk) ──┘
//                   is done by the system, outside JavaScript
//
//      THE LOOP
//        1. run the current code until the stack is empty
//        2. run ALL microtasks
//        3. run ONE task
//        4. go back to 2

// ── 1. The famous puzzle ──────────────────────────────────────

// Guess the order before you run it. Interviewers love this one.
console.log("A  normal code");

setTimeout(() => console.log("D  task"), 0); // 0 ms means "as soon as you are free"

Promise.resolve().then(() => console.log("C  microtask")); // jumps ahead of timers

console.log("B  normal code");

//    normal code first     A B
//    then microtasks       C
//    then tasks            D

// ── 2. Microtasks can add microtasks ──────────────────────────

setTimeout(() => {
  console.log("\n2. All microtasks before the next task");

  setTimeout(() => console.log("   4 next task"), 0);

  Promise.resolve()
    .then(() => console.log("   2 microtask"))
    .then(() => console.log("   3 microtask created by a microtask"));

  console.log("   1 normal code");
}, 20);

// ── 3. Blocking: the thing you must never do on a server ──────

setTimeout(() => {
  console.log("\n3. Blocking");
  const start = performance.now();

  setTimeout(() => {
    // Planned for 10 ms, but it cannot run while the stack is busy.
    console.log(`   planned for 10 ms, ran after ${Math.round(performance.now() - start)} ms`);
  }, 10);

  // 200 ms of pure calculation. Nothing else can happen in this time.
  // On a server, EVERY user would be frozen, not only the one who asked.
  while (performance.now() - start < 200);
  console.log("   200 ms of heavy work finished");
}, 60);

//    time     0 ─────────────────── 200 ──▶
//    stack    ██████ heavy loop ████│
//    timer         ▲ ready at 10    └▶ runs only now

// ── 4. How to split heavy work ────────────────────────────────

setTimeout(() => {
  console.log("\n4. Working in slices");

  // setImmediate puts the next slice at the end of the queue.
  // Why: other requests get their turn between two slices.
  let slicesDone = 0;
  const heartbeat = setInterval(() => console.log("   another user is served"), 15);

  function slice() {
    const until = performance.now() + 10; // work for 10 ms, then make room
    while (performance.now() < until);
    slicesDone++;
    console.log(`   slice ${slicesDone} done`);

    if (slicesDone < 5) setImmediate(slice); // not finished: queue up again
    else {
      clearInterval(heartbeat);
      console.log("   all slices done");
    }
  }
  slice();
}, 400);

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    setTimeout(fn, 0)        does not run now, it runs after the current code
//    JSON.parse of 200 MB     blocks everybody
//    readFileSync per request blocks everybody. Use the async version (lesson 20)
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    order          normal code → microtasks → tasks
//    fast servers   short functions, waiting is left to the system
//    heavy work     slices, a worker, or a job queue (lesson 37)
//
//  NEXT  Open exercise.js in this folder.
