// ══════════════════════════════════════════════════════════════
//  SOLUTION 10 · ERRORS AND DEBUGGING
//  Run: bun beginner/10-errors-and-debugging/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     throw, try / catch, error.status
//  USES AGAIN   everything from 01 to 09, in one small project
//
//  One correct answer. Yours can look different and still pass.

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
  const [category, amountText] = text.split(","); // array destructuring (09)
  const amount = Number(amountText); // text → number (02). Spaces are ignored.

  // NaN > 0 is false, so this one check covers "abc", missing and negative.
  if (!(amount > 0)) throw new Error("Invalid amount");

  return { category: category.trim().toLowerCase(), amount };
}

// 2. Return a new list with the expense added, plus an id: 1 for the first one.
//    The original list must not change.
function addExpense(list, expense) {
  return [...list, { id: list.length + 1, ...expense }]; // copies only (09)
}

// 3. Return the expense with this id.
//    When it is missing, throw an Error "Expense 9 not found" with status = 404.
function getExpense(list, id) {
  const found = list.find((expense) => expense.id === id);
  if (found) return found; // the good case leaves here

  const error = new Error(`Expense ${id} not found`);
  error.status = 404; // extra information for whoever catches it
  throw error;
}

// 4. Return the total per category: { food: 300, travel: 90 }
function report(list) {
  return list.reduce((totals, { category, amount }) => {
    totals[category] = (totals[category] ?? 0) + amount; // counting pattern (07)
    return totals;
  }, {});
}

// 5. Read many lines. Return the good ones and count the bad ones.
//    importAll(["food, 250", "oops", "travel, 90"])
//      → { list: [ two expenses with ids ], failed: 1 }
//    One bad line must not stop the others: use try / catch inside the loop.
function importAll(lines) {
  let list = []; // let, because we replace it with a new copy every time
  let failed = 0;

  for (const line of lines) {
    try {
      list = addExpense(list, parseExpense(line)); // may throw
    } catch {
      failed++; // count it, then the loop moves on to the next line
    }
  }
  return { list, failed };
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
