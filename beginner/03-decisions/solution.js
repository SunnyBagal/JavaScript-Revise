// ══════════════════════════════════════════════════════════════
//  SOLUTION 03 · DECISIONS
//  Run: bun beginner/03-decisions/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     if / else, ===, &&, ||, ternary, ??
//  USES AGAIN   let (01), %, template literals, Number() (02)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Set ticketPrice: under 5 → 0, under 18 → 100, everyone else → 200.
const age = 16;
let ticketPrice;
if (age < 5) {
  ticketPrice = 0; // the strictest condition goes first
} else if (age < 18) {
  ticketPrice = 100; // we only get here when age is 5 or more
} else {
  ticketPrice = 200; // everybody who is left
}

// 2. Use a ternary and % to store "even" or "odd" for this number.
const luckyNumber = 27;
const evenOrOdd = luckyNumber % 2 === 0 ? "even" : "odd";

// 3. A user may post when they are logged in AND not banned. Store a boolean.
const loggedIn = true;
const banned = false;
const canPost = loggedIn && !banned;

// 4. The user set brightness to 0 on purpose. Fall back to 80 only when it is missing.
const savedBrightness = 0;
const brightness = savedBrightness ?? 80;

// 5. typedAge is text from a form. Set ageMessage:
//      not a number  → "Enter a number"
//      anything else → "You are 30" (with the real value)
const typedAge = "30";
let ageMessage;
const parsedAge = Number(typedAge); // text → number before any check
if (Number.isNaN(parsedAge)) {
  ageMessage = "Enter a number"; // the conversion failed
} else {
  ageMessage = `You are ${parsedAge}`;
}

// 6. Set signal with a switch on light: red → "stop", green → "go", else → "wait".
const light = "green";
let signal;
switch (light) {
  case "red":
    signal = "stop";
    break; // without break, "go" would overwrite it
  case "green":
    signal = "go";
    break;
  default:
    signal = "wait";
}

// ── Checks: do not change anything below ──────────────────────
check("1. a 16 year old pays 100", () => ticketPrice, 100);
check("2. 27 is odd", () => evenOrOdd, "odd");
check("3. the user can post", () => canPost, true);
check("4. brightness 0 is kept", () => brightness, 0);
check("5. ageMessage is built", () => ageMessage, "You are 30");
check("6. green means go", () => signal, "go");
