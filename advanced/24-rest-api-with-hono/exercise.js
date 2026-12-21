// ══════════════════════════════════════════════════════════════
//  EXERCISE 24 · A REST API WITH HONO
//  Run: bun advanced/24-rest-api-with-hono/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     routes, params, query, status codes, app.request
//  USES AGAIN   array methods (08), destructuring (09), Map (13), status codes (23)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

import { Hono } from "hono";

// Build an API for a to-do list. A todo looks like this:
//    { id: 1, title: "Learn Hono", done: false }
const app = new Hono();
const todos = new Map();
let nextId = 1;

// 1. POST /todos with { title }
//      201 and the new todo. 400 and { error: "title is required" } when the title is
//      missing, not a string, or only spaces. Store the trimmed title.
// your code here

// 2. GET /todos → { items, total }
//      ?done=true or ?done=false   filter
//      ?page=2&limit=10            pagination. Default page 1, limit 10, never above 50
//      total counts all matches, not only this page.
// your code here

// 3. GET /todos/stats → { open, done }. Careful: /todos/:id must not catch it first.
// your code here

// 4. GET, PATCH and DELETE /todos/:id
//      unknown id → 404 and { error: "Todo not found" } in all three
//      PATCH changes title and/or done and ignores every other field, also id
//      DELETE answers 204 without a body
// your code here

// ── Checks: do not change anything below ──────────────────────
const call = async (method, path, body) => {
  const response = await app.request(path, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const text = await response.text();
  return [response.status, text && JSON.parse(text)];
};

check("1. create, and refuse bad titles", async () => [await call("POST", "/todos", { title: " Learn Hono ", done: true }), await call("POST", "/todos", { title: "  " }), await call("POST", "/todos", {})], [[201, { id: 1, title: "Learn Hono", done: false }], [400, { error: "title is required" }], [400, { error: "title is required" }]]);
check("4a. PATCH changes only allowed fields", () => call("PATCH", "/todos/1", { done: true, id: 99, admin: true }), [200, { id: 1, title: "Learn Hono", done: true }]);
check("2. filter and pages", async () => { for (const title of ["b", "c", "d"]) await call("POST", "/todos", { title }); return [(await call("GET", "/todos?done=true"))[1].total, (await call("GET", "/todos?done=false&page=2&limit=2"))[1]]; }, [1, { items: [{ id: 4, title: "d", done: false }], total: 3 }]);
check("3. stats", () => call("GET", "/todos/stats"), [200, { open: 3, done: 1 }]);
check("4b. delete, then 404", async () => [await call("DELETE", "/todos/2"), await call("GET", "/todos/2"), await call("DELETE", "/todos/2")], [[204, ""], [404, { error: "Todo not found" }], [404, { error: "Todo not found" }]]);
