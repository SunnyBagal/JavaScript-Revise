# JavaScript, from zero to backend

41 lessons in three levels. Every lesson has three files:

| File | What to do |
| --- | --- |
| `lesson.js` | Read it, run it, change it |
| `exercise.js` | Solve it. It checks itself and uses earlier lessons too |
| `solution.js` | Compare when you are done |

## Start

```sh
bun install
bun beginner/01-variables/lesson.js
bun beginner/01-variables/exercise.js
```

Open `progress.html` with a double click to track your progress. It is saved in that browser. Use Export to keep a copy.

## Databases

Lessons 27 to 31, 35, 37 and 41 need PostgreSQL, MongoDB or Redis. Start Docker Desktop, then:

```sh
docker compose up -d     # start all three
bun run prisma:setup     # once, before lesson 28
docker compose down      # stop them. PostgreSQL and MongoDB keep their data, Redis starts empty
```

## Lessons

**Beginner**

01 Variables · 02 Strings and numbers · 03 Decisions · 04 Loops · 05 Functions · 06 Arrays · 07 Objects · 08 Array methods · 09 Destructuring and copying · 10 Errors and debugging

**Intermediate**

11 Closures · 12 Classes and `this` · 13 Map and Set · 14 Regex and dates · 15 `setTimeout` and `setInterval` · 16 Event loop · 17 Promises · 18 Async and await · 19 Modules and packages · 20 Files and processes · 21 Fetch and events · 22 TypeScript

**Advanced**

23 HTTP server · 24 REST API with Hono · 25 Zod and middleware · 26 SQL with SQLite · 27 PostgreSQL · 28 Prisma · 29 MongoDB · 30 Redis · 31 Redis patterns · 32 Auth with Argon2 · 33 Better Auth · 34 WebSockets · 35 Realtime rooms · 36 Streams and SSE · 37 Background jobs · 38 Frontend and backend · 39 Production · 40 Testing · 41 Capstone

Three lessons start differently:

```sh
bun intermediate/22-typescript/lesson.ts
bun test ./advanced/40-testing/lesson.test.js
bun advanced/41-capstone/server.js
```
