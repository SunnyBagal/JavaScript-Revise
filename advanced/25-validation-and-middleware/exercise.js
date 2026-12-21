// ══════════════════════════════════════════════════════════════
//  EXERCISE 25 · VALIDATION, MIDDLEWARE AND ERRORS
//  Run: bun advanced/25-validation-and-middleware/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     Zod schemas, middleware, onError
//  USES AGAIN   regex (14), closures and limits (11), env settings (20), REST (24)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import * as z from "zod";

// 1. A schema for a new event:
//      title      text, trimmed, 3 to 80 characters
//      seats      a whole number from 1 to 500. "20" as text is fine too.
//      startsAt   an ISO date-time such as "2027-01-05T18:00:00Z"   → z.iso.datetime()
//      tags       a list of texts, at most 5. An empty list when missing.
const NewEvent = undefined;

// 2. Read settings from the environment with Zod: { PORT: number, LOG: "info" or "debug" }
//    Defaults: 3000 and "info". Wrong values must throw.
//    Why: a server with broken settings should refuse to start.
function loadSettings(env) {
  // your code here
}

// 3. A middleware that lets a request pass only when the header "x-api-key" is in `keys`.
//    Otherwise throw an HTTPException 401 with the message "Invalid API key".
//    c.req.header("x-api-key") reads the header.
function requireApiKey(keys) {
  // your code here
}

// 4. A middleware that checks the JSON body with `schema`.
//      bad   → 400 { error: "Invalid input", fields: ["title", "seats"] }
//              fields = names of the wrong fields. error.issues[n].path[0] has them.
//      good  → c.set("body", data), then continue
function validate(schema) {
  // your code here
}

// 5. Put it together.
//      POST /events   needs an API key and a valid body → 201 and the event
//      errors         HTTPException → its status and { error: message }
//                     anything else → 500 and { error: "Something went wrong" }
const app = new Hono();
// Given. Until your onError exists, Hono prints this error in the terminal. That is fine.
app.get("/crash", () => { throw new Error("secret detail"); });
// your code here

// ── Checks: do not change anything below ──────────────────────
const good = { title: "  JS Meetup ", seats: "20", startsAt: "2027-01-05T18:00:00Z" };
const post = async (body, key = "key-1") => { const response = await app.request("/events", { method: "POST", headers: { "x-api-key": key }, body: typeof body === "string" ? body : JSON.stringify(body) }); return [response.status, await response.json()]; };
const throws = (action) => { try { action(); return "no error"; } catch (error) { return error.name; } };

check("1. event schema", () => [NewEvent.parse(good), NewEvent.safeParse({ ...good, seats: 501 }).success, NewEvent.safeParse({ ...good, startsAt: "tomorrow" }).success], [{ title: "JS Meetup", seats: 20, startsAt: "2027-01-05T18:00:00Z", tags: [] }, false, false]);
check("2. settings", () => [loadSettings({}), loadSettings({ PORT: "8080", LOG: "debug", HOME: "/x" }), throws(() => loadSettings({ PORT: "abc" }))], [{ PORT: 3000, LOG: "info" }, { PORT: 8080, LOG: "debug" }, "ZodError"]);
check("3 + 5. a wrong key is a 401", () => post(good, "wrong"), [401, { error: "Invalid API key" }]);
check("4a. wrong fields are named", () => post({ ...good, title: "x", seats: 0 }), [400, { error: "Invalid input", fields: ["title", "seats"] }]);
check("4b. broken JSON does not crash", async () => (await post("{oops"))[0], 400);
check("5a. a good request", () => post(good), [201, { title: "JS Meetup", seats: 20, startsAt: "2027-01-05T18:00:00Z", tags: [] }]);
check("5b. no details leak", async () => { const response = await app.request("/crash"); return [response.status, await response.json()]; }, [500, { error: "Something went wrong" }]);
