// ══════════════════════════════════════════════════════════════
//  LESSON 22 · TYPESCRIPT
//  Run:    bun intermediate/22-typescript/lesson.ts
//  Check:  bunx tsc
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   TypeScript is JavaScript with labels that say which kind of
//                value goes where. Mistakes show up before the program runs.
//
//  PICTURE
//
//      lesson.ts ──┬──▶ tsc    reads the types, reports mistakes
//                  │
//                  └──▶ Bun    removes the types, runs the JavaScript
//
//      Bun does NOT check types. That is the job of tsc and your editor.
//
//  WHY NOW   Hono, Zod, Prisma and most other modern backend libraries are
//            written in TypeScript. You do not have to write it to use them,
//            but you have to be able to read it.

// ── 1. Labels on values ───────────────────────────────────────

console.log("1. Basic types");

// name: type. Usually TypeScript finds the type by itself, so leave it out.
const city: string = "Pune";
const lessons = 41; // understood as a number without any help
const tags: string[] = ["js", "ts"]; // a list of strings
console.log(city, lessons, tags);

// lessons.toUpperCase();
// ↑ Your editor underlines this at once: a number has no toUpperCase.

// Parameters need a label. The label after ( ) is for the returned value.
function area(width: number, height: number): number {
  return width * height;
}
console.log(area(4, 5));
// area("4", 5)  ← refused, before a user ever sees the bug

// ── 2. Describing objects ─────────────────────────────────────

console.log("\n2. Object types");

type User = {
  id: number;
  name: string;
  email?: string; // ? means it may be missing
  role: "admin" | "member"; // only these two texts are allowed
};

const asha: User = { id: 1, name: "Asha", role: "admin" };
console.log(asha.role);

// TypeScript knows that email may be missing, and makes you deal with it.
console.log(asha.email?.toLowerCase() ?? "no email");
// Why: "undefined is not an object" (lesson 07) can hardly happen any more.

// ── 3. Unions: one of several shapes ──────────────────────────

console.log("\n3. Unions");

type Result = { ok: true; user: User } | { ok: false; error: string };

function findUser(id: number): Result {
  return id === 1 ? { ok: true, user: asha } : { ok: false, error: "Not found" };
}

const result = findUser(2);
if (result.ok) {
  console.log(result.user.name); // in here TypeScript knows that user exists
} else {
  console.log(result.error); // and in here, that error exists
}

// ── 4. Building types from types ──────────────────────────────

console.log("\n4. Utility types");

type NewUser = Omit<User, "id">; // User without id: what a client sends
type UserPatch = Partial<NewUser>; // everything optional: for PATCH requests
type PublicUser = Pick<User, "id" | "name">; // only these two keys

const draft: NewUser = { name: "Ravi", role: "member" };
const patch: UserPatch = { name: "Ravi K" };
const shown: PublicUser = { id: 2, name: patch.name ?? draft.name };
console.log(shown);
// Why: change User once, and all three follow.

// ── 5. Generics: a type as a parameter ────────────────────────

console.log("\n5. Generics");

// T stands for "whatever type you give me". A list of T goes in, one T comes out.
function first<T>(list: T[]): T | undefined {
  return list[0];
}
console.log(first(["a", "b"])?.toUpperCase()); // T is string here
console.log(first([1, 2])?.toFixed(1)); // T is number here

// You will read these all the time:
//    Promise<User>          a promise that gives a User
//    Map<string, User>      keys are strings, values are Users
//    Array<T>  or  T[]      the same thing

async function loadUser(): Promise<User> {
  return asha;
}
console.log((await loadUser()).name);

// ── 6. Data from outside ──────────────────────────────────────

console.log("\n6. unknown");

// Types are gone when the program runs. Nobody checks a request body for you.
const body: unknown = JSON.parse('{"name": 42}');

// unknown forces you to look before you touch. "any" would switch checking off.
if (typeof body === "object" && body !== null && "name" in body && typeof body.name === "string") {
  console.log(body.name.toUpperCase());
} else {
  console.log("not a valid body");
}
// Lesson 25 replaces this long if with Zod, which checks and labels in one step.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    const x: any = ...       turns the protection off. Use unknown.
//    body as User             a promise from you, not a check
//    "it runs in Bun"         says nothing about types. Run bunx tsc.
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    name: string    list: User[]    key?: string    "a" | "b"    <T>
//
//  You have finished INTERMEDIATE.
//  NEXT  Open exercise.ts in this folder.

export {}; // marks this file as a module, so its names stay separate from other files
