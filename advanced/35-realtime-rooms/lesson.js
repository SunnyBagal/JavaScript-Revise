// ══════════════════════════════════════════════════════════════
//  LESSON 35 · REALTIME ROOMS ON MANY SERVERS
//  First: docker compose up -d
//  Run:   bun advanced/35-realtime-rooms/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   One server knows only its own sockets. Redis connects the servers.
//
//  PICTURE
//
//      Asha ══ws══ server A ──┐                 ┌── server B ══ws══ Ravi
//                             │                 │
//                 "hi" ───────┴──▶  REDIS  ─────┴──▶ "hi"
//                                  pub/sub
//
//      Without Redis, Ravi would never see what Asha writes.
//
//  NEW   Bun has WebSockets built in, with rooms ("topics") written in native code.
//        No library needed. The ideas from lesson 34 stay the same.

import { createClient } from "redis";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const publisher = createClient({
  url: process.env.REDIS_URL ?? "redis://localhost:6379",
  socket: { connectTimeout: 3000, reconnectStrategy: false },
});
publisher.on("error", () => {});
try {
  await publisher.connect();
} catch {
  console.log("Redis does not answer. Start it with: docker compose up -d");
  process.exit(1);
}

// ── 1. Who is connecting? ─────────────────────────────────────

// Check people BEFORE the line opens, while it still is an HTTP request. That way you
// can answer with a normal 401. Here: tickets, in a real app the session cookie of
// lesson 32, which the browser sends along by itself.
const tickets = new Map([["ticket-a", "Asha"], ["ticket-r", "Ravi"]]);
const allowedOrigins = new Set(["http://localhost:3000"]);

async function startServer(name) {
  const channel = "lesson35:rooms"; // one Redis channel for all rooms

  const server = Bun.serve({
    port: 0, // any free port, because we start two servers

    // ── 2. The upgrade ────────────────────────────────────────
    fetch(request, server) {
      const url = new URL(request.url);
      const user = tickets.get(url.searchParams.get("ticket"));
      const room = url.pathname.match(/^\/rooms\/([a-z0-9-]{1,30})$/)?.[1]; // strict names only

      // Browsers always send the origin. CORS does not protect WebSockets, so any web
      // page could open one with your user's cookies. Check it yourself.
      const origin = request.headers.get("origin");
      if (origin && !allowedOrigins.has(origin)) return new Response("Wrong origin", { status: 403 });
      if (!user) return new Response("Who are you?", { status: 401 });
      if (!room) return new Response("No such room", { status: 404 });

      // data sticks to the socket. Everything we know about the person goes in there.
      if (server.upgrade(request, { data: { user, room } })) return; // no Response: the line is open
      return new Response("Please connect with a WebSocket", { status: 426 });
    },

    // ── 3. The events ─────────────────────────────────────────
    websocket: {
      maxPayloadLength: 16 * 1024, // the same protections as in lesson 34
      idleTimeout: 60, // seconds. Bun pings and closes dead lines by itself.

      open(socket) {
        socket.subscribe(socket.data.room); // join the topic. Leaving happens on close.
      },
      message(socket, text) {
        // Do not send to the room directly. Tell Redis, and every server, this one
        // included, passes it on to its own people.
        const { user, room } = socket.data; // from OUR data, never from the message
        publisher.publish(channel, JSON.stringify({ room, from: user, text: String(text).slice(0, 500), via: name }));
      },
    },
  });

  // ── 4. From Redis to the sockets ────────────────────────────
  const subscriber = publisher.duplicate(); // its own connection (lesson 31)
  subscriber.on("error", () => {});
  await subscriber.connect();
  await subscriber.subscribe(channel, (json) => {
    const { room } = JSON.parse(json);
    server.publish(room, json); // to every socket in this room on this server
  });

  return {
    port: server.port,
    stop: async () => { await subscriber.close(); await server.stop(true); }, // true = close open sockets too
  };
}

// ── 5. Two servers, two people ────────────────────────────────

const serverA = await startServer("A");
const serverB = await startServer("B");

function join(server, ticket, room, name) {
  const socket = new WebSocket(`ws://localhost:${server.port}/rooms/${room}?ticket=${ticket}`);
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    console.log(`   [${name}'s screen] ${message.from}: ${message.text}   (sent through server ${message.via})`);
  };
  return new Promise((resolve) => { socket.onopen = () => resolve(socket); });
}

const asha = await join(serverA, "ticket-a", "js", "Asha");
const ravi = await join(serverB, "ticket-r", "js", "Ravi");
const elsewhere = await join(serverB, "ticket-r", "music", "Ravi, other room");

console.log("Asha is on server A, Ravi on server B:");
asha.send("Can you hear me?");
await wait(60);
ravi.send("Loud and clear");
await wait(60);
console.log("The room called music stayed silent.");

const refused = await fetch(`http://localhost:${serverA.port}/rooms/js`);
console.log(`Without a ticket: ${refused.status} ${await refused.text()}`);

for (const socket of [asha, ravi, elsewhere]) socket.close();
await wait(20);
await serverA.stop();
await serverB.stop();
await publisher.close();

// ── PUB/SUB FORGETS ───────────────────────────────────────────
//
//    Somebody who was offline has missed the messages. So:
//      1. save the message in a database first
//      2. then publish it
//      3. a client that connects again says "my last id was 42", and gets the rest
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    one Map of all sockets        works until you start a second server
//    a token in the address        ends up in log files. Fine only for tickets that
//                                  work once and expire after seconds. Cookies are better.
//    publish, but never save       reload the page, and the chat is empty
//
//  NEXT  Open exercise.js in this folder.
