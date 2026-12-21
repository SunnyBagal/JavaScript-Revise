// ══════════════════════════════════════════════════════════════
//  EXERCISE 07 · OBJECTS AND JSON
//  Run: bun beginner/07-objects/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     keys and values, brackets, ?., Object.entries, JSON
//  USES AGAIN   ?? (03), loops (04), functions (05), arrays (06)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

const cart = [
  { name: "Notebook", price: 60, quantity: 3 },
  { name: "Pen", price: 10, quantity: 5 },
  { name: "Bag", price: 900, quantity: 1 },
];

// 1. Return the total price of a cart: price × quantity for every item, added up.
function cartTotal(items) {
  // your code here
}

// 2. Return the user's city, or "unknown" when the address or city is missing.
function cityOf(user) {
  // your code here
}

// 3. Count how often each word appears.
//    countWords(["a", "b", "a"]) → { a: 2, b: 1 }
//    Hint: the key is in a variable, so you need square brackets.
function countWords(words) {
  // your code here
}

// 4. Return the name of the item with the highest price in the cart.
function mostExpensive(items) {
  // your code here
}

// 5. `text` is JSON for one user. Parse it, add 1 to the age, return JSON text again.
//    birthday('{"name":"Asha","age":24}') → '{"name":"Asha","age":25}'
function birthday(text) {
  // your code here
}

// 6. Turn an object into a URL query: { page: 2, sort: "new" } → "page=2&sort=new"
function toQuery(params) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
check("1. the cart costs 1130", () => cartTotal(cart), 1130);
check("2. city, with and without an address", () => [cityOf({ address: { city: "Pune" } }), cityOf({ name: "Ravi" })], ["Pune", "unknown"]);
check("3. words are counted", () => countWords(["get", "post", "get", "get"]), { get: 3, post: 1 });
check("4. the bag costs the most", () => mostExpensive(cart), "Bag");
check("5. JSON in, JSON out", () => birthday('{"name":"Asha","age":24}'), '{"name":"Asha","age":25}');
check("6. query text", () => toQuery({ page: 2, sort: "new" }), "page=2&sort=new");
