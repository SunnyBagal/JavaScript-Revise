// ══════════════════════════════════════════════════════════════
//  SOLUTION 33 · BETTER AUTH
//  Run: bun advanced/33-better-auth/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     betterAuth, sessions from a library, ownership checks
//  USES AGAIN   SQL (26), Zod and guards (25), Argon2id (32)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { Database } from "bun:sqlite";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import * as z from "zod";

const origin = "http://localhost:3000";
const db = new Database(":memory:");
db.run("PRAGMA foreign_keys = ON"); // SQLite only checks foreign keys when you ask for it

// 1. Configure Better Auth: this database, baseURL `origin`, a secret (two random UUIDs
//    are fine here), email and password switched on with at least 10 characters, and
//    Argon2id for hashing.
const auth = betterAuth({
  database: db,
  baseURL: origin,
  logger: { level: "error" }, // only real problems
  secret: crypto.randomUUID() + crypto.randomUUID(), // in a real app: from .env
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    password: {
      hash: (password) => Bun.password.hash(password, { algorithm: "argon2id", memoryCost: 19_456, timeCost: 2 }),
      verify: ({ hash, password }) => Bun.password.verify(password, hash),
    },
  },
});
if (auth) await (await getMigrations(auth.options)).runMigrations();
db.run("CREATE TABLE notes (id INTEGER PRIMARY KEY, user_id TEXT NOT NULL, text TEXT NOT NULL)");

const app = new Hono();
app.onError((error, c) => c.json({ error: error.status ? error.message : "Something went wrong" }, error.status ?? 500));

// 2. Let Better Auth answer GET and POST under /api/auth/*
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// 3. A guard: without a session 401 "Please log in", otherwise c.set("userId", id).
async function requireUser(c, next) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) throw new HTTPException(401, { message: "Please log in" });
  c.set("userId", session.user.id);
  await next();
}

// 4. Private notes. Every route needs the guard.
//      POST /notes { text }     201 { id, text }, 400 when the text is empty
//      GET /notes               only MY notes: [{ id, text }]
//      DELETE /notes/:id        204. For a note of somebody else: 404 "Not found".
//    Why 404 and not 403: a 403 would confirm that this note exists.
//    Forgetting the owner check is among the most common security holes in APIs.
app.use("/notes/*", requireUser); // covers /notes and everything below it

app.post("/notes", async (c) => {
  const input = z.object({ text: z.string().trim().min(1) }).safeParse(await c.req.json().catch(() => undefined));
  if (!input.success) return c.json({ error: "Invalid input" }, 400);
  const note = db.query("INSERT INTO notes (user_id, text) VALUES (?, ?) RETURNING id, text").get(c.get("userId"), input.data.text);
  return c.json(note, 201);
});

app.get("/notes", (c) => c.json(db.query("SELECT id, text FROM notes WHERE user_id = ?").all(c.get("userId"))));

app.delete("/notes/:id", (c) => {
  // The owner is part of the WHERE, so a foreign note is simply not found.
  const { changes } = db.query("DELETE FROM notes WHERE id = ? AND user_id = ?").run(Number(c.req.param("id")), c.get("userId"));
  return changes === 1 ? c.body(null, 204) : c.json({ error: "Not found" }, 404);
});

// ── Checks: do not change anything below ──────────────────────
class Browser { // remembers cookies, like a real one
  cookie = "";
  async call(method, path, body) {
    const response = await app.request(origin + path, { method, headers: { "content-type": "application/json", origin, cookie: this.cookie }, body: body && JSON.stringify(body) });
    const fresh = response.headers.getSetCookie().map((line) => line.split(";")[0]);
    if (fresh.length) this.cookie = fresh.join("; ");
    const text = await response.text();
    return [response.status, text ? JSON.parse(text) : null];
  }
  signUp(name, password = "a long password") { return this.call("POST", "/api/auth/sign-up/email", { name, email: `${name}@x.yz`, password }); }
}
const asha = new Browser();
const ravi = new Browser();

check("1 + 2. sign up, with a minimum length and Argon2id", async () => [(await asha.signUp("asha", "short"))[0], (await asha.signUp("asha"))[0], (await ravi.signUp("ravi"))[0], db.query("SELECT password FROM account").get().password.startsWith("$argon2id$")], [400, 200, 200, true]);
check("3. strangers stay outside", () => new Browser().call("GET", "/notes"), [401, { error: "Please log in" }]);
check("4a. create and list my notes", async () => [await asha.call("POST", "/notes", { text: " my diary " }), await asha.call("GET", "/notes"), await ravi.call("GET", "/notes"), (await asha.call("POST", "/notes", { text: " " }))[0]], [[201, { id: 1, text: "my diary" }], [200, [{ id: 1, text: "my diary" }]], [200, []], 400]);
check("4b. nobody deletes foreign notes", async () => [await ravi.call("DELETE", "/notes/1"), (await asha.call("DELETE", "/notes/1"))[0]], [[404, { error: "Not found" }], 204]);
