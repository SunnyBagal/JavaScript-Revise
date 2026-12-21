// ══════════════════════════════════════════════════════════════
//  LESSON 06 · ARRAYS
//  Run: bun beginner/06-arrays/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   An array is an ordered list of values under one name.
//
//  PICTURE
//
//      const queue = ["Asha", "Ravi", "Meera"]
//
//      unshift ──▶ ┌────────┬────────┬────────┐ ◀── push
//                  │ "Asha" │ "Ravi" │"Meera" │
//      shift   ◀── └────────┴────────┴────────┘ ──▶ pop
//                      0        1        2

// ── 1. Create and read ────────────────────────────────────────

console.log("1. Create and read");

const queue = ["Asha", "Ravi", "Meera"]; // values in [ ], separated by commas

console.log(queue[0]); // Asha   the first item lives at index 0
console.log(queue.length); // 3      how many items there are
console.log(queue.at(-1)); // Meera  .at(-1) counts from the end
console.log(queue[99]); // undefined  no error for a missing position
// Why it matters: that quiet undefined often breaks something further down.

// ── 2. Add and remove ─────────────────────────────────────────

console.log("\n2. Add and remove");

queue.push("Kabir"); // add to the end
console.log(queue); // [ 'Asha', 'Ravi', 'Meera', 'Kabir' ]

const served = queue.shift(); // remove from the front, and hand it to you
console.log(served); // Asha
console.log(queue); // [ 'Ravi', 'Meera', 'Kabir' ]
// push + shift = a queue: first in, first out. Job queues work like this.

const last = queue.pop(); // remove from the end
console.log(last); // Kabir
// push + pop = a stack: last in, first out. "Undo" works like this.

queue[0] = "Ravi K"; // replace the item at a position
console.log(queue); // [ 'Ravi K', 'Meera' ]

// queue is a const, yet its contents changed. const locks the name,
// not the thing it points at.

// ── 3. Search ─────────────────────────────────────────────────

console.log("\n3. Search");

const tags = ["js", "node", "api", "node"];
console.log(tags.includes("api")); // true  is it in there?
console.log(tags.indexOf("node")); // 1     position of the first match
console.log(tags.indexOf("css")); // -1    -1 means "not found"

// ── 4. Loop over it ───────────────────────────────────────────

console.log("\n4. Looping");

const prices = [120, 80, 200];

let total = 0;
for (const price of prices) {
  total += price; // lesson 04's pattern, now on real data
}
console.log(total); // 400

// .entries() gives the index and the value together.
for (const [index, price] of prices.entries()) {
  console.log(`${index}: ₹${price}`);
}

// ── 5. Slice, join, combine ───────────────────────────────────

console.log("\n5. Copying parts");

const letters = ["a", "b", "c", "d"];

// slice(start, end) copies from start up to, but not including, end.
// Why: the original stays as it was. Pagination is built on this.
console.log(letters.slice(1, 3)); // [ 'b', 'c' ]
console.log(letters); // unchanged

// splice(start, howMany) cuts items out of the ORIGINAL.
letters.splice(1, 1); // at index 1, remove 1 item
console.log(letters); // [ 'a', 'c', 'd' ]

console.log(letters.join("-")); // "a-c-d"  list → text
console.log("a-c-d".split("-")); // text → list, the exact opposite
console.log([1, 2].concat([3, 4])); // [ 1, 2, 3, 4 ]  a new, longer list

// ── 6. Lists inside lists ─────────────────────────────────────

console.log("\n6. Grids");

const board = [
  ["X", "O", "X"],
  ["O", "X", "O"],
];
console.log(board[1][0]); // "O"  row 1 first, then column 0

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    list[list.length]     undefined. Use list.at(-1)
//    list = list.push(4)   push returns the new length, not the list
//    slice and splice      sLice Looks, sPlice Pulls out
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    changes the original     push pop shift unshift splice
//    leaves it alone          slice concat includes indexOf join
//
//  NEXT  Open exercise.js in this folder.
