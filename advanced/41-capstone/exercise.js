// ══════════════════════════════════════════════════════════════
//  EXERCISE 41 · CAPSTONE: A NEW FEATURE
//  Run: bun advanced/41-capstone/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     nothing. You have all the tools.
//  USES AGAIN   SQL (27), Zod (25), guards (32), live events (35), testing (40)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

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
  // your code here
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
  // your code here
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
