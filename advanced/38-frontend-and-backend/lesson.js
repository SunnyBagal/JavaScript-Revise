// ══════════════════════════════════════════════════════════════
//  LESSON 38 · CONNECTING FRONTEND AND BACKEND
//  Run:  bun advanced/38-frontend-and-backend/lesson.js
//  Open: http://localhost:3000     (two windows side by side show the live part)
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   The page in the browser and your API are two programs that talk HTTP.
//
//  PICTURE
//
//      BROWSER                                           SERVER (this file)
//      ┌──────────────────────┐                          ┌─────────────────────┐
//      │ index.html           │ ◀── 1. GET /  ────────── │ sends the page      │
//      │ app.js               │ ◀── 2. GET /app.js ───── │ sends the script    │
//      │                      │                          │                     │
//      │ fetch("/api/todos")  │ ─── 3. GET ────────────▶ │ sends JSON          │
//      │ form is submitted    │ ─── 4. POST + JSON ────▶ │ checks, stores      │
//      │ EventSource          │ ◀══ 5. live events ═════ │ tells every window  │
//      └──────────────────────┘                          └─────────────────────┘
//
//      READ IN THIS ORDER   this file → public/index.html → public/app.js

import { EventEmitter } from "node:events";
import path from "node:path";
import { Hono } from "hono";
import { cors } from "hono/cors"; // answers the browser's question "may I?"
import { streamSSE } from "hono/streaming";
import * as z from "zod";

const app = new Hono();
const todos = new Map([[1, { id: 1, title: "Open this page twice", done: false }]]);
let nextId = 2;

const changes = new EventEmitter(); // inside this server: "something has changed"
changes.setMaxListeners(0); // every open window is one listener, so no upper limit

// ── 1. CORS: when page and API live at different addresses ────

//    ORIGIN = protocol + host + port
//
//    page  http://localhost:5173  (for example Vite, with React)
//    API   http://localhost:3000                      ← another port, another origin!
//
//    browser ── OPTIONS "may 5173 send you a POST?" ──▶ API       (the "preflight")
//            ◀── access-control-allow-origin: http://localhost:5173 ──
//            ── the real POST ──▶
//
// The browser enforces this. curl and other servers do not care, so CORS protects your
// USERS from strange web pages. It does not protect your API from anybody.
app.use(
  "/api/*",
  cors({
    origin: ["http://localhost:5173"], // name the pages you trust. Never "*" together with cookies.
    credentials: true, // allow cookies to be sent along
  }),
);
// When page and API come from the same address, as they do here, you need none of this.
// That is the simplest setup, and the safest.

// ── 2. The API ────────────────────────────────────────────────

const NewTodo = z.object({ title: z.string().trim().min(1, "Please write something").max(80, "That is too long") });

app.get("/api/todos", (c) => c.json([...todos.values()]));

app.post("/api/todos", async (c) => {
  const input = NewTodo.safeParse(await c.req.json().catch(() => undefined));
  // The page checks as well, but only for comfort. The check that counts is this one.
  if (!input.success) return c.json({ error: input.error.issues[0].message }, 400);

  const todo = { id: nextId++, title: input.data.title, done: false };
  todos.set(todo.id, todo);
  changes.emit("change"); // tell all open windows
  return c.json(todo, 201);
});

app.patch("/api/todos/:id", async (c) => {
  const todo = todos.get(Number(c.req.param("id")));
  const input = z.object({ done: z.boolean() }).safeParse(await c.req.json().catch(() => undefined));
  if (!todo) return c.json({ error: "Not found" }, 404);
  if (!input.success) return c.json({ error: "Invalid input" }, 400);
  todo.done = input.data.done;
  changes.emit("change");
  return c.json(todo);
});

// ── 3. Live updates ───────────────────────────────────────────

app.get("/api/events", (c) =>
  streamSSE(c, async (stream) => {
    const tell = () => stream.writeSSE({ event: "change", data: "" }).catch(() => {}); // the window may be gone
    changes.on("change", tell);
    stream.onAbort(() => changes.off("change", tell)); // window closed: remove the listener
    while (!stream.aborted) {
      await stream.writeSSE({ event: "ping", data: "" }); // keeps the line from being cut
      await stream.sleep(5_000);
    }
  }),
);

// ── 4. The page itself ────────────────────────────────────────

// A fixed list of files. Why: building a path from the address would let somebody ask
// for "/../../.env" (lesson 20).
const files = { "/": "index.html", "/app.js": "app.js" };

for (const [address, file] of Object.entries(files)) {
  // Bun.file reads the file and sets the right content-type.
  app.get(address, () => new Response(Bun.file(path.join(import.meta.dirname, "public", file))));
}

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  fetch: app.fetch,
  idleTimeout: 30, // seconds. Must be longer than the pause between two pings.
});
console.log(`Open ${server.url} in two windows. Ctrl + C stops the server.`);

// ── AND REACT? ────────────────────────────────────────────────
//
//    React, Vue and Svelte replace the drawing part of public/app.js. Everything that
//    concerns the backend stays exactly the same: fetch, status codes, cookies.
//
//    TanStack Query   loading, errors, caching and refetching for you
//    Hono RPC         hc<AppType>(url): your editor knows every route of your API
//    tRPC             the same idea, for projects written only in TypeScript
//    Next.js          page and API together in one framework
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    "blocked by CORS policy"      the API has to allow the page, not the other way round
//    secrets in frontend code      everybody can read them. Keep them on the server.
//    innerHTML with user text      runs foreign scripts (XSS). Use textContent.
//    cookies are missing           other origin? fetch(url, { credentials: "include" })
//
//  NEXT  Open exercise.js in this folder.
