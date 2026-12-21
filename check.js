// ══════════════════════════════════════════════════════════════
//  THE EXERCISE CHECKER
//  Every exercise.js uses this file to tell you what works so far.
//  You do not need to understand it yet. Come back after lesson 18
//  and you will be able to read every line.
// ══════════════════════════════════════════════════════════════

// isDeepStrictEqual compares the contents of arrays and objects.
// Why: [1] === [1] is false in JavaScript, because === compares identity.
// inspect turns any value into readable text for the report.
import { inspect, isDeepStrictEqual } from "node:util";

const checks = []; // every check() call is stored here, then run in order
const TIMEOUT_MS = 5000; // an answer that never arrives counts as failed

// check(label, getActual, expected)
//   label      what is being tested
//   getActual  a function that returns your answer (it may be async)
//   expected   the correct answer
export function check(label, getActual, expected) {
  checks.push({ label, getActual, expected });

  // The first call schedules the run. setImmediate waits until the
  // exercise file has finished loading, so all checks are collected.
  if (checks.length === 1) setImmediate(runAll);
}

// Rejects after a delay. Racing against it stops a stuck promise
// from hanging the terminal forever.
function timeout(ms) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`No answer after ${ms} ms`)), ms);
  });
}

async function runAll() {
  let passed = 0;
  console.log("");

  for (const { label, getActual, expected } of checks) {
    let actual;
    let error;

    try {
      // Calling inside an async function turns a thrown error into a
      // rejection, so sync and async answers are handled the same way.
      actual = await Promise.race([(async () => getActual())(), timeout(TIMEOUT_MS)]);
    } catch (caught) {
      error = caught;
    }

    if (!error && isDeepStrictEqual(actual, expected)) {
      passed += 1;
      console.log(`  ✅ ${label}`);
    } else {
      console.log(`  ⬜ ${label}`);
      console.log(`       expected  ${inspect(expected, { breakLength: 90 })}`);
      console.log(`       got       ${error ? `error: ${error.message}` : inspect(actual, { breakLength: 90 })}`);
    }
  }

  const bar = "█".repeat(passed) + "░".repeat(checks.length - passed);
  console.log(`\n  ${bar}  ${passed}/${checks.length}`);
  console.log(passed === checks.length ? "  Done. Tick it off in progress.html\n" : "  Edit, save, run again.\n");

  // Exit on purpose: an unfinished exercise may leave a timer or a
  // server open, and either one would keep the program alive.
  process.exit(passed === checks.length ? 0 : 1);
}
