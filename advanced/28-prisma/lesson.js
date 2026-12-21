// ══════════════════════════════════════════════════════════════
//  LESSON 28 · PRISMA
//  First: docker compose up -d
//         bun run prisma:setup
//  Run:   bun advanced/28-prisma/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   An ORM lets you work with tables as if they were JavaScript objects.
//
//  PICTURE
//
//      db.book.findMany({ where: { pages: { gt: 300 } } })
//                 │
//                 ▼  Prisma writes the SQL
//      SELECT * FROM "Book" WHERE pages > 300
//                 │
//                 ▼
//      [ { id: 1, title: "...", pages: 472 } ]
//
//      FILES IN THIS FOLDER
//      schema.prisma       your tables. Read this first.
//      prisma.config.ts    where the database is
//      db.js               creates the client
//      generated/          written by Prisma, never edit it

import { db } from "./db.js";

// Start empty, so that you can run the lesson as often as you like.
await db.author.deleteMany(); // books go too, because of onDelete: Cascade
await db.tag.deleteMany();

// ── 1. Create ─────────────────────────────────────────────────

console.log("1. create");

// One call, four tables: author, two books, tags, and the links between them.
// Prisma puts all of it into one transaction.
const author = await db.author.create({
  data: {
    name: "Marijn Haverbeke",
    books: {
      create: [
        {
          title: "Eloquent JavaScript",
          pages: 472,
          // connectOrCreate: use the tag if it exists, otherwise make it
          tags: { connectOrCreate: [{ where: { name: "js" }, create: { name: "js" } }] },
        },
        { title: "A Short Book", pages: 90 },
      ],
    },
  },
  include: { books: true }, // give me the books in the answer as well
});
console.log(author.name, author.books.length); // Marijn Haverbeke 2

// ── 2. Read ───────────────────────────────────────────────────

console.log("\n2. find");

//    where     which rows           select    only these columns
//    orderBy   in which order       include   plus related tables
//    take      how many (LIMIT)     skip      jump over (OFFSET)
const long = await db.book.findMany({
  where: { pages: { gt: 100 }, title: { contains: "java", mode: "insensitive" } }, // both must be true
  select: { title: true, author: { select: { name: true } } }, // a JOIN, without writing one
  orderBy: { title: "asc" },
  take: 10,
});
console.log(long); // [ { title: 'Eloquent JavaScript', author: { name: ... } } ]

// findUnique works with @id and @unique fields. Nothing found gives null.
console.log(await db.book.findUnique({ where: { id: -1 } })); // null

// Filter through a relation: authors who have at least one book with the tag "js".
console.log(await db.author.count({ where: { books: { some: { tags: { some: { name: "js" } } } } } })); // 1

// ── 3. Update, upsert, delete ─────────────────────────────────

console.log("\n3. update");

const [first] = author.books;
const updated = await db.book.update({
  where: { id: first.id },
  data: { pages: { increment: 8 } }, // the database adds it, so no race condition (lesson 27)
});
console.log(updated.pages); // 480

await db.author.upsert({
  where: { name: "Andrew Hunt" }, // exists?
  update: {}, // yes: change nothing
  create: { name: "Andrew Hunt" }, // no: create it
});

// ── 4. Numbers ────────────────────────────────────────────────

console.log("\n4. aggregate");

const stats = await db.book.aggregate({ _count: true, _avg: { pages: true }, _max: { pages: true } });
console.log(stats);

// ── 5. Errors have codes ──────────────────────────────────────

console.log("\n5. errors");

//    P2002   unique rule broken   → 409
//    P2025   record not found     → 404
//    P2003   foreign key broken   → 400
try {
  await db.author.create({ data: { name: "Andrew Hunt" } });
} catch (error) {
  console.log(error.code); // P2002
}

// ── 6. Transactions ───────────────────────────────────────────

console.log("\n6. $transaction");

try {
  await db.$transaction(async (tx) => {
    await tx.book.deleteMany(); // everything gone...
    throw new Error("changed my mind"); // ...or not
  });
} catch (error) {
  console.log(error.message, "→ books:", await db.book.count()); // still 2
}

// ── 7. When Prisma is not enough ──────────────────────────────

console.log("\n7. raw SQL");

// Some reports are easier in SQL. ${ } is safe here, like in lesson 27.
// prisma28 is the schema. Prisma adds it by itself, in raw SQL you have to write it.
const minimum = 100;
console.log(await db.$queryRaw`SELECT title FROM prisma28."Book" WHERE pages > ${minimum}`);

await db.$disconnect(); // close the pool, so that the program ends

// ── CHANGING TABLES LATER ─────────────────────────────────────
//
//    prisma db push       makes the database match. Good for learning.
//    prisma migrate dev   writes a numbered SQL file that you commit to Git, so
//                         every computer and server gets the same change.
//
// ── PRISMA, DRIZZLE OR SQL? ───────────────────────────────────
//
//    Prisma      own schema language, very comfortable, writes the SQL for you
//    Drizzle     tables in TypeScript, queries look like SQL
//    postgres    you write the SQL (lesson 27)
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    changed the schema, no generate     the client still has the old fields
//    findMany inside a loop              N+1 problem. Use include.
//    installing prisma@latest            in December 2026 that is a test version of 8.
//                                        This course uses the stable 7.
//
//  NEXT  Open exercise.js in this folder.
