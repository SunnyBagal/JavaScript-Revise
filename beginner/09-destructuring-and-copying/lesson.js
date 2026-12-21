// ══════════════════════════════════════════════════════════════
//  LESSON 09 · DESTRUCTURING AND COPYING
//  Run: bun beginner/09-destructuring-and-copying/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Objects are shared, not copied, until you copy them with "...".
//
//  PICTURE
//
//      const b = a                      const b = { ...a }
//
//      a ──┐                            a ──▶ ┌──────────┐
//          ├──▶ ┌──────────┐                  │ score: 1 │
//      b ──┘    │ score: 1 │            b ──▶ └──────────┘
//               └──────────┘                  ┌──────────┐
//                                             │ score: 1 │
//      one object, two names                  └──────────┘
//      change b and a changes too       two objects, safe to change

// ── 1. Sharing ────────────────────────────────────────────────

console.log("1. Shared by reference");

// Strings, numbers and booleans are copied.
let x = 1;
let y = x; // y gets its own 1
y = 2;
console.log(x); // 1  untouched

// Objects and arrays are not copied. The name holds an address, and
// "=" copies that address, so both names lead to the same object.
const original = { score: 1 };
const alias = original;
alias.score = 99;
console.log(original.score); // 99  changed through the other name!
// Why it matters: a function can change your object by accident like this.

// ── 2. Spread: a real copy ────────────────────────────────────

console.log("\n2. Spread");

const player = { name: "Asha", score: 10 };

// "..." unpacks everything from player into a new object.
// Keys written later win, so this reads: "the same, but with score 20".
const updated = { ...player, score: 20 };
console.log(player); // { name: 'Asha', score: 10 }  untouched
console.log(updated); // { name: 'Asha', score: 20 }

// It works for arrays too.
const first = [1, 2];
console.log([...first, 3]); // [ 1, 2, 3 ]  add without push
console.log([...first, ...[8, 9]]); // [ 1, 2, 8, 9 ]  join two lists

// Defaults first, user settings second: the user wins.
const settings = { theme: "light", size: 14, ...{ theme: "dark" } };
console.log(settings); // { theme: 'dark', size: 14 }

// ── 3. Spread copies one level ────────────────────────────────

console.log("\n3. Shallow and deep");

const team = { name: "A", captain: { name: "Ravi" } };

const shallow = { ...team }; // the inner captain object is still shared
shallow.captain.name = "Zoya";
console.log(team.captain.name); // Zoya  the original changed again

const deep = structuredClone(team); // built in, copies every level
deep.captain.name = "Kabir";
console.log(team.captain.name); // Zoya  safe this time

// ── 4. Destructuring objects ──────────────────────────────────

console.log("\n4. Destructuring objects");

const request = { method: "POST", path: "/users", body: { email: "a@b.c" } };

// Take keys out of an object and get a variable for each one.
// Why: instead of writing request.method, request.path, again and again.
const { method, path } = request;
console.log(method, path); // POST /users

// Rename with ":", default with "=", and go inside with nested { }.
const { method: verb, timeout = 30, body: { email } } = request;
console.log(verb, timeout, email); // POST 30 a@b.c

// "...rest" collects everything you did not name.
const { body, ...withoutBody } = request;
console.log(withoutBody); // { method: 'POST', path: '/users' }
// Why: removing a password before sending a user to the browser looks like this.

// ── 5. Destructuring arrays ───────────────────────────────────

console.log("\n5. Destructuring arrays");

// Arrays go by position, so you choose the names.
const [winner, runnerUp, ...others] = ["Asha", "Ravi", "Meera", "Kabir"];
console.log(winner, runnerUp, others); // Asha Ravi [ 'Meera', 'Kabir' ]

// ── 6. In function parameters ─────────────────────────────────

console.log("\n6. Named options");

// Destructure right in the parameter list.
// Why: the call explains itself, and the order no longer matters.
function createUser({ name, role = "member", active = true }) {
  return { name, role, active }; // { name } is short for { name: name }
}
console.log(createUser({ role: "admin", name: "Meera" }));

// "..." in parameters collects any number of arguments into an array.
function sum(...numbers) {
  return numbers.reduce((total, n) => total + n, 0);
}
console.log(sum(1, 2, 3, 4)); // 10

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    { score: 20, ...player }   player comes last, so its score wins
//    const copy = list          not a copy. Use [...list]
//    const { a } = undefined    TypeError. Give it a default: = {}
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    { ...obj, key: v }       copy with a change
//    const { a, b } = obj     unpack by name
//    const [a, b] = list      unpack by position
//    structuredClone(obj)     copy every level
//
//  NEXT  Open exercise.js in this folder.
