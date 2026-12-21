// ══════════════════════════════════════════════════════════════
//  LESSON 36 · GENERATORS, STREAMS AND SSE
//  Run: bun advanced/36-streams-and-sse/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Work on data piece by piece, instead of loading all of it first.
//
//  PICTURE
//
//      WITHOUT STREAMS   file 2 GB ─▶ [ 2 GB in memory ] ─▶ answer     💥
//
//      WITH STREAMS      file ─▶ ▪ ─▶ ▪ ─▶ ▪ ─▶ answer                 a few KB
//                              read  change  write
//
//      Like water in a pipe: you never need to hold the whole river.

import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline"; // cuts a stream into lines
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises"; // connects streams, and handles errors
import { createGzip } from "node:zlib"; // compresses

import { Hono } from "hono";
import { streamSSE } from "hono/streaming";

// ── 1. Generators: functions that pause ───────────────────────

console.log("1. Generators");

// function* can give many values. Each "yield" hands one out and pauses, until
// somebody asks for the next one.
function* countTo(max) {
  for (let n = 1; n <= max; n++) yield n;
}
for (const n of countTo(3)) console.log("  ", n); // 1 2 3

// Nothing is computed before it is needed, so even an endless one is fine.
function* ids() {
  let id = 1;
  while (true) yield id++;
}
const nextId = ids();
console.log("  ", nextId.next().value, nextId.next().value); // 1 2

// ── 2. Async generators ───────────────────────────────────────

console.log("\n2. Async generators");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// An API that gives 2 items per page. The caller only sees a stream of items.
async function* allItems() {
  for (let page = 1; page <= 3; page++) {
    await wait(5); // pretend: fetch(`/items?page=${page}`)
    yield* [`${page}a`, `${page}b`]; // yield* hands out each item of a list
  }
}
for await (const item of allItems()) {
  if (item === "2b") break; // page 3 is never loaded
  console.log("  ", item);
}

// ── 3. A big file, line by line ───────────────────────────────

console.log("\n3. Streams");

const folder = path.join(import.meta.dirname, "playground");
await mkdir(folder, { recursive: true });
const file = path.join(folder, "sales.csv");

// Write 200,000 lines. Readable.from turns a generator into a stream.
function* salesLines() {
  yield "city,amount\n";
  for (let n = 0; n < 200_000; n++) yield `${n % 2 ? "Pune" : "Delhi"},${n % 100}\n`;
}
await pipeline(Readable.from(salesLines()), createWriteStream(file));
console.log("   file size:", ((await stat(file)).size / 1e6).toFixed(1), "MB");

const totals = new Map();
const lines = readline.createInterface({ input: createReadStream(file) });
let isHeader = true;
for await (const line of lines) {
  // only one line is in memory, whatever the size of the file
  if (isHeader) { isHeader = false; continue; }
  const [city, amount] = line.split(",");
  totals.set(city, (totals.get(city) ?? 0) + Number(amount));
}
console.log("  ", totals);

// ── 4. pipeline: connect the pipes ────────────────────────────

console.log("\n4. pipeline");

// An async generator can be a step in the middle: pieces in, pieces out.
async function* shout(source) {
  for await (const chunk of source) yield chunk.toString().toUpperCase();
}
await pipeline(createReadStream(file), shout, createGzip(), createWriteStream(`${file}.gz`));
console.log("   zipped:", ((await stat(`${file}.gz`)).size / 1e6).toFixed(2), "MB");
// Backpressure: when the disk is slow, pipeline tells the reader to wait. Without that,
// the data would pile up in memory. You get this for free.

await rm(folder, { recursive: true });

// ── 5. Server-sent events: the server keeps talking ───────────

console.log("\n5. Server-sent events");

//    client ── GET /progress ──▶ server
//           ◀── 20 % ───────────
//           ◀── 60 % ───────────     one answer that does not end
//           ◀── 100 % ──────────
//
//    SSE          server → client only, plain HTTP, reconnects by itself
//    WebSocket    both directions (lesson 34)
//
// Use it for progress bars, notifications, live charts. The answers of AI chats, which
// appear word by word, travel like this too.
const app = new Hono();

app.get("/progress", (c) =>
  streamSSE(c, async (stream) => {
    for (const percent of [20, 60, 100]) {
      if (stream.aborted) return; // the client has left, stop working
      await stream.writeSSE({ event: "progress", id: String(percent), data: JSON.stringify({ percent }) });
      await stream.sleep(40);
    }
  }),
);

// Read it piece by piece, as it arrives.
const response = await app.request("/progress");
const decoder = new TextDecoder();
const start = performance.now();
for await (const chunk of response.body) {
  const text = decoder.decode(chunk, { stream: true }).trim().replaceAll("\n", " | ");
  console.log(`   ${String(Math.round(performance.now() - start)).padStart(3)} ms  ${text}`);
}

// In a web page the browser does all of that:
//    const events = new EventSource("/progress");
//    events.addEventListener("progress", (event) => console.log(JSON.parse(event.data)));

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    readFile for a huge file         use createReadStream
//    a.pipe(b)                        forgets errors. Use pipeline.
//    a chunk is not a line            text can be cut anywhere, let readline handle it
//
//  NEXT  Open exercise.js in this folder.
