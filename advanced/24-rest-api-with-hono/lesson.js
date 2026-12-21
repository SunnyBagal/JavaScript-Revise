// ══════════════════════════════════════════════════════════════
//  LESSON 24 · A REST API WITH HONO
//  Run: bun advanced/24-rest-api-with-hono/lesson.js      stop it with Ctrl + C
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   REST means: addresses are things, methods are actions on them.
//
//  PICTURE
//
//      METHOD    PATH          ACTION                SUCCESS   OFTEN ALSO
//      GET       /books        list them             200
//      GET       /books/7      read one              200       404
//      POST      /books        create one            201       400
//      PATCH     /books/7      change some fields    200       400, 404
//      DELETE    /books/7      remove it             204       404
//
//      Nouns in the path, never verbs:   /books ✅    /getBooks ❌
//
//  WHY HONO   Small, fast, and built on the web standards Request and Response.
//             The same code runs on Bun, Node, Deno and Cloudflare, and Cloudflare
//             uses it inside its own products.
//             Express is older and still the most used of all, so you will meet it
//             at work. See express-version.js in this folder for the same API.

import { Hono } from "hono"; // the web framework: routing, context, middleware

// ── 1. The app and its first route ────────────────────────────

const app = new Hono();

// c is the "context". It holds the request (c.req) and builds the response.
app.get("/", (c) => c.json({ hello: "world" })); // sets status 200 and content-type for you

// ── 2. The five routes of a resource ──────────────────────────

const books = new Map(); // a real database follows in lesson 26
let nextId = 1;

// A router for one resource. Why: each resource can live in its own file.
const bookRoutes = new Hono();

// List, with filter and pagination.
bookRoutes.get("/", (c) => {
  // Query values are text or undefined, so convert them and set limits.
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const limit = Math.min(100, Number(c.req.query("limit")) || 20); // never "give me everything"
  const author = c.req.query("author"); // from ?author=Asha

  const found = [...books.values()].filter((book) => !author || book.author === author);
  const start = (page - 1) * limit; // lesson 06

  // An object instead of a bare list. Why: you can add fields later without breaking clients.
  return c.json({ items: found.slice(start, start + limit), total: found.length, page });
});

// :id is a placeholder. c.req.param("id") reads the real value.
bookRoutes.get("/:id", (c) => {
  const book = books.get(Number(c.req.param("id")));
  if (!book) return c.json({ error: "Book not found" }, 404); // second argument = status
  return c.json(book);
});

bookRoutes.post("/", async (c) => {
  const { title, author } = await c.req.json(); // take only the fields you expect
  if (!title || !author) return c.json({ error: "title and author are required" }, 400);

  const book = { id: nextId++, title, author, read: false };
  books.set(book.id, book);

  c.header("location", `/books/${book.id}`); // where the new thing can be found
  return c.json(book, 201);
});

bookRoutes.patch("/:id", async (c) => {
  const book = books.get(Number(c.req.param("id")));
  if (!book) return c.json({ error: "Book not found" }, 404);

  const { title = book.title, author = book.author, read = book.read } = await c.req.json();
  const updated = { ...book, title, author, read }; // missing fields keep their old value
  books.set(book.id, updated);
  return c.json(updated);
});

bookRoutes.delete("/:id", (c) => {
  const existed = books.delete(Number(c.req.param("id"))); // Map tells us if it was there
  return existed ? c.body(null, 204) : c.json({ error: "Book not found" }, 404); // 204 has no body
});

app.route("/books", bookRoutes); // hang the router under /books

// Answers for everything that has no route.
app.notFound((c) => c.json({ error: "No such route" }, 404));

// ── 3. Trying it without a server ─────────────────────────────

// app.request() sends a request straight into the app. No port, no network.
// Why: this is how you will test your API in lesson 40.
const show = async (method, path, body) => {
  const response = await app.request(path, {
    method,
    headers: { "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  console.log(`${method.padEnd(7)}${path.padEnd(30)}${response.status}  ${await response.text()}`);
};

await show("POST", "/books", { title: "Eloquent JavaScript", author: "Haverbeke" });
await show("POST", "/books", { title: "The Pragmatic Programmer", author: "Hunt" });
await show("POST", "/books", { title: "No author" }); // 400
await show("PATCH", "/books/1", { read: true }); // only one field changes
await show("GET", "/books?author=Hunt&limit=5");
await show("DELETE", "/books/2"); // 204
await show("GET", "/books/2"); // 404

// ── 4. Opening the door ───────────────────────────────────────

// app.fetch is a function: Request in, Response out. Bun.serve calls it.
const server = Bun.serve({ port: Number(process.env.PORT ?? 3000), fetch: app.fetch });

console.log(`\nStill running: ${server.url}books   Ctrl + C stops it.`);

// On Node, the package @hono/node-server does the job of Bun.serve.

// ── WHICH FRAMEWORK? ──────────────────────────────────────────
//
//    Hono       new projects, runs everywhere                    this course
//    Express    existing projects, most tutorials and jobs       worth reading
//    Fastify    big Node servers, many plugins
//    Elysia     made for Bun, very typed
//    NestJS     large teams that want strict structure
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    c.json(...) without return   the client gets no answer
//    /books/latest after /:id     "latest" is taken for an id. Put it first.
//    PUT for small changes        PUT replaces everything, PATCH changes a part
//
//  NEXT  Open exercise.js in this folder.
