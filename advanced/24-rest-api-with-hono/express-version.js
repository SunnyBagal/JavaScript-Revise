// ══════════════════════════════════════════════════════════════
//  LESSON 24 · THE SAME API IN EXPRESS
//  Run: bun advanced/24-rest-api-with-hono/express-version.js
// ══════════════════════════════════════════════════════════════
//
//  Read this next to lesson.js. The ideas are the same, the spelling differs.
//
//      HONO                          EXPRESS
//      (c) => ...                    (req, res) => ...
//      return c.json(data, 201)      res.status(201).json(data)
//      c.req.param("id")             req.params.id
//      c.req.query("page")           req.query.page
//      await c.req.json()            req.body   (after express.json())
//      new Hono()                    express.Router()

import express from "express"; // the classic web framework, first released in 2010

const app = express();

// Without this line req.body is undefined. The limit protects your memory.
app.use(express.json({ limit: "100kb" }));

const books = new Map();
let nextId = 1;

app.get("/books", (req, res) => {
  res.json({ items: [...books.values()], total: books.size });
});

app.get("/books/:id", (req, res) => {
  const book = books.get(Number(req.params.id));
  if (!book) return res.status(404).json({ error: "Book not found" }); // return, or the next line runs too
  res.json(book);
});

app.post("/books", (req, res) => {
  const { title, author } = req.body ?? {};
  if (!title || !author) return res.status(400).json({ error: "title and author are required" });
  const book = { id: nextId++, title, author, read: false };
  books.set(book.id, book);
  res.status(201).json(book);
});

// Four parameters mark an error handler. Express recognises it by that number.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error); // the answer has already started
  res.status(error.status ?? 500).json({ error: error.status ? error.message : "Something went wrong" });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Express runs on http://localhost:${port}/books   Ctrl + C stops it.`));
