// ══════════════════════════════════════════════════════════════
//  LESSON 02 · STRINGS AND NUMBERS
//  Run: bun beginner/02-strings-and-numbers/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Strings hold text, numbers do maths, and mixing them causes bugs.
//
//  PICTURE   Every character has a position, and counting starts at 0.
//
//      const word = "NODE"
//
//        ┌───┬───┬───┬───┐
//        │ N │ O │ D │ E │      word.length is 4
//        └───┴───┴───┴───┘
//          0   1   2   3        word[0] is "N"

// ── 1. Maths ──────────────────────────────────────────────────

console.log("1. Maths");

console.log(7 + 2); // 9    add
console.log(7 - 2); // 5    subtract
console.log(7 * 2); // 14   multiply
console.log(7 / 2); // 3.5  divide
console.log(7 ** 2); // 49  power: 7 × 7

// % gives what is left over after dividing.
// Why: it answers "is this even?" and "every third item", both very common.
console.log(7 % 2); // 1  because 7 = 2 + 2 + 2 and 1 is left over

console.log(2 + 3 * 4); // 14  multiplication goes first, as in school
console.log((2 + 3) * 4); // 20  brackets go before everything

// ── 2. Changing a number in place ─────────────────────────────

console.log("\n2. Shortcuts");

let coins = 10;
coins += 5; // same as: coins = coins + 5
coins -= 3; // same as: coins = coins - 3
coins++; // add exactly 1. You will see this in every loop.
console.log(coins); // 13

// ── 3. Rounding ───────────────────────────────────────────────

console.log("\n3. Math toolbox");

// Math is a built-in toolbox. Nothing to install.
console.log(Math.round(4.6)); // 5   nearest whole number
console.log(Math.floor(4.9)); // 4   always down
console.log(Math.ceil(4.1)); // 5    always up
console.log(Math.max(3, 9, 5)); // 9  the largest

// Math.random gives a decimal from 0 up to, but not including, 1.
// × 6 stretches it to 0–5.99, floor cuts it to 0–5, + 1 makes it 1–6.
console.log(Math.floor(Math.random() * 6) + 1); // a dice roll

// Computers store decimals in binary, so some come out slightly off.
// Why it matters: store money as whole paise or cents, never as 10.99.
console.log(0.1 + 0.2); // 0.30000000000000004

// ── 4. Building text ──────────────────────────────────────────

console.log("\n4. Template literals");

const user = "Asha";
const unread = 3;

// Backticks let you drop values into text with ${ }.
// Why: it reads like the final sentence. Joining with + gets messy fast.
console.log(`Hi ${user}, you have ${unread} messages`);
console.log(`Next week that is ${unread * 2}`); // any calculation works inside ${ }

// ── 5. String tools ───────────────────────────────────────────

console.log("\n5. String methods");

const email = "  Asha@Example.com ";

// A method is an action that belongs to a value. You call it with a dot.
console.log(email.trim()); // removes the spaces at both ends
console.log(email.trim().toLowerCase()); // methods chain, left to right

// Strings never change. A method always hands back a new string.
console.log(email); // still has its spaces and capitals

const cleanEmail = email.trim().toLowerCase(); // so keep the result in a name
console.log(cleanEmail.length); // 16  how many characters
console.log(cleanEmail[0]); // "a"  first character, position 0
console.log(cleanEmail.includes("@")); // true  is this text inside?
console.log(cleanEmail.slice(0, 4)); // "asha"  from 0 up to, not including, 4
console.log(cleanEmail.replace("example", "mail")); // swaps the first match
console.log("a,b,c".split(",")); // [ 'a', 'b', 'c' ]  cut text into a list

// ── 6. Text that looks like a number ──────────────────────────

console.log("\n6. Converting");

// Everything a user types, and everything in a URL, arrives as a string.
const typed = "25";

console.log(typed + 5); // "255"  + with a string glues text together
console.log(Number(typed) + 5); // 30  Number() turns text into a real number
console.log(String(25) + "5"); // "255"  String() goes the other way

// NaN means "Not a Number": the conversion failed.
console.log(Number("hello")); // NaN
console.log(Number.isNaN(Number("hello"))); // true  the safe way to test for it

//    "25" + 5            Number("25") + 5
//    ┌──┐ ┌─┐            ┌──┐   ┌─┐
//    │25│+│5│ = "255"    │25│ + │5│ = 30
//    └──┘ └─┘            └──┘   └─┘
//    glue                add

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    "Hi ${user}"        normal quotes print ${user} literally, use backticks
//    email.trim()        the result is thrown away unless you store it
//    word[word.length]   undefined. The last one is word[word.length - 1]
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    `${value}`   build text
//    Number(x)    text → number, before you do any maths
//    %            what is left over
//
//  NEXT  Open exercise.js in this folder.
