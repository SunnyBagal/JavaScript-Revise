// ══════════════════════════════════════════════════════════════
//  LESSON 03 · DECISIONS
//  Run: bun beginner/03-decisions/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   if runs a block of code only when a condition is true.
//
//  PICTURE
//
//               ┌─────────────┐
//               │  age >= 18  │
//               └──────┬──────┘
//             true     │     false
//          ┌───────────┴───────────┐
//          ▼                       ▼
//      "Welcome"              "Too young"

// ── 1. Comparing ──────────────────────────────────────────────

console.log("1. Comparing");

// A comparison always produces a boolean.
console.log(5 > 3); // true
console.log(5 <= 3); // false  "less than or equal to"
console.log(5 === 5); // true   equal in value and in type
console.log(5 !== 3); // true   not equal

// === is strict. == converts types first and gives surprising answers.
// Why: always write ===. It removes a whole family of bugs.
console.log(5 === "5"); // false  a number is not a string
console.log(5 == "5"); // true   the string was converted without telling you

// ── 2. if / else if / else ────────────────────────────────────

console.log("\n2. if / else");

const marks = 72;

// Conditions are tried from top to bottom. The first true one wins, and
// the rest are skipped. Why it matters: put the strictest check first.
if (marks >= 90) {
  console.log("Grade A");
} else if (marks >= 60) {
  console.log("Grade B"); // ← this one runs
} else {
  console.log("Keep practising"); // runs only when nothing above was true
}

// ── 3. Combining conditions ───────────────────────────────────

console.log("\n3. and, or, not");

const isLoggedIn = true;
const isAdmin = false;

console.log(isLoggedIn && isAdmin); // false  AND: both must be true
console.log(isLoggedIn || isAdmin); // true   OR: one is enough
console.log(!isAdmin); // true   NOT: flips the value

//    A       B       A && B    A || B
//    true    true    true      true
//    true    false   false     true
//    false   false   false     false

// ── 4. Truthy and falsy ───────────────────────────────────────

console.log("\n4. Truthy and falsy");

// if accepts any value, not only booleans. These count as false:
//    false   0   ""   null   undefined   NaN
// Everything else counts as true, even "0" and an empty list [].
const username = "";

if (!username) {
  // Why: this is the shortest way to say "the user typed nothing".
  console.log("Please enter a name");
}

// ── 5. Short forms ────────────────────────────────────────────

console.log("\n5. Ternary and ??");

// condition ? valueIfTrue : valueIfFalse
// Why: use it to choose between two values. Use if to choose between two actions.
const stock = 0;
const label = stock > 0 ? "In stock" : "Sold out";
console.log(label); // "Sold out"

// ?? gives a fallback, only when the left side is null or undefined.
const savedVolume = 0;
console.log(savedVolume ?? 50); // 0   zero is a real answer, so it is kept
console.log(savedVolume || 50); // 50  || sees 0 as falsy and throws it away
// Why it matters: use ?? for defaults, or a real 0 or "" will disappear.

// ── 6. switch ─────────────────────────────────────────────────

console.log("\n6. switch");

const status = 404;

// switch compares one value with a list of exact answers.
// Why: cleaner than five else-ifs that all test the same variable.
switch (status) {
  case 200:
    console.log("OK");
    break; // leave the switch. Without break it falls into the next case.
  case 404:
    console.log("Not found"); // ← this one runs
    break;
  default: // when nothing matched
    console.log("Unknown status");
}

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    if (x = 5)            one "=" assigns. Compare with ===
//    if (x > 1 && < 10)    write the name twice: x > 1 && x < 10
//    if (day === "sat" || "sun")   always true: "sun" alone is truthy
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    ===         compare
//    && || !     combine
//    a ? b : c   choose a value
//    ??          default for null and undefined
//
//  NEXT  Open exercise.js in this folder.
