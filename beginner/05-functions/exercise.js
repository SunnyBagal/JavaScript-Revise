// ══════════════════════════════════════════════════════════════
//  EXERCISE 05 · FUNCTIONS
//  Run: bun beginner/05-functions/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     parameters, return, defaults, arrows, callbacks
//  USES AGAIN   strings (02), if and early exits (03), loops (04)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return the bigger of two numbers. Use an if or a ternary.
function bigger(a, b) {
  // your code here
}

// 2. Return true when a password has 8 or more characters AND contains a number.
//    Hint: loop over the characters. "0123456789".includes(character)
function isStrongPassword(password) {
  // your code here
}

// 3. Price after a discount. percent is optional and defaults to 10.
//    finalPrice(200) → 180     finalPrice(200, 50) → 100
//    The default is missing from the first line. Add it there.
function finalPrice(price, percent) {
  // your code here
}

// 4. Write an arrow function, square, that returns n × n.
const square = undefined;

// 5. Call `action` with every number from 1 to `limit`, and return the sum of
//    everything that `action` gave back.  sumOf(3, square) → 1 + 4 + 9 = 14
function sumOf(limit, action) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
check("1. bigger(3, 9) is 9", () => bigger(3, 9), 9);
check("2. strong, short and digit-free passwords", () => [isStrongPassword("node12345"), isStrongPassword("a1"), isStrongPassword("javascript")], [true, false, false]);
check("3. finalPrice uses its default", () => [finalPrice(200), finalPrice(200, 50)], [180, 100]);
check("4. square(7) is 49", () => square(7), 49);
check("5. sumOf(3, square) is 14", () => sumOf(3, (n) => n * n), 14);
