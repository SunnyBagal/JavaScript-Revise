// ══════════════════════════════════════════════════════════════
//  SOLUTION 02 · STRINGS AND NUMBERS
//  Run: bun beginner/02-strings-and-numbers/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     template literals, string methods, maths, Number()
//  USES AGAIN   const, let (01)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

const price = 250; // price of one ticket
const quantityText = "4"; // it came from a form, so it is a string
const rawName = "  rIYA  ";

// 1. Turn quantityText into a real number.
const quantity = Number(quantityText);

// 2. Total price = price × quantity.
const total = price * quantity;

// 3. Remove the spaces from rawName and make it lower case: "riya"
const lowerName = rawName.trim().toLowerCase();

// 4. Make only the first letter a capital: "Riya"
//    Hint: first letter with toUpperCase(), plus everything after it with slice(1).
const niceName = lowerName[0].toUpperCase() + lowerName.slice(1);

// 5. Use a template literal to build exactly: "Riya, your total is ₹1000"
const message = `${niceName}, your total is ₹${total}`;

// 6. 17 sweets are shared equally by 5 children. How many are left over?
const leftOver = 17 % 5;

// 7. (from lesson 01) balance starts at 1500. Take `total` away from it.
let balance = 1500;
balance -= total; // same as: balance = balance - total

// ── Checks: do not change anything below ──────────────────────
check("1. quantity is the number 4", () => quantity, 4);
check("2. total is 1000", () => total, 1000);
check("3. lowerName is clean", () => lowerName, "riya");
check("4. niceName has a capital", () => niceName, "Riya");
check("5. message reads correctly", () => message, "Riya, your total is ₹1000");
check("6. two sweets are left", () => leftOver, 2);
check("7. balance is 500 after paying", () => balance, 500);
