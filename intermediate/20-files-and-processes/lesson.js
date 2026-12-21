// ══════════════════════════════════════════════════════════════
//  LESSON 20 · FILES AND PROCESSES
//  Run: bun intermediate/20-files-and-processes/lesson.js Asha
//                                                          └ an argument for the program
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A backend program reads files, settings and arguments,
//                which a browser page is not allowed to do.
//
//  PICTURE
//
//      arguments      bun lesson.js Asha  ─┐
//      environment    PORT=3000           ─┼──▶  your program  ──▶ exit code
//      files          notes.json          ─┘         │              0 = fine
//                                                    ▼              1 = failed
//                                               more files

import { appendFile, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises"; // file tools that return promises
import path from "node:path"; // builds file paths that work on every system

// ── 1. Where am I? ────────────────────────────────────────────

console.log("1. Paths");

// import.meta.dirname is the folder of THIS file.
// Why: "./notes.json" would depend on the folder you start the program from.
const folder = path.join(import.meta.dirname, "playground");
const file = path.join(folder, "notes.json");
console.log(path.basename(file), path.extname(file)); // notes.json .json

// recursive: create missing parent folders, and do not complain if it exists
await mkdir(folder, { recursive: true });

// ── 2. Write and read ─────────────────────────────────────────

console.log("\n2. Write and read");

const notes = [{ id: 1, text: "learn files" }];

// Files contain text, so an object has to become JSON first (lesson 07).
// The 2 adds line breaks and spaces, so that people can read it.
await writeFile(file, JSON.stringify(notes, null, 2)); // replaces the whole file

const text = await readFile(file, "utf8"); // "utf8" = give me text, not raw bytes
console.log(JSON.parse(text)[0].text); // learn files

await appendFile(path.join(folder, "app.log"), `${new Date().toISOString()} started\n`); // adds to the end
console.log(await readdir(folder)); // [ 'app.log', 'notes.json' ]

// ── 3. When a file is missing ─────────────────────────────────

console.log("\n3. Missing files");

try {
  await readFile(path.join(folder, "nope.txt"), "utf8");
} catch (error) {
  // error.code is made for programs, error.message for people.
  console.log(error.code); // ENOENT = "Error: NO ENTry", there is no such file
}

// ── 4. Saving without losing data ─────────────────────────────

console.log("\n4. Atomic save");

//    write directly     ▓▓▓▓▓░░░░ power cut ─▶ half a file, data gone
//    write then rename  new file complete ─▶ swap names ─▶ always one good file

async function saveJson(target, data) {
  const temporary = `${target}.tmp`;
  await writeFile(temporary, JSON.stringify(data, null, 2)); // slow part, on a second file
  await rename(temporary, target); // the swap happens in one step
}
await saveJson(file, [...notes, { id: 2, text: "learn processes" }]);
console.log(JSON.parse(await readFile(file, "utf8")).length); // 2

// ── 5. Arguments and settings ─────────────────────────────────

console.log("\n5. Arguments and environment");

// process.argv is [ bun, this file, ...what you typed after it ].
const [, , name = "stranger"] = process.argv;
console.log(`Hello ${name}`);

// Settings come from the environment. They are always strings.
// Why: the same code runs on your laptop and on the server, with different
// settings, and secrets never end up in Git.
const port = Number(process.env.PORT ?? 3000);
console.log(port);

// Bun reads a file called .env by itself:
//    DATABASE_URL=postgres://...
//    JWT_SECRET=...
// .env is listed in .gitignore. Keep it there.

// ── 6. The end of a program ───────────────────────────────────

console.log("\n6. Exit codes");

// 0 means success. Anything else tells other programs that something failed.
process.exitCode = 0;

// Runs when you press Ctrl + C. A server uses it to finish its work first.
process.on("SIGINT", () => {
  console.log("Stopping...");
  process.exit(0);
});

await rm(folder, { recursive: true }); // tidy up. There is no undo, so check the path twice.
console.log("cleaned up");

// Bun has shorter versions of the same tools:
//    await Bun.write("a.txt", "hi")        await Bun.file("a.txt").text()
// This course uses node:fs, because it works in Bun, Node and Deno.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    readFile(file)              without "utf8" you get a Buffer of bytes
//    a file name from a user     "../../.env" walks out of your folder
//    readFileSync in a server    blocks every user (lesson 16)
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    readFile  writeFile  appendFile  rename  rm
//    process.argv    process.env    process.exitCode
//
//  NEXT  Open exercise.js in this folder.
