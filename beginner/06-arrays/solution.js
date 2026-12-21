// ══════════════════════════════════════════════════════════════
//  SOLUTION 06 · ARRAYS
//  Run: bun beginner/06-arrays/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     index, push, shift, slice, includes, join
//  USES AGAIN   strings (02), if (03), loops (04), functions and callbacks (05)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return the first and the last item as a new list: [first, last]
function ends(list) {
  return [list[0], list.at(-1)]; // .at(-1) works for a list of any length
}

// 2. Return the largest number in the list. Do not use Math.max.
function largest(numbers) {
  let best = numbers[0]; // start with a real item, so negative numbers work too
  for (const number of numbers) {
    if (number > best) best = number; // found something bigger, remember it
  }
  return best;
}

// 3. Return a new list without duplicates, in the same order.
function unique(list) {
  const seen = []; // the result, created before the loop
  for (const item of list) {
    if (!seen.includes(item)) seen.push(item); // only add what is new
  }
  return seen;
}

// 4. Return one page of a list. Pages start at 1.
//    page(["a","b","c","d","e"], 2, 2) → ["c", "d"]
//    Hint: page 1 starts at index 0, page 2 starts at index `size`.
function page(list, pageNumber, size) {
  const start = (pageNumber - 1) * size; // page 1 → 0, page 2 → size, ...
  return list.slice(start, start + size); // slice copies, the list is untouched
}

// 5. "learn node fast" → "Learn Node Fast"
//    Hint: split into words, fix each word, join again.
function titleCase(sentence) {
  const words = [];
  for (const word of sentence.split(" ")) {
    words.push(word[0].toUpperCase() + word.slice(1)); // same trick as lesson 02
  }
  return words.join(" ");
}

// 6. Return only the items for which `test` returns true.
//    keep([1, 2, 3, 4], (n) => n > 2) → [3, 4]
function keep(list, test) {
  const kept = [];
  for (const item of list) {
    if (test(item)) kept.push(item); // the callback decides, we only collect
  }
  return kept;
}

// ── Checks: do not change anything below ──────────────────────
check("1. ends of a list", () => ends([4, 8, 15, 16]), [4, 16]);
check("2. largest, also with negatives", () => [largest([3, 9, 2]), largest([-5, -2, -9])], [9, -2]);
check("3. duplicates are gone", () => unique(["js", "api", "js", "ws", "api"]), ["js", "api", "ws"]);
check("4. page 2 and a short last page", () => [page(["a", "b", "c", "d", "e"], 2, 2), page(["a", "b", "c", "d", "e"], 3, 2)], [["c", "d"], ["e"]]);
check("5. title case", () => titleCase("learn node fast"), "Learn Node Fast");
check("6. keep uses the callback", () => keep([1, 2, 3, 4], (n) => n > 2), [3, 4]);
