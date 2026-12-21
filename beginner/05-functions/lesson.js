// ══════════════════════════════════════════════════════════════
//  LESSON 05 · FUNCTIONS
//  Run: bun beginner/05-functions/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A function is a named machine: values go in, one value comes out.
//
//  PICTURE
//
//        4, 5                                  20
//      ────────▶ ┌────────────────────┐ ────────────▶
//      arguments │  area(width, height)│   return value
//                │  width * height     │
//                └────────────────────┘

// ── 1. Create it, then call it ────────────────────────────────

console.log("1. Create and call");

// "function" + a name + parameters in ( ) + the body in { }.
// width and height are parameters: empty slots that are filled on every call.
function area(width, height) {
  return width * height; // hands the answer back and ends the function
}

// Writing area(4, 5) calls the function. Without ( ) nothing runs.
// Why functions matter: write the logic once, use it a thousand times,
// and fix a bug in one place.
console.log(area(4, 5)); // 20
console.log(area(10, 2)); // 20

const roomSize = area(3, 6); // the returned value can be stored like any other
console.log(roomSize); // 18

// ── 2. return is not console.log ──────────────────────────────

console.log("\n2. return");

function printsOnly(n) {
  console.log(n * 2); // shows it to a person, but the program gets nothing
}
function returnsIt(n) {
  return n * 2; // gives it to the program, which can keep working with it
}

const a = printsOnly(5); // prints 10
const b = returnsIt(5);
console.log(a); // undefined  no return means undefined
console.log(b); // 10

// ── 3. Leaving early ──────────────────────────────────────────

console.log("\n3. Early return");

// Handle the bad cases first and leave. The main path then stays flat.
// Why: you will write nearly every API handler in this shape.
function withdraw(balance, amount) {
  if (amount <= 0) return "Amount must be positive";
  if (amount > balance) return "Not enough money";
  return `New balance: ${balance - amount}`;
}

console.log(withdraw(100, -5)); // Amount must be positive
console.log(withdraw(100, 500)); // Not enough money
console.log(withdraw(100, 30)); // New balance: 70

// ── 4. Default values ─────────────────────────────────────────

console.log("\n4. Defaults");

// "= value" is used when the caller leaves that argument out.
function greet(name = "friend") {
  return `Hello, ${name}`;
}
console.log(greet("Asha")); // Hello, Asha
console.log(greet()); // Hello, friend

// ── 5. Arrow functions ────────────────────────────────────────

console.log("\n5. Arrow functions");

// The same machine, written shorter and stored in a const.
const double = (n) => {
  return n * 2;
};

// When the body is one expression, { } and return can both go.
const triple = (n) => n * 3;

console.log(double(4), triple(4)); // 8 12
// Why: arrows are ideal when you hand a small function to another function.

// ── 6. A function is a value too ──────────────────────────────

console.log("\n6. Passing functions around");

// action is a parameter that expects a function. This is a "callback":
// you give someone your function, and they decide when to call it.
function repeat(times, action) {
  for (let i = 0; i < times; i++) {
    action(i); // call whatever we were given
  }
}

repeat(3, (i) => console.log(`callback ${i}`));

// Pass the function, do not call it:
//    repeat(3, sayHi)      hands over the machine
//    repeat(3, sayHi())    runs it now and hands over its result

// ── 7. Scope: who can see what ────────────────────────────────

console.log("\n7. Scope");

//    ┌─ file ─────────────────────────────┐
//    │  tax                               │
//    │   ┌─ function addTax ───────────┐  │
//    │   │  price, result              │  │   inside can look out
//    │   └─────────────────────────────┘  │   outside cannot look in
//    └────────────────────────────────────┘

const tax = 0.18;

function addTax(price) {
  const result = price + price * tax; // can see tax, which lives outside
  return result;
}

console.log(addTax(100)); // 118
// console.log(result);  ← ReferenceError: result only exists inside addTax
// Why: names inside a function cannot clash with names anywhere else.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    (n) => { n * 2 }     curly brackets need a return
//    code after return    never runs
//    console.log(area)    prints the function itself, you forgot ( )
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    parameters go in, return comes out
//    check bad input first, return early
//    functions can be passed to functions
//
//  NEXT  Open exercise.js in this folder.
