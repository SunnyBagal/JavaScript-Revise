// ══════════════════════════════════════════════════════════════
//  LESSON 12 · CLASSES AND THIS
//  Run: bun intermediate/12-classes-and-this/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A class is a blueprint. "new" builds an object from it.
//
//  PICTURE
//
//      class User            new User("Asha")      new User("Ravi")
//      ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
//      │ constructor  │ ───▶ │ name: "Asha" │      │ name: "Ravi" │
//      │ greet()      │      └──────┬───────┘      └──────┬───────┘
//      └──────▲───────┘             │                     │
//             └─────────────────────┴─────────────────────┘
//               both objects share the same greet() method

// ── 1. A first class ──────────────────────────────────────────

console.log("1. class and new");

class User {
  // constructor runs once for every "new User(...)".
  constructor(name) {
    this.name = name; // "this" is the object being built right now
  }

  // Methods are written without the word function.
  greet() {
    return `Hi, I am ${this.name}`; // "this" is the object before the dot
  }
}

const asha = new User("Asha");
const ravi = new User("Ravi");
console.log(asha.greet()); // this = asha
console.log(ravi.greet()); // this = ravi
console.log(asha instanceof User); // true  was it built from this class?

// ── 2. Private fields, getters, static ────────────────────────

console.log("\n2. Private fields");

class Account {
  #balance = 0; // "#" makes it private. JavaScript itself blocks access.

  deposit(amount) {
    if (amount <= 0) throw new Error("Amount must be positive");
    this.#balance += amount;
    return this; // returning this allows chaining: a.deposit(1).deposit(2)
  }

  // A getter is read like a normal value, without ( ).
  get balance() {
    return this.#balance;
  }

  // static belongs to the class, not to one object.
  static withBonus() {
    return new Account().deposit(100);
  }
}

const account = Account.withBonus().deposit(50);
console.log(account.balance); // 150
// account.#balance = 1000000  ← SyntaxError, even if you try

// ── 3. extends: build on another class ────────────────────────

console.log("\n3. Inheritance");

class Admin extends User {
  constructor(name, level) {
    super(name); // run the parent constructor first. Required before "this".
    this.level = level;
  }

  greet() {
    return `${super.greet()}, admin level ${this.level}`; // reuse the parent's version
  }
}
console.log(new Admin("Meera", 2).greet());

// ── 4. The most useful case: your own errors ──────────────────

console.log("\n4. Custom errors");

// Lesson 10 added status by hand. A class does it the same way every time.
// Why: real APIs have a small family of these, and one place that handles them.
class HttpError extends Error {
  constructor(status, message) {
    super(message); // gives us message and the stack trace
    this.name = "HttpError";
    this.status = status;
  }
}

try {
  throw new HttpError(404, "User not found");
} catch (error) {
  if (error instanceof HttpError) console.log(error.status, error.message);
  else throw error;
}

// ── 5. How "this" gets lost ───────────────────────────────────

console.log("\n5. Losing this");

const greet = asha.greet; // only the function was copied. The object stayed behind.
try {
  greet(); // nothing before a dot, so this is undefined
} catch (error) {
  console.log(error.name); // TypeError
}

// The fix: wrap it in an arrow function, so there is a dot again.
const safeGreet = () => asha.greet();
console.log(safeGreet());

//    CALL                 "this" IS
//    asha.greet()         asha
//    greet()              undefined
//    new User()           the new object
//    arrow function       whatever "this" was where the arrow was written

// ── 6. Closure or class? ──────────────────────────────────────
//
//    closure   one small thing with some private state   createCounter()
//    class     many objects of a kind, or your own errors
//    neither   plain data. Use a plain object.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    User("Asha")            forgot new: TypeError
//    setTimeout(asha.greet)  this is lost, use () => asha.greet()
//    this.x before super()   ReferenceError in a child class
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    constructor  fills the object     #field   private
//    extends      builds on a parent   super    talks to the parent
//
//  NEXT  Open exercise.js in this folder.
