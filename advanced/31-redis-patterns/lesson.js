// ══════════════════════════════════════════════════════════════
//  LESSON 31 · REDIS PATTERNS
//  First: docker compose up -d
//  Run:   bun advanced/31-redis-patterns/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   With Redis, several programs can talk, take turns and share work.
//
//  PICTURE
//
//      PUB/SUB   a radio                     STREAM   a notebook
//
//      publisher ──┬──▶ listening now        writer ──▶ │ 1 │ 2 │ 3 │ 4 │
//                  ├──▶ listening now                             ▲
//                  ╳    was asleep: missed   reader comes back ───┘ goes on at 3

import { createClient } from "redis";

const redis = createClient({
  url: process.env.REDIS_URL ?? "redis://localhost:6379",
  socket: { connectTimeout: 3000, reconnectStrategy: false },
});
redis.on("error", () => {});
try {
  await redis.connect();
} catch {
  console.log("Redis does not answer. Start it with: docker compose up -d");
  process.exit(1);
}
const key = (name) => `lesson31:${name}`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
for await (const keys of redis.scanIterator({ MATCH: key("*") })) if (keys.length) await redis.del(keys);

// ── 1. Pub/sub: tell everybody who is listening ───────────────

console.log("1. Pub/sub");

// A connection that subscribes can do nothing else, so it needs its own.
const listener = redis.duplicate();
listener.on("error", () => {});
await listener.connect();
await listener.subscribe(key("news"), (message) => console.log("   heard:", message));

await redis.publish(key("news"), "server 2 is up"); // returns how many were listening
await wait(20); // give the message a moment to arrive
// Why: a chat on several servers sends its messages this way (lesson 35).

// ── 2. Streams: nothing gets lost ─────────────────────────────

console.log("\n2. Streams");

// XADD appends an entry. "*" lets Redis make the id from the current time.
await redis.xAdd(key("orders"), "*", { item: "pen" });
await redis.xAdd(key("orders"), "*", { item: "bag" });

// A consumer group shares the work: each entry goes to ONE worker of the group.
await redis.xGroupCreate(key("orders"), "packers", "0"); // "0" = from the very beginning

for (const worker of ["worker-a", "worker-b"]) {
  // ">" means: entries nobody in the group has received yet
  const [stream] = await redis.xReadGroup("packers", worker, { key: key("orders"), id: ">" }, { COUNT: 1 });
  const [entry] = stream.messages;
  console.log(`   ${worker} packs ${entry.message.item}`);

  // XACK = "done". Without it, the entry stays on the pending list, and another
  // worker can take over when this one has crashed.
  await redis.xAck(key("orders"), "packers", entry.id);
}

// ── 3. A lock: only one at a time ─────────────────────────────

console.log("\n3. Lock");

//    server 1   SET lock x NX  ─▶ OK      does the job
//    server 2   SET lock y NX  ─▶ null    somebody else is on it
//
// NX = only when the key does not exist.   PX = expires after so many ms.
// Why the expiry: if the owner crashes, the lock opens by itself.
async function withLock(name, ttl, job) {
  const token = crypto.randomUUID(); // proves that the lock is ours
  const got = await redis.set(key(name), token, { condition: "NX", expiration: { type: "PX", value: ttl } });
  if (got !== "OK") return "skipped";

  try {
    return await job();
  } finally {
    // Delete it only if it is still ours. It may have expired and belong to someone
    // else by now. Check and delete must be ONE step, so it is a small Lua script,
    // which Redis runs without any interruption.
    await redis.eval(
      `if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) end return 0`,
      { keys: [key(name)], arguments: [token] },
    );
  }
}

const report = async () => { await wait(30); return "report sent"; };
console.log("  ", await Promise.all([withLock("daily", 1000, report), withLock("daily", 1000, report)]));
// [ 'report sent', 'skipped' ]

// ── 4. A sliding window rate limiter ──────────────────────────

console.log("\n4. Sliding window");

//    fixed window     10:00:59 ●●●●● │ 10:01:00 ●●●●●     10 in 2 seconds, allowed!
//    sliding window   always looks back exactly one minute, so that trick fails
//
// A sorted set holds one entry per request, and its score is the time.
async function allow(user, max, windowMs) {
  const now = Date.now();
  const name = key(`limit:${user}`);
  const [, , count] = await redis
    .multi() // all of these run as one block
    .zRemRangeByScore(name, 0, now - windowMs) // 1. forget what is too old
    .zAdd(name, { score: now, value: crypto.randomUUID() }) // 2. write down this request
    .zCard(name) // 3. how many are left in the window?
    .pExpire(name, windowMs) // 4. clean up when the user stays away
    .exec();
  return count <= max;
}

const answers = [];
for (let n = 0; n < 4; n++) answers.push(await allow("asha", 3, 200));
await wait(250); // the window moves on
answers.push(await allow("asha", 3, 200));
console.log("  ", answers); // true true true false true

// ── 5. Many commands, one trip ────────────────────────────────

console.log("\n5. Pipelining");

// Commands that are started together travel together.
const time = async (label, work) => {
  const start = performance.now();
  await work();
  console.log(`   ${label}: ${(performance.now() - start).toFixed(1)} ms`);
};
await time("200 one by one ", async () => { for (let n = 0; n < 200; n++) await redis.incr(key("n")); });
await time("200 together   ", () => Promise.all(Array.from({ length: 200 }, () => redis.incr(key("n")))));

for await (const keys of redis.scanIterator({ MATCH: key("*") })) if (keys.length) await redis.del(keys);
await listener.close();
await redis.close();

// ── WHICH ONE? ────────────────────────────────────────────────
//
//    live updates, missing one is fine       pub/sub
//    work that has to be done                streams, or BullMQ (lesson 37)
//    "only one server may do this"           lock with NX and an expiry
//    "check, then change" in one step        MULTI, or a Lua script
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    get, then set                 another program slips in between. Use INCR, NX, Lua.
//    a lock without expiry         one crash, and the job never runs again
//    a lock around money           still use a database transaction for that (lesson 27)
//
//  NEXT  Open exercise.js in this folder.
