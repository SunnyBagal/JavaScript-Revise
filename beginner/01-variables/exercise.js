// ══════════════════════════════════════════════════════════════
//  EXERCISE 01 · VARIABLES AND TYPES
//  Run: bun beginner/01-variables/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     const, let, typeof, strings, numbers, booleans
//  USES AGAIN   nothing yet, this is the first one
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Store your favourite language, "JavaScript", in a name that never changes.
const favouriteLanguage = undefined;

// 2. Store the number 2026. A number has no quotes.
const year = undefined;

// 3. Store the boolean that means "yes".
const isLearning = undefined;

// 4. lives starts at 3. On the next line, move it to 2.
//    Remember: you do not write "let" a second time.
let lives = 3;
// your code here

// 5. Add 50 to points. Use points itself on the right side of "=".
let points = 100;
// your code here

// 6. Use typeof to store the type of `year`.
const typeOfYear = undefined;

// ── Checks: do not change anything below ──────────────────────
check("1. favouriteLanguage is JavaScript", () => favouriteLanguage, "JavaScript");
check("2. year is the number 2026", () => year, 2026);
check("3. isLearning is true", () => isLearning, true);
check("4. lives moved to 2", () => lives, 2);
check("5. points grew to 150", () => points, 150);
check("6. typeOfYear is number", () => typeOfYear, "number");
