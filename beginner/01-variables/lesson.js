// ══════════════════════════════════════════════════════════════
//  LESSON 01 · VARIABLES AND TYPES
//  Run: bun beginner/01-variables/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A variable is a name that points at a value.
//
//  PICTURE
//
//      name             value
//    ┌────────┐       ┌─────────┐
//    │  city  │ ────▶ │ "Pune"  │
//    └────────┘       └─────────┘
//    ┌────────┐       ┌─────────┐
//    │  age   │ ────▶ │   21    │
//    └────────┘       └─────────┘
//
//  WHAT RUNS THIS FILE
//
//    lesson.js  ──▶  Bun  ──▶  output in your terminal
//
//    Browsers can run JavaScript. Bun runs it outside the browser, which is
//    what makes backend programming possible. It reads your file, compiles it
//    to instructions the computer understands, and executes them.
//    Node.js does the same job. Everything here works in both.
//
//    bun --watch beginner/01-variables/lesson.js   reruns on every save
//
//  Text after two slashes is a comment. JavaScript skips it.
//  Comments are for people, and this course lives in them.

// ── 1. Printing ───────────────────────────────────────────────

// console.log prints a value in the terminal.
// Why: it is how you see what your program is doing. You will use it daily.
console.log("1. Printing");
console.log("Hello, JavaScript");

// ── 2. const: a name that stays put ───────────────────────────

console.log("\n2. const"); // \n starts a new line, which keeps the output readable

// "const" creates the name, "=" points it at the value on the right.
// Why: most values never change. const stops you replacing one by accident.
const city = "Pune";
console.log(city); // no quotes: print the value that the name points at
console.log("city"); // quotes: print these exact letters

// city = "Delhi";
// ↑ Remove the slashes and run again. You get:
//   TypeError: Assignment to constant variable.

// ── 3. let: a name that can move ──────────────────────────────

console.log("\n3. let");

// "let" creates a name that you may point at another value later.
// Why: counters, scores and totals have to change while a program runs.
let score = 0;
console.log(score); // 0

score = 10; // no "let" this time: the name already exists, we only move it
console.log(score); // 10

score = score + 5; // the right side runs first (10 + 5), then score moves to 15
console.log(score); // 15

//    before             after
//    score ──▶ 10       score ──▶ 15

// ── 4. The basic types ────────────────────────────────────────

console.log("\n4. Types");

const language = "JavaScript"; // string: text, always inside quotes
const lessons = 32; // number: whole numbers and decimals are the same type
const isFun = true; // boolean: only true or false, used for decisions
let nickname; // undefined: the name exists, but nobody gave it a value
const middleName = null; // null: "empty", and somebody chose that on purpose

// typeof tells you which type a value has.
// Why: many bugs are a string where you expected a number.
console.log(typeof language); // "string"
console.log(typeof lessons); // "number"
console.log(typeof isFun); // "boolean"
console.log(typeof nickname); // "undefined"
console.log(typeof middleName); // "object": a famous 1995 mistake, kept so old sites still work

//    TYPE        EXAMPLE        QUESTION IT ANSWERS
//    string      "Pune"         what does it say?
//    number      21             how many?
//    boolean     true           yes or no?
//    undefined   undefined      was it ever set?
//    null        null           was it left empty on purpose?

// ── 5. Naming ─────────────────────────────────────────────────

console.log("\n5. Naming");

// camelCase: first word small, every next word starts with a capital.
// Why: names cannot contain spaces, and every JavaScript team writes this way.
const favouriteFood = "dosa";
console.log(favouriteFood);

// A good name answers "what is this?" without a comment.
//    weak:  const x = 7;
//    good:  const daysInWeek = 7;

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    const total;           const needs a value immediately
//    let age = 20;
//    let age = 21;          the second "let" fails, write: age = 21
//    console.log(Age);      Age and age are two different names
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    const   first choice, for everything
//    let     only when the value has to change
//    var     the old way. You will read it in old code. Do not write it.
//
//  NEXT  Open exercise.js in this folder.
