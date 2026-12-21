// This file is a module. It is used by lesson.js next to it.
// Everything in here is private, except what is marked with "export".

const SYMBOL = "₹"; // not exported, so no other file can see it

// Named export. A module can have as many as you like.
export function format(amount) {
  return `${SYMBOL}${amount.toFixed(2)}`; // toFixed(2) = always two decimals
}

export const TAX_RATE = 0.18;

// This line runs once, no matter how many files import the module.
console.log("(money.js was loaded)");
