// ══════════════════════════════════════════════════════════════
//  LESSON 04 · LOOPS
//  Run: bun beginner/04-loops/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A loop repeats a block of code until a condition turns false.
//
//  PICTURE   for (let i = 0;  i < 3;  i++) { body }
//
//      ① let i = 0        runs once
//            │
//            ▼
//      ② i < 3 ?  ──false──▶  loop ends
//            │ true
//            ▼
//      ③ body
//            │
//            ▼
//      ④ i++  ──▶ back to ②

// ── 1. for: when you know how many times ──────────────────────

console.log("1. for");

// i is short for index. It starts at 0 because positions start at 0.
for (let i = 0; i < 3; i++) {
  console.log(`round ${i}`); // 0, then 1, then 2. Never 3: 3 < 3 is false.
}

// ── 2. Building a result ──────────────────────────────────────

console.log("\n2. Adding things up");

// The most useful loop pattern there is:
// create the result before the loop, grow it inside, read it after.
let sum = 0; // outside the loop, or it would restart at 0 every round
for (let n = 1; n <= 5; n++) {
  sum += n; // 1, 3, 6, 10, 15
}
console.log(sum); // 15

//    n      1   2   3   4   5
//    sum    1   3   6   10  15

// ── 3. while: when you do not know how many times ─────────────

console.log("\n3. while");

let battery = 100;
let hours = 0;

// Runs as long as the condition is true.
while (battery > 20) {
  battery -= 30; // something in here must move towards the end,
  hours++; //       otherwise the loop never stops
}
console.log(`${hours} hours, ${battery}% left`); // 3 hours, 10% left

// Stuck in an endless loop? Press Ctrl + C in the terminal.

// ── 4. for...of: go through every item ────────────────────────

console.log("\n4. for...of");

// Takes each item in turn. No index, no counting mistakes.
// Why: this is the loop you will write most often in real code.
for (const letter of "API") {
  console.log(letter); // A, then P, then I
}

for (const fruit of ["apple", "mango"]) {
  console.log(fruit); // square brackets make a list. Lesson 06 covers them.
}

// ── 5. break and continue ─────────────────────────────────────

console.log("\n5. break and continue");

for (let i = 1; i <= 10; i++) {
  if (i === 3) continue; // skip the rest of this round, go to the next one
  if (i === 6) break; // leave the loop completely
  console.log(i); // 1 2 4 5
}

// ── 6. A loop inside a loop ───────────────────────────────────

console.log("\n6. Nested loops");

// For every row, the inner loop runs from start to end.
for (let row = 1; row <= 3; row++) {
  let line = ""; // a fresh line for every row
  for (let column = 1; column <= 3; column++) {
    line += `${row * column}\t`; // \t is a tab, which lines the columns up
  }
  console.log(line);
}
// Why be careful: 1,000 rows × 1,000 columns is 1,000,000 rounds.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    i <= word.length      one round too many. Use <
//    while (x > 0) { }     x never changes, so it never ends
//    let sum inside loop   it resets on every round
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    for         a known number of rounds
//    while       until something happens
//    for...of    every item in a list or string
//
//  NEXT  Open exercise.js in this folder.
