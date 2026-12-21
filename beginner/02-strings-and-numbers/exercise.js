// ══════════════════════════════════════════════════════════════
//  EXERCISE 02 · STRINGS AND NUMBERS
//  Run: bun beginner/02-strings-and-numbers/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     template literals, string methods, maths, Number()
//  USES AGAIN   const, let (01)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

const price = 250; // price of one ticket
const quantityText = "4"; // it came from a form, so it is a string
const rawName = "  rIYA  ";

// 1. Turn quantityText into a real number.
const quantity = undefined;

// 2. Total price = price × quantity.
const total = undefined;

// 3. Remove the spaces from rawName and make it lower case: "riya"
const lowerName = undefined;

// 4. Make only the first letter a capital: "Riya"
//    Hint: first letter with toUpperCase(), plus everything after it with slice(1).
const niceName = undefined;

// 5. Use a template literal to build exactly: "Riya, your total is ₹1000"
const message = undefined;

// 6. 17 sweets are shared equally by 5 children. How many are left over?
const leftOver = undefined;

// 7. (from lesson 01) balance starts at 1500. Take `total` away from it.
let balance = 1500;
// your code here

// ── Checks: do not change anything below ──────────────────────
check("1. quantity is the number 4", () => quantity, 4);
check("2. total is 1000", () => total, 1000);
check("3. lowerName is clean", () => lowerName, "riya");
check("4. niceName has a capital", () => niceName, "Riya");
check("5. message reads correctly", () => message, "Riya, your total is ₹1000");
check("6. two sweets are left", () => leftOver, 2);
check("7. balance is 500 after paying", () => balance, 500);
