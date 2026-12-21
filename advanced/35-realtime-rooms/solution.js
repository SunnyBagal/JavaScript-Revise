// ══════════════════════════════════════════════════════════════
//  SOLUTION 35 · REALTIME ROOMS ON MANY SERVERS
//  Run: bun advanced/35-realtime-rooms/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     Bun WebSockets, topics, upgrade checks, scaling with Redis
//  USES AGAIN   regex (14), lists and expiry (30), pub/sub (31), protocols (34)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d
import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379", socket: { connectTimeout: 3000, reconnectStrategy: false } });
redis.on("error", () => {});
await redis.connect();
const key = (name) => `exercise35:${name}`;
for await (const keys of redis.scanIterator({ MATCH: key("*") })) if (keys.length) await redis.del(keys);

// 1. Keep the last `max` messages of a room in a Redis list, so newcomers can read them.
//      remember(room, message, max)   rPush the message as JSON, then lTrim(key, -max, -1)
//      history(room)                  all stored messages, oldest first. lRange(key, 0, -1)
async function remember(room, message, max = 50) {
  await redis
    .multi() // both commands as one step
    .rPush(key(`history:${room}`), JSON.stringify(message))
    .lTrim(key(`history:${room}`), -max, -1) // keep only the newest ones
    .exec();
}
async function history(room) {
  const items = await redis.lRange(key(`history:${room}`), 0, -1);
  return items.map((item) => JSON.parse(item)); // not map(JSON.parse): map passes extra arguments
}

// 2. Read room and user from an address like /rooms/js?user=asha
//    Return { room, user }, or null when something is wrong.
//    Both have 1 to 20 characters: small letters, digits and "-".
function parseAddress(address) {
  const url = new URL(address);
  const name = /^[a-z0-9-]{1,20}$/;
  const room = url.pathname.match(/^\/rooms\/([^/]+)$/)?.[1];
  const user = url.searchParams.get("user");
  return name.test(room ?? "") && name.test(user ?? "") ? { room, user } : null;
}

// 3. Start a server. Two of them have to work together through Redis.
//      a bad address         → 400, no upgrade
//      a new socket          → joins its room, and gets { type: "history", messages }
//      a text from a socket  → remember { from, text } for the room, then everybody in the
//                              room, on ALL servers, gets { type: "said", from, text }
async function startServer() {
  const channel = key("channel");
  let subscriber;

  const server = Bun.serve({
    port: 0,
    fetch(request, server) {
      const address = parseAddress(request.url);
      if (!address) return new Response("Bad address", { status: 400 });
      if (server.upgrade(request, { data: address })) return;
      return new Response("Please use a WebSocket", { status: 426 });
    },
    websocket: {
      async open(socket) {
        socket.subscribe(socket.data.room); // first join, then read: nothing falls in between
        socket.send(JSON.stringify({ type: "history", messages: await history(socket.data.room) }));
      },
      async message(socket, text) {
        const { room, user } = socket.data;
        const message = { from: user, text: String(text) };
        await remember(room, message); // save first, then tell
        await redis.publish(channel, JSON.stringify({ room, message }));
      },
    },
  });

  // Connect the subscriber, and pass on what arrives to the sockets of this server.
  subscriber = redis.duplicate();
  subscriber.on("error", () => {});
  await subscriber.connect();
  await subscriber.subscribe(channel, (json) => {
    const { room, message } = JSON.parse(json);
    server.publish(room, JSON.stringify({ type: "said", ...message }));
  });

  return { port: server.port, stop: async () => { await subscriber?.close(); await server.stop(true); } };
}

// ── Checks: do not change anything below ──────────────────────
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const one = await startServer();
const two = await startServer();
const join = async (server, room, user) => {
  const socket = new WebSocket(`ws://localhost:${server.port}/rooms/${room}?user=${user}`);
  const got = [];
  socket.onmessage = (event) => got.push(JSON.parse(event.data));
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error("could not connect")); });
  await wait(40);
  return { got, say: async (text) => { socket.send(text); await wait(50); } };
};

check("1. only the newest messages stay", async () => { for (const n of [1, 2, 3, 4]) await remember("test", { n }, 3); return history("test"); }, [{ n: 2 }, { n: 3 }, { n: 4 }]);
check("2. addresses", () => ["/rooms/js?user=asha", "/rooms/JS?user=asha", "/rooms/js", "/x"].map((path) => parseAddress(`http://a.b${path}`)), [{ room: "js", user: "asha" }, null, null, null]);
check("3a. a bad address is a 400", async () => (await fetch(`http://localhost:${one.port}/rooms/js`)).status, 400);
check("3b. across two servers, only in the same room", async () => { const asha = await join(one, "js", "asha"); const ravi = await join(two, "js", "ravi"); const zoya = await join(two, "go", "zoya"); await asha.say("hello"); await ravi.say("hey"); return [asha.got, ravi.got.length, zoya.got]; }, [[{ type: "history", messages: [] }, { type: "said", from: "asha", text: "hello" }, { type: "said", from: "ravi", text: "hey" }], 3, [{ type: "history", messages: [] }]]);
check("3c. newcomers see the history", async () => (await join(one, "js", "meera")).got, [{ type: "history", messages: [{ from: "asha", text: "hello" }, { from: "ravi", text: "hey" }] }]);
