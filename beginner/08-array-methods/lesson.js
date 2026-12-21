// ══════════════════════════════════════════════════════════════
//  LESSON 08 · ARRAY METHODS
//  Run: bun beginner/08-array-methods/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   map, filter and reduce replace most of the loops you write.
//
//  PICTURE
//
//      map      [ 1, 2, 3 ]  ──  n × 10  ──▶  [ 10, 20, 30 ]   same length
//      filter   [ 1, 2, 3 ]  ──  n > 1   ──▶  [ 2, 3 ]         fewer items
//      find     [ 1, 2, 3 ]  ──  n > 1   ──▶  2                one item
//      reduce   [ 1, 2, 3 ]  ──  a + b   ──▶  6                one value
//
//  Each one takes a callback (lesson 05) and calls it for every item.

const products = [
  { id: 1, name: "Pen", price: 10, stock: 50 },
  { id: 2, name: "Bag", price: 900, stock: 0 },
  { id: 3, name: "Book", price: 250, stock: 8 },
];

// ── 1. map: change every item ─────────────────────────────────

console.log("1. map");

// The callback returns the new version of one item. map collects them.
// Why: the original stays as it was, so nothing else in the program breaks.
const names = products.map((product) => product.name);
console.log(names); // [ 'Pen', 'Bag', 'Book' ]

const withTax = products.map((product) => product.price * 1.18);
console.log(withTax);

// ── 2. filter: keep some items ────────────────────────────────

console.log("\n2. filter");

// The callback answers true (keep) or false (drop).
// You built this yourself in lesson 06. It was called keep().
const available = products.filter((product) => product.stock > 0);
console.log(available.length); // 2

// ── 3. find, some, every ──────────────────────────────────────

console.log("\n3. find, some, every");

// find returns the first match, and stops looking.
const book = products.find((product) => product.id === 3);
console.log(book.name); // Book

// No match gives undefined. Why it matters: in an API that is your 404.
console.log(products.find((product) => product.id === 99)); // undefined

console.log(products.some((product) => product.stock === 0)); // true   at least one?
console.log(products.every((product) => product.price > 5)); // true   all of them?

// ── 4. reduce: many values become one ─────────────────────────

console.log("\n4. reduce");

// sum      what we have so far
// product  the current item
// 0        the value sum starts with
const stockValue = products.reduce((sum, product) => sum + product.price * product.stock, 0);
console.log(stockValue); // 2500

//    step   sum before   item            sum after
//    1      0            Pen  10 × 50    500
//    2      500          Bag  900 × 0    500
//    3      500          Book 250 × 8    2500

// The one value may also be an object. Grouping works like this:
const groups = products.reduce((result, product) => {
  const key = product.stock > 0 ? "available" : "soldOut";
  result[key] = result[key] ?? []; // create the list the first time we need it
  result[key].push(product.name);
  return result; // hand the object to the next step
}, {});
console.log(groups); // { available: [ 'Pen', 'Book' ], soldOut: [ 'Bag' ] }

// ── 5. Sorting ────────────────────────────────────────────────

console.log("\n5. toSorted");

// The callback compares two items:
//    negative  a goes first       positive  b goes first       0  same
const cheapFirst = products.toSorted((a, b) => a.price - b.price);
console.log(cheapFirst.map((product) => product.name)); // [ 'Pen', 'Book', 'Bag' ]
// Why toSorted: it returns a copy. The older sort() reorders the original.

// Without a callback, items are compared as text, and "10" comes before "9".
console.log([10, 9, 1].toSorted()); // [ 1, 10, 9 ]
console.log([10, 9, 1].toSorted((a, b) => a - b)); // [ 1, 9, 10 ]

console.log(["Ravi", "Asha"].toSorted((a, b) => a.localeCompare(b))); // text, A to Z

// ── 6. Chaining ───────────────────────────────────────────────

console.log("\n6. Chaining");

// Each method returns an array, so the next one can start straight away.
// Read it from top to bottom, like a recipe.
const menu = products
  .filter((product) => product.stock > 0) // 1. only what we can sell
  .toSorted((a, b) => b.price - a.price) // 2. most expensive first
  .map((product) => `${product.name} ₹${product.price}`) // 3. as text
  .join(", "); // 4. as one line
console.log(menu); // Book ₹250, Pen ₹10

// ── 7. forEach ────────────────────────────────────────────────

console.log("\n7. forEach");

// Runs the callback and returns nothing. Use it to do something, not to build something.
names.forEach((name, index) => console.log(index, name));

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    map((n) => { n * 2 })    [undefined, ...] because return is missing
//    reduce without the 0     crashes when the list is empty
//    find(...).name           crashes when nothing was found, use ?.name
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    "change each"   map          "is there any"   some
//    "only those"    filter       "are they all"   every
//    "the one with"  find         "add it all up"  reduce
//
//  NEXT  Open exercise.js in this folder.
