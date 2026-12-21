// ══════════════════════════════════════════════════════════════
//  SOLUTION 05 · FUNCTIONS
//  Run: bun beginner/05-functions/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     parameters, return, defaults, arrows, callbacks
//  USES AGAIN   strings (02), if and early exits (03), loops (04)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return the bigger of two numbers. Use an if or a ternary.
function bigger(a, b) {
  return a > b ? a : b; // a ternary, because we choose between two values
}

// 2. Return true when a password has 8 or more characters AND contains a number.
//    Hint: loop over the characters. "0123456789".includes(character)
function isStrongPassword(password) {
  if (password.length < 8) return false; // bad case first, then leave

  for (const character of password) {
    if ("0123456789".includes(character)) return true; // one digit is enough
  }
  return false; // the loop ended without finding a digit
}

// 3. Price after a discount. percent is optional and defaults to 10.
//    finalPrice(200) → 180     finalPrice(200, 50) → 100
//    The default is missing from the first line. Add it there.
function finalPrice(price, percent = 10) {
  return price - (price * percent) / 100; // take the percentage off the price
}

// 4. Write an arrow function, square, that returns n × n.
const square = (n) => n * n;

// 5. Call `action` with every number from 1 to `limit`, and return the sum of
//    everything that `action` gave back.  sumOf(3, square) → 1 + 4 + 9 = 14
function sumOf(limit, action) {
  let sum = 0; // the "build a result" pattern from lesson 04
  for (let n = 1; n <= limit; n++) {
    sum += action(n); // we do not know what action does, and do not need to
  }
  return sum;
}

// ── Checks: do not change anything below ──────────────────────
check("1. bigger(3, 9) is 9", () => bigger(3, 9), 9);
check("2. strong, short and digit-free passwords", () => [isStrongPassword("node12345"), isStrongPassword("a1"), isStrongPassword("javascript")], [true, false, false]);
check("3. finalPrice uses its default", () => [finalPrice(200), finalPrice(200, 50)], [180, 100]);
check("4. square(7) is 49", () => square(7), 49);
check("5. sumOf(3, square) is 14", () => sumOf(3, (n) => n * n), 14);
