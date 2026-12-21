// ══════════════════════════════════════════════════════════════
//  LESSON 07 · OBJECTS AND JSON
//  Run: bun beginner/07-objects/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   An object groups related values, and each value has a label.
//
//  PICTURE
//
//      user
//      ┌──────────┬──────────────────┐
//      │ KEY      │ VALUE            │
//      ├──────────┼──────────────────┤
//      │ name     │ "Asha"           │   user.name
//      │ age      │ 24               │   user.age
//      │ address  │ ┌──────┬───────┐ │
//      │          │ │ city │"Pune" │ │   user.address.city
//      │          │ └──────┴───────┘ │
//      └──────────┴──────────────────┘
//
//      Array:   ordered, you ask by position    list[0]
//      Object:  labelled, you ask by name       user.name

// ── 1. Create and read ────────────────────────────────────────

console.log("1. Create and read");

const user = {
  name: "Asha", // key: value, with a comma after each pair
  age: 24,
  address: { city: "Pune" }, // a value can be another object
};

console.log(user.name); // Asha   dot notation, the usual way
console.log(user.address.city); // Pune   follow the path, one dot at a time

// Square brackets take the key from a variable.
// Why: use them when you do not know the key until the program runs.
const field = "age";
console.log(user[field]); // 24         looks up "age"
console.log(user.field); // undefined  looks for a key really called "field"

// ── 2. Change it ──────────────────────────────────────────────

console.log("\n2. Change");

user.age = 25; // update an existing key
user.email = "asha@mail.com"; // add a new key, just by assigning it
delete user.email; // remove a key
console.log(user);

// ── 3. When something is missing ──────────────────────────────

console.log("\n3. Optional chaining");

console.log(user.phone); // undefined  a missing key is not an error
// console.log(user.phone.number);
// ↑ TypeError: undefined is not an object. This is the error you will meet most.

// ?. stops and gives undefined when the left side is missing.
console.log(user.phone?.number); // undefined, and no crash
console.log(user.phone?.number ?? "no phone"); // with a fallback from lesson 03

// ── 4. Loop over keys and values ──────────────────────────────

console.log("\n4. Looping");

const stock = { pen: 12, book: 0, bag: 4 };

console.log(Object.keys(stock)); // [ 'pen', 'book', 'bag' ]
console.log(Object.values(stock)); // [ 12, 0, 4 ]

// Object.entries gives [key, value] pairs, ready for a for...of loop.
for (const [item, count] of Object.entries(stock)) {
  console.log(`${item}: ${count > 0 ? count : "sold out"}`);
}

// ── 5. Functions inside objects ───────────────────────────────

console.log("\n5. Methods");

const account = {
  balance: 100,
  // A function in an object is called a method.
  deposit(amount) {
    this.balance += amount; // "this" is the object before the dot: account
    return this.balance;
  },
};
console.log(account.deposit(50)); // 150
// You have used methods all along: console.log is "log", inside "console".

// ── 6. A list of objects ──────────────────────────────────────

console.log("\n6. Lists of objects");

// The most common shape in backend work. A database table looks like this.
const orders = [
  { id: 1, item: "pen", paid: true },
  { id: 2, item: "bag", paid: false },
];
for (const order of orders) {
  if (!order.paid) console.log(`Order ${order.id} is unpaid`);
}

// ── 7. JSON: objects as text ──────────────────────────────────

console.log("\n7. JSON");

//    your program                 network or file             another program
//    { id: 1 }  ──stringify──▶    '{"id":1}'   ──parse──▶     { id: 1 }
//    object                       plain text                  object

// Only text can travel over a network. JSON is the agreed text format.
const asText = JSON.stringify(orders[0]);
console.log(asText); // {"id":1,"item":"pen","paid":true}
console.log(typeof asText); // string

const backAgain = JSON.parse(asText); // text → a real object you can use
console.log(backAgain.item); // pen
// Why: every API request and response you write will use these two functions.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    { name = "Asha" }      inside an object it is a colon, name: "Asha"
//    user[name]             looks for a variable called name. Use user["name"]
//    { a: 1 } === { a: 1 }  false. Two separate objects are never ===
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    user.key  user[variable]   read
//    user.a?.b ?? fallback      read safely
//    Object.entries(user)       loop
//    JSON.stringify / parse     send and receive
//
//  NEXT  Open exercise.js in this folder.
