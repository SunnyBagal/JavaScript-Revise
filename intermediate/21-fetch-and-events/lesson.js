// ══════════════════════════════════════════════════════════════
//  LESSON 21 · FETCH AND EVENTS
//  Run: bun intermediate/21-fetch-and-events/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   fetch asks another program for data. Events tell you when
//                something happens.
//
//  PICTURE   What travels when you call fetch
//
//      YOU                                              SERVER
//      ┌─ request ───────────────┐
//      │ POST /users             │  method + path
//      │ content-type: json      │  headers
//      │ {"name":"Asha"}         │  body           ────▶
//      └─────────────────────────┘
//                                  ┌─ response ──────────────┐
//                          ◀────   │ 201 Created             │  status
//                                  │ content-type: json      │  headers
//                                  │ {"id":1,"name":"Asha"}  │  body
//                                  └─────────────────────────┘
//
//    GET read   POST create   PATCH change   DELETE remove
//    2xx worked   3xx go elsewhere   4xx you made a mistake   5xx the server broke

import { EventEmitter } from "node:events"; // Node's built-in event system
import { createServer } from "node:http"; // a practice server. Lesson 23 explains it.

// This server only exists so that the lesson works without internet.
const server = createServer((request, response) => {
  if (request.url === "/slow") return; // never answers, for part 3
  const status = request.url === "/users/1" || request.method === "POST" ? 200 : 404;
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(status === 200 ? { id: 1, name: "Asha" } : { error: "Not found" }));
});
await new Promise((resolve) => server.listen(0, resolve)); // 0 = any free port
const base = `http://localhost:${server.address().port}`;

// ── 1. Reading ────────────────────────────────────────────────

console.log("1. GET");

const response = await fetch(`${base}/users/1`); // resolves when the headers arrive
console.log(response.status, response.ok); // 200 true   ok means 200 to 299
const user = await response.json(); // second await: read the body and parse it
console.log(user.name); // Asha

// A 404 is NOT an error for fetch. It only throws when there is no answer at all.
// Why it matters: always check response.ok yourself.
const missing = await fetch(`${base}/users/99`);
console.log(missing.status, missing.ok); // 404 false

// ── 2. Sending ────────────────────────────────────────────────

console.log("\n2. POST");

const created = await fetch(`${base}/users`, {
  method: "POST",
  headers: { "content-type": "application/json" }, // tells the server how to read the body
  body: JSON.stringify({ name: "Asha" }), // only text can travel
});
console.log(await created.json());

// Build addresses with URL. It escapes spaces and special characters for you.
const url = new URL("/search", base);
url.searchParams.set("q", "tea & coffee");
console.log(url.search); // ?q=tea+%26+coffee

// ── 3. Never wait forever ─────────────────────────────────────

console.log("\n3. Timeout");

try {
  // AbortSignal.timeout cancels the request after 100 ms.
  // Why: without it, one dead service can slowly take your server down too.
  await fetch(`${base}/slow`, { signal: AbortSignal.timeout(100) });
} catch (error) {
  console.log(error.name); // TimeoutError
}

// ── 4. Events ─────────────────────────────────────────────────

console.log("\n4. EventEmitter");

//    shop.emit("order", data) ──┬──▶ listener: send an email
//                               ├──▶ listener: update the stock
//                               └──▶ listener: count statistics
//
// The shop does not know who is listening.
// Why: you add a fourth listener without touching the shop.
const shop = new EventEmitter();

shop.on("order", (order) => console.log(`email: thanks for the ${order.item}`)); // every time
shop.on("order", (order) => console.log(`stock: one ${order.item} less`));
shop.once("order", () => console.log("first order ever!")); // only the first time

shop.emit("order", { item: "pen" }); // calls all listeners, in the order they were added
shop.emit("order", { item: "bag" });

// "error" is special: without a listener it ends your program.
shop.on("error", (error) => console.log("handled:", error.message));
shop.emit("error", new Error("printer on fire"));

// HTTP servers, WebSockets, streams and database clients are all event emitters.

server.closeAllConnections(); // end the request that is still hanging on /slow
server.close(); // no open server, so the program can end

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    fetch(...).json()          forgot the first await
//    no response.ok check       you save an error page as if it were data
//    on() inside a request      one more listener per request: a memory leak
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    await fetch → check ok → await json, always with a timeout
//    on = listen    once = listen one time    emit = announce
//
//  NEXT  Open exercise.js in this folder.
