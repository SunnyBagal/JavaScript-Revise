// ══════════════════════════════════════════════════════════════
//  SOLUTION 21 · FETCH AND EVENTS
//  Run: bun intermediate/21-fetch-and-events/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     fetch, status codes, timeouts, EventEmitter
//  USES AGAIN   custom errors (12), Map with expiry (13, 15), retry and Promise.all (18)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { EventEmitter } from "node:events";
import { createServer } from "node:http";

// 1. Fetch JSON safely:
//      not ok            → throw an Error "404 for /path" that has a status
//      no answer in time → let the TimeoutError through (use AbortSignal.timeout)
//      otherwise         → the parsed body
async function getJson(url, timeout = 1000) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!response.ok) {
    const error = new Error(`${response.status} for ${new URL(url).pathname}`);
    error.status = response.status; // so that callers can decide what to do
    throw error;
  }
  return response.json();
}

// 2. Create a user: POST { name } as JSON to `${base}/users`, return the parsed answer.
async function createUser(base, name) {
  const response = await fetch(`${base}/users`, {
    method: "POST",
    headers: { "content-type": "application/json" }, // without it the server cannot read the body
    body: JSON.stringify({ name }),
  });
  return response.json();
}

// 3. Load users 1, 2, 3 ... in parallel. Users that give a 404 become null.
//    Any other error must be thrown.
async function loadUsers(base, ids) {
  return Promise.all(
    ids.map(async (id) => {
      try {
        return await getJson(`${base}/users/${id}`);
      } catch (error) {
        if (error.status === 404) return null; // expected
        throw error; // a real problem
      }
    }),
  );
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
    const entry = this.#cache.get(path);
    if (entry && Date.now() < entry.expiresAt) {
      this.emit("hit", path); // whoever wants statistics can listen
      return entry.value;
    }

    this.emit("miss", path);
    const value = await getJson(`${this.base}${path}`);
    this.#cache.set(path, { value, expiresAt: Date.now() + this.ttl });
    return value;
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
