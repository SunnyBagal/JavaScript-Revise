// ══════════════════════════════════════════════════════════════
//  EXERCISE 36 · GENERATORS, STREAMS AND SSE
//  Run: bun advanced/36-streams-and-sse/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     function*, async generators, streams, server-sent events
//  USES AGAIN   reduce (08), Map (13), EventEmitter (21), Hono (24)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

import { EventEmitter, on } from "node:events";
import { Readable } from "node:stream";
import { Hono } from "hono";
import { streamSSE } from "hono/streaming";

// 1. A generator that cuts a list into groups: batches([1,2,3,4,5], 2) → [1,2] [3,4] [5]
//    It has to work for everything you can loop over, also for other generators.
function* batches(source, size) {
  // your code here
}

// 2. An API returns pages: loadPage(cursor) → { items, next }. `next` is the cursor of the
//    following page, or null at the end. The first cursor is undefined.
//    Yield every single item. Do not load a page before it is needed.
async function* everyItem(loadPage) {
  // your code here
}

// 3. Chunks of text arrive, cut at random places. Yield complete lines.
//    ["ab\nc", "d\n", "e"] → "ab" "cd" "e"
async function* toLines(chunks) {
  // your code here
}

// 4. Sum up a stream of CSV text without loading all of it: "city,amount" per line, with
//    a header line. Return { Pune: 30, Delhi: 5 }. Use toLines.
async function sumPerCity(stream) {
  // your code here
}

// 5. GET /orders/live sends every "order" event of `shop` as an SSE message:
//    event "order", data = the order as JSON. Stop after 2 orders.
//    Hint: on(shop, "order") from node:events is an async generator. Each value is the
//    list of arguments that were given to emit.
const shop = new EventEmitter();
const app = new Hono();
// your code here

// ── Checks: do not change anything below ──────────────────────
const collect = async (source) => { const all = []; for await (const item of source) all.push(item); return all; };

check("1. batches, also from a generator", () => [[...batches([1, 2, 3, 4, 5], 2)], [...batches((function* () { yield "a"; yield "b"; })(), 2)]], [[[1, 2], [3, 4], [5]], [["a", "b"]]]);
check("2. pages are loaded only when needed", async () => { const loads = []; const load = async (cursor) => { loads.push(cursor ?? "first"); return { first: { items: [1, 2], next: "b" }, b: { items: [3, 4], next: null } }[cursor ?? "first"]; }; const all = await collect(everyItem(load)); loads.length = 0; for await (const item of everyItem(load)) if (item === 2) break; return [all, loads]; }, [[1, 2, 3, 4], ["first"]]);
check("3. lines from broken chunks", () => collect(toLines(["ab\nc", "d\n", "e"])), ["ab", "cd", "e"]);
check("4. CSV totals from a stream", () => sumPerCity(Readable.from(["city,amo", "unt\nPune,10\nDel", "hi,5\nPune,2", "0\n"])), { Pune: 30, Delhi: 5 });
check("5. live orders, and the listener is gone afterwards", async () => { const response = await app.request("/orders/live"); if (response.status !== 200) return response.status; const reading = response.text(); setTimeout(() => shop.emit("order", { id: 1 }), 20); setTimeout(() => shop.emit("order", { id: 2 }), 40); const text = await reading; return [text.match(/data: .*/g), text.includes("event: order"), shop.listenerCount("order")]; }, [['data: {"id":1}', 'data: {"id":2}'], true, 0]);
