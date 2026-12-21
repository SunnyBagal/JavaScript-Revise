// ══════════════════════════════════════════════════════════════
//  SOLUTION 20 · FILES AND PROCESSES
//  Run: bun intermediate/20-files-and-processes/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     readFile, writeFile, paths, environment
//  USES AGAIN   JSON (07), errors (10), classes (12), async and the lock (18)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { mkdtemp, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// 1. Read a JSON file. When it does not exist, return `fallback`.
//    Every other problem (broken JSON, no permission) must still be thrown.
async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback; // expected: nothing saved yet
    throw error; // unexpected: do not hide it
  }
}

// 2. Read settings from an env object: { port, debug }
//    PORT      a number from 1 to 65535, default 3000. Otherwise throw Error("Bad PORT")
//    DEBUG     true only when the text is exactly "true"
function readSettings(env) {
  const port = Number(env.PORT ?? 3000); // env values are always text
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Bad PORT");
  return { port, debug: env.DEBUG === "true" }; // the text "false" is truthy, so compare
}

// 3. Users may download files from `folder`, and only from there.
//    Return the full path, or throw Error("Forbidden") for names like "../secret.txt".
//    Hint: path.resolve(folder, name), then check how the result starts.
function safePath(folder, name) {
  const root = path.resolve(folder);
  const full = path.resolve(root, name); // works out every ../
  if (!full.startsWith(root + path.sep)) throw new Error("Forbidden"); // walked out
  return full;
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
    return readJson(this.#file, []); // no file yet means no notes yet
  }

  add(text) {
    const result = this.#queue.then(async () => {
      const notes = await this.all(); // read, change, write: nobody may come between
      const note = { id: (notes.at(-1)?.id ?? 0) + 1, text };
      await writeFile(`${this.#file}.tmp`, JSON.stringify([...notes, note]));
      await rename(`${this.#file}.tmp`, this.#file); // atomic swap
      return note;
    });
    this.#queue = result.catch(() => {}); // one failure must not block the line
    return result;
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
