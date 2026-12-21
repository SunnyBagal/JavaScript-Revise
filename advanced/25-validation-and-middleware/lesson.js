// ══════════════════════════════════════════════════════════════
//  LESSON 25 · VALIDATION, MIDDLEWARE AND ERRORS
//  Run: bun advanced/25-validation-and-middleware/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Never trust input. Check it once, at the door, then relax inside.
//
//  PICTURE   Middleware wraps your route like the layers of an onion
//
//      request ──▶ ┌─ request id ──────────────────────────┐
//                  │  ┌─ timing ────────────────────────┐  │
//                  │  │  ┌─ validation ──────────────┐  │  │
//                  │  │  │        your route         │  │  │
//                  │  │  └───────────────────────────┘  │  │
//                  │  └─────────────────────────────────┘  │
//      response ◀─ └───────────────────────────────────────┘
//
//      Every layer can look at the request, stop it, or change the response
//      on the way out.

import { Hono } from "hono";
import { HTTPException } from "hono/http-exception"; // an error that carries a status
import * as z from "zod"; // describes data, checks it, and explains what is wrong

// ── 1. A schema describes good data ───────────────────────────

console.log("1. Zod schemas");

const NewUser = z.object({
  email: z.email(), // no home-made regex needed
  name: z.string().trim().min(2).max(50), // trim cleans up before the length is checked
  age: z.coerce.number().int().min(13).optional(), // coerce: "20" becomes 20
  plan: z.enum(["free", "pro"]).default("free"), // one of these two, "free" when missing
});

// parse returns clean data, or throws.
console.log(NewUser.parse({ email: "asha@mail.com", name: "  Asha ", age: "20", admin: true }));
// { email, name: 'Asha', age: 20, plan: 'free' }
// "admin" is gone: unknown keys are dropped. Why: otherwise anyone could sign up
// as an administrator. Never put such a field into a schema for user input.

// safeParse never throws. You get { success, data } or { success, error }.
const bad = NewUser.safeParse({ email: "nope", name: "A" });
console.log(bad.success); // false
console.log(z.flattenError(bad.error).fieldErrors); // messages per field, ready for a form

// In TypeScript the type comes for free: type NewUser = z.infer<typeof NewUser>

// ── 2. Middleware ─────────────────────────────────────────────

const app = new Hono();

// A middleware gets the context and next(). Everything before next() runs on the
// way in, everything after it on the way out.
app.use(async (c, next) => {
  const id = crypto.randomUUID().slice(0, 8);
  c.set("requestId", id); // later layers read it with c.get("requestId")
  await next(); // go one layer deeper, and wait until it has finished
  c.header("x-request-id", id); // Why: a user can tell you this id when something fails
});

app.use(async (c, next) => {
  const start = performance.now();
  await next();
  console.log(`   ${c.req.method} ${c.req.path} → ${c.res.status} in ${(performance.now() - start).toFixed(1)} ms`);
});

// ── 3. Your own configurable middleware ───────────────────────

// A function that returns a middleware: a closure (lesson 11).
// Read it as: "make me a guard for this schema".
const validate = (schema) => async (c, next) => {
  const body = await c.req.json().catch(() => undefined); // broken JSON is just invalid input
  const result = schema.safeParse(body);

  if (!result.success) {
    // No next() here, so the route never runs.
    return c.json({ error: "Invalid input", fields: z.flattenError(result.error).fieldErrors }, 400);
  }
  c.set("body", result.data); // only clean data goes further
  await next();
};
// The package @hono/zod-validator offers the same, with types included.

// ── 4. Routes stay short ──────────────────────────────────────

const users = new Map();

app.post("/users", validate(NewUser), (c) => {
  const user = c.get("body"); // checked, trimmed, complete
  if (users.has(user.email)) throw new HTTPException(409, { message: "Email is taken" }); // 409 = conflict
  users.set(user.email, user);
  return c.json(user, 201);
});

app.get("/crash", () => {
  throw new Error("connection to db-7.internal refused"); // a bug, or a dead database
});

// ── 5. One place for all errors ───────────────────────────────

// Every error thrown in any route or layer lands here.
app.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ error: error.message }, error.status); // planned

  // Not planned: full details for us, nothing useful for an attacker.
  console.error(`   [${c.get("requestId")}] ${error.message}`);
  return c.json({ error: "Something went wrong", requestId: c.get("requestId") }, 500);
});

// ── 6. Try it ─────────────────────────────────────────────────

console.log("\n2. Requests");
const show = async (method, path, body) => {
  const response = await app.request(path, { method, body: body && JSON.stringify(body) });
  console.log(`   ${await response.text()}\n`);
};

await show("POST", "/users", { email: "asha@mail.com", name: "Asha" }); // 201
await show("POST", "/users", { email: "asha@mail.com", name: "Asha" }); // 409
await show("POST", "/users", { email: "nope" }); // 400, with a reason for each field
console.error = console.log; // only so that the demo prints in the right order
await show("GET", "/crash"); // 500, without the internal message

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    next() without await      the code after it runs too early
//    checks only in the form   anyone can send requests without your page
//    error.message for a 500   shows attackers your table and host names
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    schema.safeParse(body)   check at the door
//    app.use(layer)           shared work around every route
//    throw HTTPException      expected problems
//    app.onError              everything ends up in one place
//
//  NEXT  Open exercise.js in this folder.
