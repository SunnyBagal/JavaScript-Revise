// ══════════════════════════════════════════════════════════════
//  SOLUTION 34 · WEBSOCKETS
//  Run: bun advanced/34-websockets/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     ws server, message types, broadcast, private messages
//  USES AGAIN   timers (15), Rooms and Map (13), Zod (25), limits (30)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { WebSocketServer } from "ws";
import * as z from "zod";

// Build a chat server with private messages.
//
//    client → server                       server → client
//    { type: "join", name }                { type: "welcome", online: [names, A to Z] }
//                                          to all others: { type: "joined", name }
//    { type: "say", text }                 to all, sender too: { type: "said", from, text }
//    { type: "whisper", to, text }         to that person only: { type: "whispered", from, text }
//    anything wrong                        { type: "error", message }

// 1. A Zod schema for each message. z.discriminatedUnion picks the right one by `type`.
//      name   2 to 20 characters, trimmed        text   1 to 200 characters
const Message = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), name: z.string().trim().min(2).max(20) }),
  z.object({ type: z.literal("say"), text: z.string().min(1).max(200) }),
  z.object({ type: z.literal("whisper"), to: z.string(), text: z.string().min(1).max(200) }),
]);

function startChat(port) {
  const wss = new WebSocketServer({ port, maxPayload: 16 * 1024 });
  const people = new Map(); // name → socket

  // 2. Send an object to one socket, but only when it is open.
  function send(socket, data) {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(data));
  }

  // 3. Send to everybody who has joined. `except` is a socket to leave out (optional).
  function broadcast(data, except) {
    for (const socket of people.values()) {
      if (socket !== except) send(socket, data);
    }
  }

  // 4. React to one valid message. Errors:
  //      "name is taken", "already joined", "join first" (say or whisper before join),
  //      "nobody called X" (whisper to someone who is not there)
  function handle(socket, message) {
    const fail = (text) => send(socket, { type: "error", message: text });

    if (message.type === "join") {
      if (socket.name) return fail("already joined");
      if (people.has(message.name)) return fail("name is taken");
      socket.name = message.name;
      people.set(message.name, socket);
      send(socket, { type: "welcome", online: [...people.keys()].toSorted() });
      return broadcast({ type: "joined", name: message.name }, socket);
    }

    if (!socket.name) return fail("join first"); // everything below needs a name

    if (message.type === "say") return broadcast({ type: "said", from: socket.name, text: message.text });

    const target = people.get(message.to); // only "whisper" is left
    if (!target) return fail(`nobody called ${message.to}`);
    send(target, { type: "whispered", from: socket.name, text: message.text });
  }

  // 5. For each connection:
  //      a message that is no JSON or does not fit the schema → error "invalid message"
  //      more than 5 messages within one second → close the socket with code 1008
  //      on close: remove the person and tell the others { type: "left", name }
  wss.on("connection", (socket) => {
    let recent = []; // times of the last messages: a sliding window (lesson 31)

    socket.on("message", (raw) => {
      const now = Date.now();
      recent = [...recent.filter((time) => now - time < 1000), now];
      if (recent.length > 5) return socket.close(1008, "too many messages"); // 1008 = against the rules

      let data;
      try {
        data = JSON.parse(raw.toString());
      } catch {
        // data stays undefined, and the schema refuses that
      }
      const result = Message.safeParse(data);
      if (!result.success) return send(socket, { type: "error", message: "invalid message" });
      handle(socket, result.data);
    });

    socket.on("close", () => {
      if (!socket.name) return; // never joined, so nobody has to know
      people.delete(socket.name);
      broadcast({ type: "left", name: socket.name });
    });
  });

  return wss;
}

// ── Checks: do not change anything below ──────────────────────
const wss = startChat(0);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function client(name) {
  const socket = new WebSocket(`ws://localhost:${wss.address().port}`);
  const got = [];
  socket.onmessage = (event) => got.push(JSON.parse(event.data));
  const closed = new Promise((resolve) => { socket.onclose = (event) => resolve(event.code); });
  await new Promise((resolve) => { socket.onopen = resolve; });
  const say = async (data) => { socket.send(typeof data === "string" ? data : JSON.stringify(data)); await wait(30); };
  if (name) await say({ type: "join", name });
  return { say, socket, closed, take: () => got.splice(0) };
}
let asha;
let ravi;

check("1. schema", () => [Message.safeParse({ type: "join", name: " Asha " }).data, Message.safeParse({ type: "say", text: "" }).success, Message.safeParse({ type: "hack" }).success], [{ type: "join", name: "Asha" }, false, false]);
check("4a. join: welcome for me, news for the others", async () => { asha = await client("asha"); ravi = await client("ravi"); return [ravi.take(), asha.take().at(-1)]; }, [[{ type: "welcome", online: ["asha", "ravi"] }], { type: "joined", name: "ravi" }]);
check("4b. say and whisper", async () => { await asha.say({ type: "say", text: "hi" }); await asha.say({ type: "whisper", to: "ravi", text: "psst" }); return [asha.take(), ravi.take()]; }, [[{ type: "said", from: "asha", text: "hi" }], [{ type: "said", from: "asha", text: "hi" }, { type: "whispered", from: "asha", text: "psst" }]]);
check("4c. errors", async () => { const guest = await client(); await guest.say({ type: "say", text: "x" }); await guest.say({ type: "join", name: "ravi" }); await asha.say({ type: "whisper", to: "zoya", text: "x" }); return [guest.take().map((m) => m.message), asha.take().map((m) => m.message)]; }, [["join first", "name is taken"], ["nobody called zoya"]]);
check("5a. nonsense does not crash the server", async () => { const guest = await client(); await guest.say("{oops"); await guest.say({ type: "say" }); return guest.take().map((m) => m.message); }, ["invalid message", "invalid message"]);
check("5b. flooding closes the line, and others hear about it", async () => { for (let n = 0; n < 8; n++) ravi.socket.send("{}"); const code = await ravi.closed; await wait(40); return [code, asha.take().at(-1)]; }, [1008, { type: "left", name: "ravi" }]);
