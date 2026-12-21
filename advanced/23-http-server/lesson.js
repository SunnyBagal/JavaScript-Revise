// ══════════════════════════════════════════════════════════════
//  LESSON 23 · AN HTTP SERVER FROM SCRATCH
//  Run: bun advanced/23-http-server/lesson.js      stop it with Ctrl + C
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A server is a program that waits for requests and answers each one.
//
//  PICTURE
//
//      browser, phone, curl                     this program
//      ┌──────────────┐   GET /users   ┌───────────────────────────┐
//      │              │ ─────────────▶ │ port 3000                 │
//      │              │                │  1. which path + method?  │
//      │              │                │  2. read the body         │
//      │              │                │  3. do the work           │
//      │              │ ◀───────────── │  4. status + headers + body│
//      └──────────────┘   200 + JSON   └───────────────────────────┘
//
//      A port is a door number. One computer has 65,535 of them, and each
//      server listens behind its own.
//
//  You will use a framework from lesson 24 on. Building it by hand once
//  shows you what a framework does for you.

import { createServer } from "node:http"; // the HTTP server built into the runtime

const users = new Map([[1, { id: 1, name: "Asha" }]]); // our "database" for now
let nextId = 2;

// ── 1. Sending an answer ──────────────────────────────────────

// Every answer needs the same three things, so they go into one function.
function send(response, status, data) {
  response.writeHead(status, {
    // Tells the client how to read the body. Without it, it has to guess.
    "content-type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(data)); // send the body, and finish the answer
}

// ── 2. Reading the body ───────────────────────────────────────

// A body arrives in pieces ("chunks"), because it may be very large.
async function readJson(request, maxBytes = 100_000) {
  const chunks = [];
  let size = 0;

  // for await...of waits for every next chunk.
  for await (const chunk of request) {
    size += chunk.length;
    // Why a limit: without one, a single client could fill up your memory.
    if (size > maxBytes) throw Object.assign(new Error("Body too large"), { status: 413 });
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")); // pieces → bytes → text → object
  } catch {
    throw Object.assign(new Error("Body is not valid JSON"), { status: 400 });
  }
}

// ── 3. Routing: which code answers which address? ─────────────

async function handle(request, response) {
  // request.url is only "/users?limit=5", so URL needs a base to work with.
  const url = new URL(request.url, "http://localhost");
  const route = `${request.method} ${url.pathname}`;

  if (route === "GET /") return send(response, 200, { hello: "world" });

  if (route === "GET /users") {
    const limit = Number(url.searchParams.get("limit") ?? 20); // from ?limit=5
    return send(response, 200, [...users.values()].slice(0, limit));
  }

  // The id is a part of the path, so a regex takes it out (lesson 14).
  const match = url.pathname.match(/^\/users\/(\d+)$/);
  if (match && request.method === "GET") {
    const user = users.get(Number(match[1]));
    return user ? send(response, 200, user) : send(response, 404, { error: "User not found" });
  }

  if (route === "POST /users") {
    const body = await readJson(request);
    if (typeof body.name !== "string") return send(response, 400, { error: "name is required" });
    const user = { id: nextId++, name: body.name }; // pick the fields yourself, never store the raw body
    users.set(user.id, user);
    return send(response, 201, user); // 201 = Created
  }

  send(response, 404, { error: "No such route" });
}

// ── 4. Starting the server ────────────────────────────────────

// The function runs once for every request.
const server = createServer(async (request, response) => {
  try {
    await handle(request, response);
  } catch (error) {
    // The safety net. Why: one broken request must never stop the server,
    // and the client must not see internal details of a 500.
    const status = error.status ?? 500;
    if (status === 500) console.error(error);
    send(response, status, { error: status === 500 ? "Something went wrong" : error.message });
  }
});

const port = Number(process.env.PORT ?? 3000);
await new Promise((resolve) => server.listen(port, resolve)); // now the door is open

// ── 5. Try it ─────────────────────────────────────────────────

const base = `http://localhost:${port}`;
const show = async (method, path, body) => {
  const response = await fetch(base + path, { method, body: body && JSON.stringify(body) });
  console.log(`${method.padEnd(5)}${path.padEnd(18)} ${response.status}  ${await response.text()}`);
};

await show("GET", "/");
await show("POST", "/users", { name: "Ravi" }); // 201
await show("POST", "/users", { nme: "typo" }); // 400: the client made a mistake
await show("GET", "/users?limit=5"); // 200
await show("GET", "/users/2"); // 200
await show("GET", "/users/99"); // 404
await show("GET", "/nothing-here"); // 404

console.log(`\nStill running. Open ${base}/users in your browser, or try in a second terminal:`);
console.log(`  curl -X POST ${base}/users -d '{"name":"Meera"}'`);
console.log("Ctrl + C stops the server.");

// ── The same in Bun's own style ───────────────────────────────
//
//    Bun.serve({
//      port: 3000,
//      fetch(request) {                       // one function: Request in, Response out
//        return Response.json({ hello: "world" });
//      },
//    });
//
//    Request and Response are web standards. Browsers, Bun, Deno and Cloudflare
//    all share them. Hono is built on them too, that is the next lesson.

// ── STATUS CODES YOU WILL USE ─────────────────────────────────
//
//    200 OK            201 Created         204 done, no body
//    400 bad input     401 who are you?    403 I know you, but no
//    404 not found     409 conflict        413 too large       429 too many requests
//    500 our bug       503 try again later
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    EADDRINUSE            the port is taken. Stop the old server, or PORT=3001 bun ...
//    no response.end()     the client waits until it gives up
//    200 with an error     clients look at the status first, so set it right
//
//  NEXT  Open exercise.js in this folder.
