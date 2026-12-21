// ══════════════════════════════════════════════════════════════
//  LESSON 34 · WEBSOCKETS
//  Run: bun advanced/34-websockets/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   HTTP is sending letters. A WebSocket is a phone call: the line stays
//                open, and both sides may talk at any time.
//
//  PICTURE
//
//      HTTP                              WEBSOCKET
//      client        server              client            server
//        │── ask ──────▶│                  │── GET, upgrade ──▶│   starts as HTTP
//        │◀── answer ───│                  │◀── 101 ───────────│   "switching protocols"
//        │              │                  │══════ open ═══════│
//        │── ask ──────▶│                  │──── message ─────▶│
//        │◀── answer ───│                  │◀─── message ──────│
//        the server can never              │◀─── message ──────│   without being asked!
//        speak first                       │──── close ───────▶│
//
//  USE IT FOR    chat, games, live positions, editing together
//  NOT FOR       loading a page or saving a form. HTTP is simpler there.

import { createServer } from "node:http";
import { WebSocketServer } from "ws"; // the most used WebSocket library for servers

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── 1. The server ─────────────────────────────────────────────

// WebSockets start as an HTTP request, so they share the port with your API.
const http = createServer((request, response) => response.end("This is the HTTP side"));

const wss = new WebSocketServer({
  server: http,
  maxPayload: 16 * 1024, // refuse messages above 16 KB. Why: protects your memory.
});

// ── 2. A small protocol ───────────────────────────────────────

// A socket only carries text or bytes. Agree on a format, and give each message a type.
//
//    client → server    { type: "join", name }       { type: "say", text }
//    server → client    { type: "said", from, text }  { type: "error", message }

const send = (socket, data) => {
  // A socket may be closing already. Sending into it would be an error.
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(data));
};

// Broadcast: to everybody who is connected.
const broadcast = (data) => {
  for (const socket of wss.clients) send(socket, data); // wss.clients is a Set (lesson 13)
};

// One function per message type. Why: no endless if / else, and new types are easy to add.
const handlers = {
  join(socket, { name }) {
    if (typeof name !== "string" || !name.trim()) return send(socket, { type: "error", message: "name is required" });
    socket.name = name.trim(); // we can remember things on the socket itself
    broadcast({ type: "said", from: "server", text: `${socket.name} joined` });
  },
  say(socket, { text }) {
    if (!socket.name) return send(socket, { type: "error", message: "join first" });
    broadcast({ type: "said", from: socket.name, text: String(text).slice(0, 500) });
  },
};

// ── 3. The life of a connection ───────────────────────────────

wss.on("connection", (socket) => {
  socket.isAlive = true; // for the heartbeat below

  socket.on("message", (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString()); // raw is a Buffer of bytes
    } catch {
      return send(socket, { type: "error", message: "not JSON" }); // never let it crash the server
    }
    // Object.hasOwn: only our own handlers, not built-in names such as "constructor".
    if (!Object.hasOwn(handlers, message?.type)) return send(socket, { type: "error", message: "unknown type" });
    handlers[message.type](socket, message);
  });

  socket.on("pong", () => { socket.isAlive = true; }); // the answer to our ping
  socket.on("close", () => { if (socket.name) broadcast({ type: "said", from: "server", text: `${socket.name} left` }); });
  socket.on("error", () => {}); // "close" follows by itself
});

// ── 4. Heartbeat: find dead connections ───────────────────────

//    A phone enters a tunnel. No goodbye arrives, and the server keeps a ghost.
//
//    every 30 s    ping ──▶    ◀── pong     alive
//                  ping ──▶    (silence)    terminated in the next round
const heartbeat = setInterval(() => {
  for (const socket of wss.clients) {
    if (!socket.isAlive) { socket.terminate(); continue; } // no answer since the last round
    socket.isAlive = false; // pong sets it back to true
    socket.ping();
  }
}, 30_000);

await new Promise((resolve) => http.listen(Number(process.env.PORT ?? 3000), resolve));
const url = `ws://localhost:${http.address().port}`; // ws:// like http://, wss:// like https://

// ── 5. The client ─────────────────────────────────────────────

// WebSocket is built into browsers and Bun. This code runs in a web page unchanged.
function connect(name) {
  const socket = new WebSocket(url);
  socket.onopen = () => socket.send(JSON.stringify({ type: "join", name }));
  socket.onmessage = (event) => {
    const { type, from, text, message } = JSON.parse(event.data);
    console.log(`   [${name}'s screen] ${type === "error" ? `error: ${message}` : `${from}: ${text}`}`);
  };
  return socket;
}

console.log("Asha connects");
const asha = connect("Asha");
await wait(60);

console.log("Ravi connects, and Asha sees it without asking");
const ravi = connect("Ravi");
await wait(60);

console.log("Asha writes, both receive it");
asha.send(JSON.stringify({ type: "say", text: "Hello!" }));
await wait(60);

console.log("Ravi sends nonsense, the server survives");
ravi.send("not json at all");
await wait(60);

console.log("Ravi leaves");
ravi.close();
await wait(60);

// ── 6. Closing time ───────────────────────────────────────────

clearInterval(heartbeat); // or the program never ends (lesson 15)
asha.close();
await wait(30);
wss.close();
http.close();

// ── RECONNECTING ──────────────────────────────────────────────
//
// Browsers do not reconnect by themselves. A client does this in "onclose":
//    wait 1 s, 2 s, 4 s ... at most 30 s, plus a random bit      (lesson 18: backoff)
// Why random: after a restart, 10,000 clients must not come back in the same second.
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    send() before "open"          error: the line is not ready yet
//    trusting { from: "admin" }    the server decides who somebody is
//    no maxPayload, no heartbeat   memory fills up slowly
//
//  NEXT  Open exercise.js in this folder.
