// ══════════════════════════════════════════════════════════════
//  LESSON 10 · ERRORS AND DEBUGGING
//  Run: bun beginner/10-errors-and-debugging/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   An error stops the program, unless something catches it.
//
//  PICTURE
//
//      main()  ──calls──▶  checkout()  ──calls──▶  pay()
//                                                   │ throw new Error("No money")
//                                                   ▼
//      catch here  ◀────── passes through ◀──────  stops here
//
//      An error travels back up through the calls until a catch stops it.
//      No catch anywhere? The program ends and prints the error.

// ── 1. How to read an error ───────────────────────────────────

console.log("1. Reading an error");

//    TypeError: undefined is not an object (evaluating 'user.address.city')
//    ─────┬───  ─────────────────────────┬────────────────────────────────
//         │                              └ what went wrong
//         └ which kind of error
//
//          at getCity (/app/user.js:12:20)
//             ───┬───  ─────┬────── ┬─ ┬─
//                │          │       │  └ column
//                │          │       └ line   ← go here first
//                │          └ file
//                └ function
//
//    KIND             USUALLY MEANS
//    ReferenceError   that name does not exist here. A typo, or scope.
//    TypeError        wrong type of value. Very often undefined.
//    SyntaxError      the code cannot be read. A missing bracket or comma.

// ── 2. try / catch ────────────────────────────────────────────

console.log("\n2. try / catch");

try {
  // Code that may fail goes in here.
  JSON.parse("{ broken json"); // throws a SyntaxError
  console.log("never printed"); // an error skips the rest of the try block
} catch (error) {
  // We land here with the error object. The program keeps running.
  console.log(error.name); // SyntaxError
} finally {
  // Runs either way. Why: this is the place to close files and connections.
  console.log("finally always runs");
}
console.log("still alive");

// ── 3. throw your own ─────────────────────────────────────────

console.log("\n3. throw");

function divide(a, b) {
  // Stop at once when the input makes no sense.
  // Why: a clear error here beats a strange NaN three files later.
  if (b === 0) throw new Error("Cannot divide by zero");
  return a / b;
}

try {
  divide(10, 0);
} catch (error) {
  console.log(error.message); // Cannot divide by zero
}

// ── 4. Your own kinds of error ────────────────────────────────

console.log("\n4. Extra details on errors");

// An error is an object, so you can attach data to it.
function findUser(id) {
  const error = new Error(`User ${id} not found`);
  error.status = 404; // an API turns this into the response status
  throw error;
}

try {
  findUser(7);
} catch (error) {
  // Handle what you expected, and pass on what you did not.
  if (error.status === 404) console.log(`404: ${error.message}`);
  else throw error; // Why: swallowing unknown errors hides real bugs
}

// ── 5. When to use what ───────────────────────────────────────
//
//    expected, everyday case     return a value      user typed a wrong age
//    cannot continue             throw               config file is missing
//    you can recover             try / catch         network failed, try again

// ── 6. Debugging, step by step ────────────────────────────────

console.log("\n6. Debugging");

//    ① Read the error. Go to the line it names.
//    ② Print the values just before that line.
//    ③ Find the first value that is not what you expected.
//    ④ Fix that one thing. Run again.

const cart = [{ item: "Pen", price: 10 }, { item: "Bag", price: "900" }];

// { cart } prints the name together with the value.
console.log({ cart });

// console.table draws lists of objects as a table. Look at the price column:
// one number, one string. That is the bug.
console.table(cart);

const wrong = cart.reduce((sum, row) => sum + row.price, 0);
console.log(wrong); // "10900"  the string "900" was glued on, not added

const right = cart.reduce((sum, row) => sum + Number(row.price), 0);
console.log(right); // 910

// Writing the word "debugger" in your code pauses the program there, if you
// start it with: bun --inspect-brk file.js

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    catch (error) { }        an empty catch hides the bug from you
//    throw "failed"           throw an Error, or you lose the line number
//    try around everything    keep it small, around what can really fail
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    throw       stop, something is wrong
//    try/catch   deal with it
//    finally     clean up, whatever happened
//
//  You have finished BEGINNER.
//  NEXT  Open exercise.js. It is a small project that uses lessons 01 to 09.
