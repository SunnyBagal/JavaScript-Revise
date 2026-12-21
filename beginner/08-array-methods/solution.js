// ══════════════════════════════════════════════════════════════
//  SOLUTION 08 · ARRAY METHODS
//  Run: bun beginner/08-array-methods/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     map, filter, find, reduce, toSorted, chaining
//  USES AGAIN   template literals (02), ternary (03), callbacks (05), ?. and objects (07)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

const students = [
  { name: "Asha", marks: 82, city: "Pune" },
  { name: "Ravi", marks: 35, city: "Delhi" },
  { name: "Meera", marks: 91, city: "Pune" },
  { name: "Kabir", marks: 58, city: "Delhi" },
];

// 1. Return the names of everyone who has 40 marks or more. (filter, then map)
function passedNames(list) {
  return list
    .filter((student) => student.marks >= 40) // decide who stays
    .map((student) => student.name); // then keep only the name
}

// 2. Return the average marks. Use reduce. An empty list gives 0.
function averageMarks(list) {
  if (list.length === 0) return 0; // dividing by 0 would give NaN
  return list.reduce((sum, student) => sum + student.marks, 0) / list.length;
}

// 3. Return the marks of the student with this name, or null when nobody matches.
function marksOf(list, name) {
  return list.find((student) => student.name === name)?.marks ?? null;
}

// 4. Return a leaderboard, highest marks first: ["1. Meera (91)", "2. Asha (82)", ...]
//    Hint: map gives you the index as the second parameter.
function leaderboard(list) {
  return list
    .toSorted((a, b) => b.marks - a.marks) // b - a means largest first
    .map((student, index) => `${index + 1}. ${student.name} (${student.marks})`);
}

// 5. Group names by city: { Pune: ["Asha", "Meera"], Delhi: ["Ravi", "Kabir"] }
function groupByCity(list) {
  return list.reduce((groups, student) => {
    groups[student.city] = groups[student.city] ?? []; // first visitor from this city
    groups[student.city].push(student.name);
    return groups; // without this, the next step receives undefined
  }, {});
}

// 6. Return a new list where every student also has `passed: true` or `passed: false`.
//    Build a new object with name, marks and passed. Do not touch the originals.
function withResult(list) {
  return list.map((student) => ({
    // the ( ) around { } tell JavaScript this is an object, not a function body
    name: student.name,
    marks: student.marks,
    passed: student.marks >= 40,
  }));
}

// ── Checks: do not change anything below ──────────────────────
check("1. three students passed", () => passedNames(students), ["Asha", "Meera", "Kabir"]);
check("2. averages", () => [averageMarks(students), averageMarks([])], [66.5, 0]);
check("3. found and not found", () => [marksOf(students, "Ravi"), marksOf(students, "Zoya")], [35, null]);
check("4. leaderboard", () => leaderboard(students), ["1. Meera (91)", "2. Asha (82)", "3. Kabir (58)", "4. Ravi (35)"]);
check("5. grouped by city", () => groupByCity(students), { Pune: ["Asha", "Meera"], Delhi: ["Ravi", "Kabir"] });
check("6. passed is added", () => withResult(students).slice(0, 2), [{ name: "Asha", marks: 82, passed: true }, { name: "Ravi", marks: 35, passed: false }]);
