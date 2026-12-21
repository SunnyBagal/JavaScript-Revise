// ══════════════════════════════════════════════════════════════
//  SOLUTION 28 · PRISMA
//  Run: bun advanced/28-prisma/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     models, relations, include, upsert, error codes
//  USES AGAIN   reduce and grouping (08), REST (24), Zod and onError (25), races (27)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d, then bun run prisma:setup
import { Hono } from "hono";
import * as z from "zod";
import { db } from "./db.js";

await db.author.deleteMany(); // a clean start for the checks
await db.tag.deleteMany();

// 1. Create a book. The author and the tags are created when they do not exist yet.
//    addBook({ title, pages, author: "Hunt", tags: ["js"] })
//      → { title, pages, author: { name: "Hunt" }, tags: [{ name: "js" }] }
//    Return exactly these fields, with select.
async function addBook({ title, pages, author, tags = [] }) {
  return db.book.create({
    data: {
      title,
      pages,
      author: { connectOrCreate: { where: { name: author }, create: { name: author } } },
      tags: { connectOrCreate: tags.map((name) => ({ where: { name }, create: { name } })) },
    },
    select: { title: true, pages: true, author: { select: { name: true } }, tags: { select: { name: true } } },
  });
}

// 2. Titles of all books that have this tag and at least `minPages` pages, A to Z.
async function findTitles(tag, minPages) {
  const books = await db.book.findMany({
    where: { pages: { gte: minPages }, tags: { some: { name: tag } } }, // gte: greater than or equal
    select: { title: true }, // only what we need travels over the network
    orderBy: { title: "asc" },
  });
  return books.map((book) => book.title);
}

// 3. [{ name: "Hunt", books: 2, pages: 550 }], most pages first.
//    One query only. Do not ask the database once per author.
async function authorStats() {
  const authors = await db.author.findMany({ include: { books: { select: { pages: true } } } });
  return authors
    .map(({ name, books }) => ({
      name,
      books: books.length,
      pages: books.reduce((sum, book) => sum + book.pages, 0),
    }))
    .toSorted((a, b) => b.pages - a.pages);
}

// 4. The API.
//      POST /authors { name }     201 { id, name }, 400 "Invalid input", 409 "Already exists"
//      DELETE /authors/:id        204, 404 "Not found"
//    Do not look first whether it exists. Just try it, and translate P2002 and P2025
//    in onError. Errors look like { error: "Not found" }.
const app = new Hono();
app.post("/authors", async (c) => {
  const input = z.object({ name: z.string().trim().min(1) }).safeParse(await c.req.json().catch(() => undefined));
  if (!input.success) return c.json({ error: "Invalid input" }, 400);
  return c.json(await db.author.create({ data: input.data }), 201); // may throw P2002
});

app.delete("/authors/:id", async (c) => {
  await db.author.delete({ where: { id: Number(c.req.param("id")) } }); // may throw P2025
  return c.body(null, 204);
});

app.onError((error, c) => {
  if (error.code === "P2002") return c.json({ error: "Already exists" }, 409);
  if (error.code === "P2025") return c.json({ error: "Not found" }, 404);
  return c.json({ error: "Something went wrong" }, 500);
});

// ── Checks: do not change anything below ──────────────────────
const call = async (method, path, body) => { const response = await app.request(path, { method, body: body && JSON.stringify(body) }); const text = await response.text(); return [response.status, text ? JSON.parse(text) : null]; };

check("1. book, author and tags in one call", async () => { const book = await addBook({ title: "Pragmatic", pages: 350, author: "Hunt", tags: ["craft", "js"] }); await addBook({ title: "Learning", pages: 200, author: "Hunt", tags: ["craft"] }); await addBook({ title: "Eloquent", pages: 472, author: "Haverbeke", tags: ["js"] }); return [{ ...book, tags: book.tags.map((tag) => tag.name).toSorted() }, await db.author.count()]; }, [{ title: "Pragmatic", pages: 350, author: { name: "Hunt" }, tags: ["craft", "js"] }, 2]);
check("2. filter by tag and pages", async () => [await findTitles("js", 0), await findTitles("craft", 300)], [["Eloquent", "Pragmatic"], ["Pragmatic"]]);
check("3. statistics", () => authorStats(), [{ name: "Hunt", books: 2, pages: 550 }, { name: "Haverbeke", books: 1, pages: 472 }]);
check("4a. create, repeat, invalid", async () => { const [status, author] = await call("POST", "/authors", { name: "Zoya" }); return [status, author.name, await call("POST", "/authors", { name: "Zoya" }), (await call("POST", "/authors", {}))[0]]; }, [201, "Zoya", [409, { error: "Already exists" }], 400]);
check("4b. delete once, then 404", async () => { const { id } = await db.author.findUnique({ where: { name: "Zoya" } }); return [(await call("DELETE", `/authors/${id}`))[0], await call("DELETE", `/authors/${id}`)]; }, [204, [404, { error: "Not found" }]]);
