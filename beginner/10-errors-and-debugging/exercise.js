// ══════════════════════════════════════════════════════════════
//  EXERCISE 10 · ERRORS AND DEBUGGING
//  Run: bun beginner/10-errors-and-debugging/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     throw, try / catch, error.status
//  USES AGAIN   everything from 01 to 09, in one small project
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// PROJECT: an expense tracker.
//
//    text ──▶ parseExpense ──▶ addExpense ──▶ list ──▶ report
//              throws when       copies the             totals per
//              text is bad       list                   category
//
// 1. Turn text like "food, 250" into { category: "food", amount: 250 }.
//    Clean up spaces and capitals: " Food , 250 " gives the same object.
//    Throw new Error("Invalid amount") when the amount is not a number above 0.
function parseExpense(text) {
  // your code here
}

// 2. Return a new list with the expense added, plus an id: 1 for the first one.
//    The original list must not change.
function addExpense(list, expense) {
  // your code here
}

// 3. Return the expense with this id.
//    When it is missing, throw an Error "Expense 9 not found" with status = 404.
function getExpense(list, id) {
  // your code here
}

// 4. Return the total per category: { food: 300, travel: 90 }
function report(list) {
  // your code here
}

// 5. Read many lines. Return the good ones and count the bad ones.
//    importAll(["food, 250", "oops", "travel, 90"])
//      → { list: [ two expenses with ids ], failed: 1 }
//    One bad line must not stop the others: use try / catch inside the loop.
function importAll(lines) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
const messageOf = (action) => {
  try {
    return action();
  } catch (error) {
    return error.status ? `${error.status} ${error.message}` : error.message;
  }
};
const sample = [{ id: 1, category: "food", amount: 250 }, { id: 2, category: "travel", amount: 90 }, { id: 3, category: "food", amount: 50 }];

check("1a. text becomes an expense", () => parseExpense(" Food , 250 "), { category: "food", amount: 250 });
check("1b. bad amounts throw", () => ["food, abc", "food", "food, -5"].map((text) => messageOf(() => parseExpense(text))), ["Invalid amount", "Invalid amount", "Invalid amount"]);
check("2. added to a copy", () => [addExpense([], { category: "food", amount: 5 }), addExpense(sample, { category: "x", amount: 1 }).length, sample.length], [[{ id: 1, category: "food", amount: 5 }], 4, 3]);
check("3. found, or a 404", () => [messageOf(() => getExpense(sample, 2)), messageOf(() => getExpense(sample, 9))], [{ id: 2, category: "travel", amount: 90 }, "404 Expense 9 not found"]);
check("4. totals per category", () => report(sample), { food: 300, travel: 90 });
check("5. bad lines are counted, good ones kept", () => importAll(["food, 250", "oops", "travel, 90"]), { list: [{ id: 1, category: "food", amount: 250 }, { id: 2, category: "travel", amount: 90 }], failed: 1 });
