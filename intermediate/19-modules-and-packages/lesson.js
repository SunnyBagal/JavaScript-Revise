// ══════════════════════════════════════════════════════════════
//  LESSON 19 · MODULES AND PACKAGES
//  Run: bun intermediate/19-modules-and-packages/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   export shares something from a file, import brings it in.
//
//  PICTURE
//
//      money.js                        lesson.js
//      ┌───────────────────┐           ┌─────────────────────────┐
//      │ SYMBOL   private  │           │ import { format }       │
//      │ export format ────┼──────────▶│   from "./money.js"     │
//      │ export TAX_RATE ──┼──────────▶│                         │
//      └───────────────────┘           └─────────────────────────┘

// Imports go at the top of the file, and they run before everything else.

// ── The three places you can import from ──────────────────────

// 1. Your own file. The path starts with ./ or ../ and ends with .js
import { format, TAX_RATE } from "./money.js";

// 2. Built into the runtime. The name starts with node: and works in Bun too.
import { randomUUID } from "node:crypto";
import path from "node:path";

// 3. A package somebody published on npm. Just the name.
//    Zod checks data at runtime. It gets its own lesson, number 25.
import * as z from "zod"; // "* as z" = everything it exports, inside one object

console.log("\n1. Your own module");
console.log(format(100 * (1 + TAX_RATE))); // ₹118.00

console.log("\n2. Built-in modules");
console.log(randomUUID()); // a random id, practically impossible to guess
console.log(path.join("users", "asha", "photo.png")); // correct slashes on every system

console.log("\n3. A package from npm");
console.log(z.string().min(3).safeParse("hi").success); // false  "hi" is too short

// ── 4. package.json: the ID card of a project ─────────────────

//    {
//      "type": "module",          use import and export
//      "scripts": { ... },        shortcuts, started with: bun run name
//      "dependencies": {
//        "zod": "^4.6.7"
//      }          │ │ │
//                 │ │ └ patch   bug fixed
//                 │ └── minor   something new, nothing breaks
//                 └──── major   something you use may break
//    }
//    ^ accepts newer minor and patch versions, but never a new major one.

console.log("\n4. package.json");

// JSON files can be imported directly.
import project from "../../package.json" with { type: "json" };
console.log(Object.keys(project.dependencies)); // the libraries of this course

// ── 5. Working with packages ──────────────────────────────────
//
//    bun add zod            download it, and write it into package.json
//    bun add -d typescript  only needed while developing
//    bun install            download everything package.json lists
//    bun remove zod         take it out again
//    bun outdated           what has newer versions?
//    bun audit              does anything have a known security hole?
//
//    package.json    what you asked for               commit it
//    bun.lock        the exact versions installed     commit it
//    node_modules/   the downloaded code              never commit it
//
// Why be picky: a package runs with all the rights your program has.
// Look at its weekly downloads, last release and repository before adding it.

// ── 6. import() while running ─────────────────────────────────

console.log("\n6. Dynamic import");

// import() is a function that returns a promise.
// Why: load something big only when it is needed.
const money = await import("./money.js"); // not loaded twice, see the output above
console.log(money.format(5)); // ₹5.00

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    import x from "./file"      write the ending: "./file.js"
//    a.js imports b.js,          a circle. Move the shared part into c.js
//    and b.js imports a.js
//    require("x")                the old style, you will still see it around
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    export function f     import { f } from "./file.js"
//    export default f      import anyName from "./file.js"
//    everything            import * as name from "./file.js"
//
//  NEXT  Open exercise.js. You will edit exercise-shop.js next to it.
