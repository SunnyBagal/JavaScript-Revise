// ══════════════════════════════════════════════════════════════
//  EXERCISE 20 · FILES AND PROCESSES
//  Run: bun intermediate/20-files-and-processes/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     readFile, writeFile, paths, environment
//  USES AGAIN   JSON (07), errors (10), classes (12), async and the lock (18)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

import { mkdtemp, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// 1. Read a JSON file. When it does not exist, return `fallback`.
//    Every other problem (broken JSON, no permission) must still be thrown.
async function readJson(file, fallback) {
  // your code here
}

// 2. Read settings from an env object: { port, debug }
//    PORT      a number from 1 to 65535, default 3000. Otherwise throw Error("Bad PORT")
//    DEBUG     true only when the text is exactly "true"
function readSettings(env) {
  // your code here
}

// 3. Users may download files from `folder`, and only from there.
//    Return the full path, or throw Error("Forbidden") for names like "../secret.txt".
//    Hint: path.resolve(folder, name), then check how the result starts.
function safePath(folder, name) {
  // your code here
}

// 4. A tiny database that survives a restart.
//      all()        every note
//      add(text)    store { id, text } and return it. Ids start at 1.
//    Many add() calls may arrive at the same time, and none may get lost.
//    Hint: chain them on a promise, like the lock in lesson 18.
class NoteFile {
  #file;
  #queue = Promise.resolve(); // the waiting line

  constructor(file) {
    this.#file = file;
  }

  all() {
    // your code here
  }

  add(text) {
    // your code here
  }
}

// ── Checks: do not change anything below ──────────────────────
const folder = await mkdtemp(path.join(tmpdir(), "lesson-20-")); // a fresh, empty test folder
await writeFile(path.join(folder, "good.json"), '{"a":1}');
await writeFile(path.join(folder, "bad.json"), "{oops");
const errorOf = async (action) => { try { return await action(); } catch (error) { return error.message; } };

check("1. readJson", async () => [await readJson(path.join(folder, "good.json"), 0), await readJson(path.join(folder, "none.json"), []), await readJson(path.join(folder, "bad.json"), 0).catch((error) => error.name)], [{ a: 1 }, [], "SyntaxError"]);
check("2. settings", async () => [readSettings({}), readSettings({ PORT: "8080", DEBUG: "true" }), readSettings({ DEBUG: "false" }).debug, await errorOf(() => readSettings({ PORT: "abc" }))], [{ port: 3000, debug: false }, { port: 8080, debug: true }, false, "Bad PORT"]);
check("3. nobody leaves the folder", async () => [safePath("/srv/files", "a/b.txt"), await errorOf(() => safePath("/srv/files", "../secret.txt")), await errorOf(() => safePath("/srv/files", "../files-private/x"))], ["/srv/files/a/b.txt", "Forbidden", "Forbidden"]);
check("4. ten notes at once, none lost", async () => { const file = path.join(folder, "notes.json"); const store = new NoteFile(file); await Promise.all(Array.from({ length: 10 }, (_, n) => store.add(`note ${n}`))); const again = await new NoteFile(file).all(); return [again.length, again.at(-1), (await readdir(folder)).includes("notes.json.tmp")]; }, [10, { id: 10, text: "note 9" }, false]);
