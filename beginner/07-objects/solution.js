// ══════════════════════════════════════════════════════════════
//  SOLUTION 07 · OBJECTS AND JSON
//  Run: bun beginner/07-objects/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     keys and values, brackets, ?., Object.entries, JSON
//  USES AGAIN   ?? (03), loops (04), functions (05), arrays (06)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

const cart = [
  { name: "Notebook", price: 60, quantity: 3 },
  { name: "Pen", price: 10, quantity: 5 },
  { name: "Bag", price: 900, quantity: 1 },
];

// 1. Return the total price of a cart: price × quantity for every item, added up.
function cartTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.quantity; // read two keys from each object
  }
  return total;
}

// 2. Return the user's city, or "unknown" when the address or city is missing.
function cityOf(user) {
  return user.address?.city ?? "unknown"; // ?. avoids the crash, ?? fills the gap
}

// 3. Count how often each word appears.
//    countWords(["a", "b", "a"]) → { a: 2, b: 1 }
//    Hint: the key is in a variable, so you need square brackets.
function countWords(words) {
  const counts = {};
  for (const word of words) {
    counts[word] = (counts[word] ?? 0) + 1; // first time: undefined becomes 0
  }
  return counts;
}

// 4. Return the name of the item with the highest price in the cart.
function mostExpensive(items) {
  let best = items[0];
  for (const item of items) {
    if (item.price > best.price) best = item; // "largest" from lesson 06, on objects
  }
  return best.name;
}

// 5. `text` is JSON for one user. Parse it, add 1 to the age, return JSON text again.
//    birthday('{"name":"Asha","age":24}') → '{"name":"Asha","age":25}'
function birthday(text) {
  const user = JSON.parse(text); // text → object
  user.age += 1; // change it while it is an object
  return JSON.stringify(user); // object → text, ready to send
}

// 6. Turn an object into a URL query: { page: 2, sort: "new" } → "page=2&sort=new"
function toQuery(params) {
  const parts = [];
  for (const [key, value] of Object.entries(params)) {
    parts.push(`${key}=${value}`);
  }
  return parts.join("&"); // join puts & between items, never at the end
}

// ── Checks: do not change anything below ──────────────────────
check("1. the cart costs 1130", () => cartTotal(cart), 1130);
check("2. city, with and without an address", () => [cityOf({ address: { city: "Pune" } }), cityOf({ name: "Ravi" })], ["Pune", "unknown"]);
check("3. words are counted", () => countWords(["get", "post", "get", "get"]), { get: 3, post: 1 });
check("4. the bag costs the most", () => mostExpensive(cart), "Bag");
check("5. JSON in, JSON out", () => birthday('{"name":"Asha","age":24}'), '{"name":"Asha","age":25}');
check("6. query text", () => toQuery({ page: 2, sort: "new" }), "page=2&sort=new");
