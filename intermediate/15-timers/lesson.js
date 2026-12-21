// ══════════════════════════════════════════════════════════════
//  LESSON 15 · TIMERS
//  Run: bun intermediate/15-timers/lesson.js   (takes about 2 seconds)
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   setTimeout runs a function once, later. setInterval runs it again and again.
//
//  PICTURE
//
//      setTimeout(fn, 300)     ├──────300──────▶ fn
//
//      setInterval(fn, 100)    ├─100─▶ fn ─100─▶ fn ─100─▶ fn ─▶ ... until cleared

// Small helper: prints how many ms have passed since the program started.
const startedAt = performance.now();
const log = (text) => console.log(`${String(Math.round(performance.now() - startedAt)).padStart(5)} ms  ${text}`);

// ── 1. setTimeout: once, later ────────────────────────────────

// First argument: the function. Second: the delay in milliseconds.
// 1000 ms = 1 second.
setTimeout(() => log("1. setTimeout fired"), 300);

// This line prints first. The program does not stop and wait for the timer.
// Why it matters: a server can answer other users while a timer is running.
log("1. this line comes first");

// Pass the function, do not call it:
//    setTimeout(save, 1000)     hands over the function      ✅
//    setTimeout(save(), 1000)   runs it now                  ❌

// ── 2. clearTimeout: change your mind ─────────────────────────

// setTimeout gives back a ticket. clearTimeout uses it to cancel.
const ticket = setTimeout(() => log("never printed"), 200);
clearTimeout(ticket);

// ── 3. setInterval: again and again ───────────────────────────

let ticks = 0;
const interval = setInterval(() => {
  ticks++;
  log(`3. interval tick ${ticks}`);

  // Always plan how an interval ends. A forgotten one runs until the
  // program stops, and holds on to memory the whole time.
  if (ticks === 3) clearInterval(interval);
}, 150);

// ── 4. Repeating safely ───────────────────────────────────────

//    setInterval   ├ job (slow) ──────────┤
//                       ├ job (slow) ──────────┤     jobs overlap!
//
//    setTimeout    ├ job (slow) ─┤ wait ├ job ─┤ wait ├ job     never overlap
//
// Starting the next timer at the end of the job keeps them apart.
// Why: use this shape whenever the job talks to a network or a database.
let polls = 0;
function poll() {
  polls++;
  log(`4. poll ${polls}`);
  if (polls < 3) setTimeout(poll, 100); // plan the next round only now
}
setTimeout(poll, 700);

// ── 5. Debounce: wait until it is quiet ───────────────────────

//    keys      a  b  c  d
//    timer     ├x ├x ├x ├──wait──▶ save once
//
// Each call cancels the previous timer, so only the last call survives.
// Why: search boxes and autosave. One request instead of one per key.
function debounce(fn, delay) {
  let timer; // remembered between calls: a closure (lesson 11)
  return (...args) => {
    clearTimeout(timer); // forget the earlier plan
    timer = setTimeout(() => fn(...args), delay); // and make a new one
  };
}

const save = debounce((text) => log(`5. saved "${text}" once`), 100);
setTimeout(() => {
  save("h");
  save("he");
  save("hello"); // only this one is saved
}, 1100);

// ── 6. Throttle: at most once per period ──────────────────────

//    calls     x x x x x x x x x
//    runs      x       x       x
//
// Why: scroll events, live positions, progress updates.
function throttle(fn, gap) {
  let last = -Infinity; // so that the very first call always runs
  return (...args) => {
    const now = performance.now();
    if (now - last < gap) return; // too soon, ignore it
    last = now;
    fn(...args);
  };
}

const report = throttle(() => log("6. throttled report"), 100);
setTimeout(() => {
  const burst = setInterval(report, 10); // 100 calls per second...
  setTimeout(() => clearInterval(burst), 250); // ...give only about 3 reports
}, 1400);

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    setTimeout(fn, 5)          that is 5 milliseconds, not seconds
//    expecting exact times      the delay is a minimum, never a promise
//    forgetting clearInterval   the program never ends by itself
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    setTimeout / clearTimeout      once
//    setInterval / clearInterval    repeating, always clear it
//    debounce   after the last call        throttle   at most every X ms
//
//  NEXT  Open exercise.js in this folder.
