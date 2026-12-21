// ══════════════════════════════════════════════════════════════
//  SOLUTION 41 · CAPSTONE: A NEW FEATURE
//  Run: bun advanced/41-capstone/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     nothing. You have all the tools.
//  USES AGAIN   SQL (27), Zod (25), guards (32), live events (35), testing (40)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d
//
// The board gets COMMENTS. You extend an existing program, as you will at work. Read
// tasks.js first. It is your best example.
//
//    GET    /api/tasks/:id/comments    [{ id, text, author }], oldest first
//    POST   /api/tasks/:id/comments    { text } → 201 { id, text, author }
//    DELETE /api/comments/:id          204, only for the author
import { HTTPException } from "hono/http-exception";
import * as z from "zod";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { connect, migrate } from "./db.js";
import { validate } from "./middleware.js";
import { readId } from "./tasks.js";

// 1. Create the table capstone.comments:
//      id          counts up by itself
//      task_id     belongs to a task, and disappears together with it
//      author_id   belongs to a user, the same way
//      text        required
//    Add an index on task_id. Running it twice must not be an error.
async function migrateComments(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS capstone.comments (
      id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      task_id    integer NOT NULL REFERENCES capstone.tasks(id) ON DELETE CASCADE,
      author_id  integer NOT NULL REFERENCES capstone.users(id) ON DELETE CASCADE,
      text       text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS comments_task ON capstone.comments (task_id)`; // we search by task
}

// 2. Add the routes. createApp calls this function with the app.
//    /api/tasks/* is behind the login already. /api/comments/* is not: `requireLogin`
//    is given to you for that.
//      text                  trimmed, 1 to 500 characters, otherwise 400
//      unknown task          404 "Task not found", for GET and for POST.
//                            Hint: error code 23503 (foreign key), or look first.
//      unknown comment       404 "Comment not found"
//      someone else's        403 "Only the author can delete this"
//      After adding:         publish({ type: "comment.saved", taskId, comment })
//      After deleting:       publish({ type: "comment.deleted", taskId, id })
function addComments(app, { sql, publish }, requireLogin) {
  const NewComment = z.object({ text: z.string().trim().min(1).max(500) });

  app.get("/api/tasks/:id/comments", async (c) => {
    const taskId = readId(c); // throws a 404 for ids like "abc"
    const [task] = await sql`SELECT id FROM capstone.tasks WHERE id = ${taskId}`;
    if (!task) throw new HTTPException(404, { message: "Task not found" }); // or an empty list would hide the mistake
    const comments = await sql`
      SELECT comments.id, comments.text, users.name AS author
      FROM capstone.comments JOIN capstone.users ON users.id = comments.author_id
      WHERE comments.task_id = ${taskId}
      ORDER BY comments.id
    `;
    return c.json(comments);
  });

  app.post("/api/tasks/:id/comments", validate(NewComment), async (c) => {
    const taskId = readId(c);
    const user = c.get("user"); // the author comes from the session
    const { text } = c.get("body");
    try {
      const [{ id }] = await sql`
        INSERT INTO capstone.comments (task_id, author_id, text)
        VALUES (${taskId}, ${user.id}, ${text}) RETURNING id
      `;
      const comment = { id, text, author: user.name };
      await publish({ type: "comment.saved", taskId, comment });
      return c.json(comment, 201);
    } catch (error) {
      if (error.code === "23503") throw new HTTPException(404, { message: "Task not found" }); // the database knows it
      throw error;
    }
  });

  app.delete("/api/comments/:id", requireLogin, async (c) => {
    const id = Number(c.req.param("id"));
    const [comment] = Number.isInteger(id) ? await sql`SELECT task_id, author_id FROM capstone.comments WHERE id = ${id}` : [];
    if (!comment) throw new HTTPException(404, { message: "Comment not found" });
    if (comment.author_id !== c.get("user").id) throw new HTTPException(403, { message: "Only the author can delete this" });

    await sql`DELETE FROM capstone.comments WHERE id = ${id}`;
    await publish({ type: "comment.deleted", taskId: comment.task_id, id });
    return c.body(null, 204);
  });
}

// WHAT NOW? Ideas for going on alone:
//    · show the comments in public/app.js
//    · due dates, and a reminder with BullMQ (lesson 37)
//    · several boards with members and roles
//    · log in with Google, using Better Auth (lesson 33)
//    · put it on a real server (lesson 39)

// ── Checks: do not change anything below ──────────────────────
process.env.LOG_LEVEL ??= "silent";
const { log } = await import("./log.js");
log.level = "silent"; // no request logs between the checks
const services = await connect(config);
await migrate(services.sql);
await services.sql`DROP TABLE IF EXISTS capstone.comments`;
await migrateComments(services.sql);
const { getCookie } = await import("hono/cookie");
const { readSession } = await import("./auth.js");
const requireLogin = async (c, next) => { const user = await readSession(services.redis, getCookie(c, "session")); if (!user) throw new HTTPException(401, { message: "Please log in" }); c.set("user", user); await next(); };
for await (const keys of services.redis.scanIterator({ MATCH: "capstone:limit:*:test:*" })) if (keys.length) await services.redis.del(keys);
const events = [];
const app = createApp({ ...services, live: { publish: async (event) => { events.push(event); } }, extend: (target, tools) => addComments(target, tools, requireLogin) });
const run = crypto.randomUUID().slice(0, 6);
const browser = () => { let cookie = ""; return async (method, path, body) => { const response = await app.request(path, { method, headers: { cookie }, body: body && JSON.stringify(body) }); cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie; const text = await response.text(); return [response.status, text ? JSON.parse(text) : null]; }; };
const asha = browser();
const ravi = browser();
await asha("POST", "/api/auth/signup", { name: `asha_${run}`, password: "correct horse battery" });
await ravi("POST", "/api/auth/signup", { name: `ravi_${run}`, password: "correct horse battery" });
const [, task] = await asha("POST", "/api/tasks", { title: "Ship it" });
const comments = `/api/tasks/${task.id}/comments`;
events.length = 0;
let first;

check("1. the table exists, and running it twice is fine", async () => { await migrateComments(services.sql); const [row] = await services.sql`SELECT count(*)::int AS n FROM capstone.comments`; return row.n; }, 0);
check("2a. write and read comments", async () => { const [status, comment] = await ravi("POST", comments, { text: " Nice! " }); first = comment; await asha("POST", comments, { text: "Thanks" }); const [, list] = await asha("GET", comments); return [status, comment.text, comment.author === `ravi_${run}`, list.map((entry) => entry.text)]; }, [201, "Nice!", true, ["Nice!", "Thanks"]]);
check("2b. bad input and unknown tasks", async () => [(await asha("POST", comments, { text: " " }))[0], await asha("POST", "/api/tasks/2000000000/comments", { text: "x" }), await asha("GET", "/api/tasks/2000000000/comments")], [400, [404, { error: "Task not found" }], [404, { error: "Task not found" }]]);
check("2c. only the author deletes, and only with a login", async () => [(await browser()("DELETE", `/api/comments/${first.id}`))[0], await asha("DELETE", `/api/comments/${first.id}`), (await ravi("DELETE", `/api/comments/${first.id}`))[0], await ravi("DELETE", `/api/comments/${first.id}`)], [401, [403, { error: "Only the author can delete this" }], 204, [404, { error: "Comment not found" }]]);
check("2d. everybody hears about it", async () => events.map((event) => [event.type, event.taskId === task.id]), [["comment.saved", true], ["comment.saved", true], ["comment.deleted", true]]);
check("2e. a deleted task takes its comments along", async () => { await asha("DELETE", `/api/tasks/${task.id}`); const [row] = await services.sql`SELECT count(*)::int AS n FROM capstone.comments`; await services.sql`DELETE FROM capstone.users WHERE name LIKE ${`%_${run}`}`; return [row.n, events.at(-1).type]; }, [0, "task.deleted"]);
