// ══════════════════════════════════════════════════════════════
//  SOLUTION 04 · LOOPS
//  Run: bun beginner/04-loops/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     for, while, for...of, break, continue
//  USES AGAIN   let (01), %, strings (02), if and ternary (03)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Add all even numbers from 1 to 10 (2 + 4 + 6 + 8 + 10).
let evenSum = 0;
for (let n = 1; n <= 10; n++) {
  if (n % 2 === 0) evenSum += n; // no remainder means the number is even
}

// 2. Count the vowels (a e i o u) in this word.
const word = "javascript";
let vowels = 0;
for (const letter of word) {
  if ("aeiou".includes(letter)) vowels++; // is this letter one of the five?
}

// 3. Build the word backwards. Start with "" and add letters.
let reversed = "";
for (const letter of word) {
  reversed = letter + reversed; // the new letter goes in front of the old ones
}

// 4. FizzBuzz, a classic interview question. For 1 to 15 add to `output`:
//      divisible by 3 and 5 → "FizzBuzz "
//      divisible by 3       → "Fizz "
//      divisible by 5       → "Buzz "
//      otherwise            → the number and a space, like "1 "
let output = "";
for (let n = 1; n <= 15; n++) {
  if (n % 15 === 0) output += "FizzBuzz "; // strictest check first (lesson 03)
  else if (n % 3 === 0) output += "Fizz ";
  else if (n % 5 === 0) output += "Buzz ";
  else output += `${n} `;
}

// 5. You save ₹500 a month. With a while loop, count the months needed for ₹3200.
let savings = 0;
let months = 0;
while (savings < 3200) {
  savings += 500; // this moves us towards the end, so the loop stops
  months++;
}

// ── Checks: do not change anything below ──────────────────────
check("1. the even sum is 30", () => evenSum, 30);
check("2. javascript has 3 vowels", () => vowels, 3);
check("3. the word is reversed", () => reversed, "tpircsavaj");
check("4. FizzBuzz is right", () => output.trim(), "1 2 Fizz 4 Buzz Fizz 7 8 Fizz Buzz 11 Fizz 13 14 FizzBuzz");
check("5. it takes 7 months", () => months, 7);
