// ══════════════════════════════════════════════════════════════
//  EXERCISE 21 · FETCH AND EVENTS
//  Run: bun intermediate/21-fetch-and-events/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     fetch, status codes, timeouts, EventEmitter
//  USES AGAIN   custom errors (12), Map with expiry (13, 15), retry and Promise.all (18)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

import { EventEmitter } from "node:events";
import { createServer } from "node:http";

// 1. Fetch JSON safely:
//      not ok            → throw an Error "404 for /path" that has a status
//      no answer in time → let the TimeoutError through (use AbortSignal.timeout)
//      otherwise         → the parsed body
async function getJson(url, timeout = 1000) {
  // your code here
}

// 2. Create a user: POST { name } as JSON to `${base}/users`, return the parsed answer.
async function createUser(base, name) {
  // your code here
}

// 3. Load users 1, 2, 3 ... in parallel. Users that give a 404 become null.
//    Any other error must be thrown.
async function loadUsers(base, ids) {
  // your code here
}

// 4. A client that extends EventEmitter. get(path):
//      cached and younger than ttl → emit "hit" with the path, return the cached value
//      otherwise                   → emit "miss" with the path, load, store, return
class CachedClient extends EventEmitter {
  #cache = new Map();

  constructor(base, ttl) {
    super(); // sets up on, once and emit
    this.base = base;
    this.ttl = ttl;
  }

  async get(path) {
    // your code here
  }
}

// ── Checks: do not change anything below ──────────────────────
const server = createServer(async (request, response) => {
  if (request.url === "/slow") return;
  let body = "";
  for await (const chunk of request) body += chunk;
  const send = (status, data) => { response.writeHead(status, { "content-type": "application/json" }); response.end(JSON.stringify(data)); };
  if (request.method === "POST") return send(201, { id: 7, ...(request.headers["content-type"] === "application/json" ? JSON.parse(body) : {}) });
  if (request.url === "/crash") return send(500, {});
  const id = Number(request.url.split("/")[2]);
  return id < 3 ? send(200, { id }) : send(404, {});
});
await new Promise((resolve) => server.listen(0, resolve));
const base = `http://localhost:${server.address().port}`;

check("1a. good and bad answers", async () => [await getJson(`${base}/users/1`), await getJson(`${base}/users/9`).catch((error) => [error.message, error.status])], [{ id: 1 }, ["404 for /users/9", 404]]);
check("1b. timeout", () => getJson(`${base}/slow`, 50).catch((error) => error.name), "TimeoutError");
check("2. a user is created", () => createUser(base, "Asha"), { id: 7, name: "Asha" });
check("3. missing users become null", () => loadUsers(base, [1, 9, 2]), [{ id: 1 }, null, { id: 2 }]);
check("4. hits, misses and expiry", async () => { const client = new CachedClient(base, 60); const events = []; client.on("hit", (path) => events.push(`hit ${path}`)); client.on("miss", (path) => events.push(`miss ${path}`)); await client.get("/users/1"); await client.get("/users/1"); await new Promise((r) => setTimeout(r, 90)); return [await client.get("/users/1"), events]; }, [{ id: 1 }, ["miss /users/1", "hit /users/1", "miss /users/1"]]);
