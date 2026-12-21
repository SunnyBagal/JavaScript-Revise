// ══════════════════════════════════════════════════════════════
//  EXERCISE 08 · ARRAY METHODS
//  Run: bun beginner/08-array-methods/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     map, filter, find, reduce, toSorted, chaining
//  USES AGAIN   template literals (02), ternary (03), callbacks (05), ?. and objects (07)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

const students = [
  { name: "Asha", marks: 82, city: "Pune" },
  { name: "Ravi", marks: 35, city: "Delhi" },
  { name: "Meera", marks: 91, city: "Pune" },
  { name: "Kabir", marks: 58, city: "Delhi" },
];

// 1. Return the names of everyone who has 40 marks or more. (filter, then map)
function passedNames(list) {
  // your code here
}

// 2. Return the average marks. Use reduce. An empty list gives 0.
function averageMarks(list) {
  // your code here
}

// 3. Return the marks of the student with this name, or null when nobody matches.
function marksOf(list, name) {
  // your code here
}

// 4. Return a leaderboard, highest marks first: ["1. Meera (91)", "2. Asha (82)", ...]
//    Hint: map gives you the index as the second parameter.
function leaderboard(list) {
  // your code here
}

// 5. Group names by city: { Pune: ["Asha", "Meera"], Delhi: ["Ravi", "Kabir"] }
function groupByCity(list) {
  // your code here
}

// 6. Return a new list where every student also has `passed: true` or `passed: false`.
//    Build a new object with name, marks and passed. Do not touch the originals.
function withResult(list) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
check("1. three students passed", () => passedNames(students), ["Asha", "Meera", "Kabir"]);
check("2. averages", () => [averageMarks(students), averageMarks([])], [66.5, 0]);
check("3. found and not found", () => [marksOf(students, "Ravi"), marksOf(students, "Zoya")], [35, null]);
check("4. leaderboard", () => leaderboard(students), ["1. Meera (91)", "2. Asha (82)", "3. Kabir (58)", "4. Ravi (35)"]);
check("5. grouped by city", () => groupByCity(students), { Pune: ["Asha", "Meera"], Delhi: ["Ravi", "Kabir"] });
check("6. passed is added", () => withResult(students).slice(0, 2), [{ name: "Asha", marks: 82, passed: true }, { name: "Ravi", marks: 35, passed: false }]);
