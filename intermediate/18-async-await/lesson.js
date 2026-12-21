// ══════════════════════════════════════════════════════════════
//  LESSON 18 · ASYNC AND AWAIT
//  Run: bun intermediate/18-async-await/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   await pauses this function until a promise is ready.
//                The rest of the program carries on.
//
//  PICTURE
//
//      async function page() {            meanwhile
//        const user = await getUser() ┄┄┄┄┄┄▶ other requests are served
//        ◀┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ user arrives
//        return user.name
//      }

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)); // from lesson 17

async function getUser(id) {
  await wait(60); // pretend this is a database
  if (id !== 1) throw new Error(`User ${id} not found`);
  return { id, name: "Asha" };
}
async function getOrders(userId) {
  await wait(60);
  return [{ id: 10, userId, total: 250 }];
}

// ── 1. The same thing, easier to read ─────────────────────────

console.log("1. await");

// await unwraps the promise and gives you the value inside.
// Why: it reads from top to bottom, like the code from the beginner lessons.
const user = await getUser(1);
console.log(user.name); // Asha

// "async" in front of a function means two things:
//    you may use await inside it
//    it always returns a promise, whatever you return
console.log(getUser(1) instanceof Promise); // true

// ── 2. Errors: plain try / catch again ────────────────────────

console.log("\n2. Errors");

try {
  await getUser(99); // a rejected promise turns into a thrown error here
} catch (error) {
  console.log(error.message); // User 99 not found
}

// ── 3. One after another, or together? ────────────────────────

console.log("\n3. Sequence or parallel");

const time = async (label, work) => {
  const start = performance.now();
  await work();
  console.log(`${label}: ${Math.round(performance.now() - start)} ms`);
};

await time("one after another", async () => {
  await getUser(1); // 60 ms
  await getOrders(1); // another 60 ms, although it did not need the user
});

await time("together", async () => {
  // Both start now, then we wait for both.
  // Why: this is the easiest speed gain in backend work.
  const [who, orders] = await Promise.all([getUser(1), getOrders(1)]);
  return { who, orders };
});

//    Does step 2 need the result of step 1?
//        yes → await one after another
//        no  → Promise.all

// ── 4. Loops ──────────────────────────────────────────────────

console.log("\n4. Loops");

const ids = [1, 2, 3];

// for...of waits in every round. Good when the order matters.
for (const id of ids) {
  await wait(10);
  console.log(`step ${id}`);
}

// map starts them all. It gives a list of promises, so Promise.all collects them.
const names = await Promise.all(
  ids.map(async (id) => {
    await wait(10);
    return `user-${id}`;
  }),
);
console.log(names); // [ 'user-1', 'user-2', 'user-3' ]

// forEach does NOT wait for async callbacks. Do not combine them.

// ── 5. Trying again ───────────────────────────────────────────

console.log("\n5. Retry with backoff");

// Networks fail for a moment all the time. Waiting longer after each failure
// gives the other side time to recover.
async function retry(job, attempts = 3, pause = 20) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await job(); // "return await" keeps the error inside this try
    } catch (error) {
      if (attempt === attempts) throw error; // out of attempts, tell the caller
      console.log(`attempt ${attempt} failed: ${error.message}`);
      await wait(pause * 2 ** (attempt - 1)); // 20, 40, 80 ...
    }
  }
}

let calls = 0;
const unstable = async () => {
  calls++;
  if (calls < 3) throw new Error("connection lost");
  return "connected";
};
console.log(await retry(unstable)); // connected, on the third attempt

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    const user = getUser(1)       no await, so user is a promise
//    list.forEach(async ...)       nobody waits. Use for...of or Promise.all
//    awaiting in a row             for things that could run together
//    return job() inside try       the catch never sees its error
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    await        get the value out of a promise
//    try/catch    for errors
//    Promise.all  for work that is independent
//
//  NEXT  Open exercise.js in this folder.
