// ══════════════════════════════════════════════════════════════
//  EXERCISE 06 · ARRAYS
//  Run: bun beginner/06-arrays/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     index, push, shift, slice, includes, join
//  USES AGAIN   strings (02), if (03), loops (04), functions and callbacks (05)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return the first and the last item as a new list: [first, last]
function ends(list) {
  // your code here
}

// 2. Return the largest number in the list. Do not use Math.max.
function largest(numbers) {
  // your code here
}

// 3. Return a new list without duplicates, in the same order.
function unique(list) {
  // your code here
}

// 4. Return one page of a list. Pages start at 1.
//    page(["a","b","c","d","e"], 2, 2) → ["c", "d"]
//    Hint: page 1 starts at index 0, page 2 starts at index `size`.
function page(list, pageNumber, size) {
  // your code here
}

// 5. "learn node fast" → "Learn Node Fast"
//    Hint: split into words, fix each word, join again.
function titleCase(sentence) {
  // your code here
}

// 6. Return only the items for which `test` returns true.
//    keep([1, 2, 3, 4], (n) => n > 2) → [3, 4]
function keep(list, test) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
check("1. ends of a list", () => ends([4, 8, 15, 16]), [4, 16]);
check("2. largest, also with negatives", () => [largest([3, 9, 2]), largest([-5, -2, -9])], [9, -2]);
check("3. duplicates are gone", () => unique(["js", "api", "js", "ws", "api"]), ["js", "api", "ws"]);
check("4. page 2 and a short last page", () => [page(["a", "b", "c", "d", "e"], 2, 2), page(["a", "b", "c", "d", "e"], 3, 2)], [["c", "d"], ["e"]]);
check("5. title case", () => titleCase("learn node fast"), "Learn Node Fast");
check("6. keep uses the callback", () => keep([1, 2, 3, 4], (n) => n > 2), [3, 4]);
