// ══════════════════════════════════════════════════════════════
//  LESSON 30 · REDIS
//  First: docker compose up -d
//  Run:   bun advanced/30-redis/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Redis is a Map (lesson 13) that lives in its own server, in memory,
//                shared by all your programs.
//
//  PICTURE
//
//      app 1 ──┐                 ┌─────────────────────────────┐
//      app 2 ──┼──▶ port 6379 ──▶│ RAM    "user:1"  → {...}    │
//      app 3 ──┘                 │        "views"   → 1042     │
//                                │        "session" → ... ⏱ 60s│
//                                └─────────────────────────────┘
//
//      How long does reading take, roughly?
//        RAM in your program     ▏                     0.0001 ms
//        Redis over the network  ███                   0.5 ms
//        a database query        █████████████████     5 ms and more
//
//  HOW IT WORKS   Redis keeps everything in RAM and runs commands one after another on
//                 a single thread. So every command is atomic: two programs can never
//                 disturb each other in the middle of one.
//                 It can save to disk as well: snapshots (RDB) now and then, or a log
//                 of every write (AOF). Still, treat it as fast storage, and keep the
//                 truth in PostgreSQL.

import { createClient } from "redis"; // the official client, "node-redis"

// ── 1. Connect ────────────────────────────────────────────────

const redis = createClient({
  url: process.env.REDIS_URL ?? "redis://localhost:6379",
  socket: { connectTimeout: 3000, reconnectStrategy: false }, // for lessons: fail at once
});
// In a real server, leave reconnectStrategy out. The client then reconnects by itself.

redis.on("error", () => {}); // without a listener, a lost connection ends the program (lesson 21)
try {
  await redis.connect();
} catch {
  console.log("Redis does not answer. Start it with: docker compose up -d");
  process.exit(1);
}

// Names use ":" like folders. This one keeps lesson 30 apart from everything else.
const key = (name) => `lesson30:${name}`;

// ── 2. Strings, numbers and expiry ────────────────────────────

console.log("1. Strings");

await redis.set(key("greeting"), "hello"); // SET key value
console.log(await redis.get(key("greeting"))); // hello
console.log(await redis.get(key("nothing"))); // null

// Objects have to be turned into text (lesson 07).
await redis.set(key("user:1"), JSON.stringify({ name: "Asha" }));
console.log(JSON.parse(await redis.get(key("user:1"))).name); // Asha

// INCR adds 1 inside Redis. 1,000 visitors at once are all counted.
await redis.del(key("views"));
await redis.incr(key("views"));
console.log(await redis.incr(key("views"))); // 2

// EX = expire after so many seconds. The best feature of Redis.
// Why: codes, sessions and caches clean themselves up.
await redis.set(key("code"), "482913", { expiration: { type: "EX", value: 60 } });
console.log(await redis.ttl(key("code"))); // 60  seconds left to live

// ── 3. The other data types ───────────────────────────────────

console.log("\n2. Hash: an object with fields");
await redis.hSet(key("cart"), { pen: 2, bag: 1 }); // set several fields
await redis.hIncrBy(key("cart"), "pen", 3); // change one field, without reading the rest
console.log({ ...(await redis.hGetAll(key("cart"))) }); // values come back as text

console.log("\n3. List: a queue");
await redis.del(key("queue"));
await redis.rPush(key("queue"), ["email 1", "email 2"]); // add on the right
console.log(await redis.lPop(key("queue"))); // email 1   take from the left: first in, first out

console.log("\n4. Set: unique members");
await redis.sAdd(key("online"), ["asha", "ravi", "asha"]);
console.log(await redis.sCard(key("online")), await redis.sIsMember(key("online"), "ravi")); // 2 1

console.log("\n5. Sorted set: a leaderboard");
await redis.del(key("scores"));
await redis.zAdd(key("scores"), [{ value: "asha", score: 120 }, { value: "ravi", score: 90 }, { value: "meera", score: 150 }]);
await redis.zIncrBy(key("scores"), 70, "ravi"); // 160. It stays sorted by itself.
console.log(await redis.zRangeWithScores(key("scores"), 0, 1, { REV: true })); // top 2
console.log(await redis.zRevRank(key("scores"), "asha")); // 2  place, counted from 0

//    TYPE          USE IT FOR                          MAIN COMMANDS
//    string        cache, counter, session             GET SET INCR
//    hash          object with changing fields         HSET HGETALL HINCRBY
//    list          simple queue, last 10 items         RPUSH LPOP LRANGE
//    set           who is online, unique visitors      SADD SISMEMBER SCARD
//    sorted set    leaderboard, rate limit, schedule   ZADD ZRANGE ZRANK
//    stream        events that must not get lost       XADD XREADGROUP (lesson 31)

// ── 4. Cache-aside: the pattern you will use most ─────────────

console.log("\n6. Caching");

//    request ─▶ in Redis? ──yes──▶ answer (fast)
//                   │ no
//                   ▼
//               database ─▶ store in Redis with a TTL ─▶ answer

async function slowDatabase(id) {
  await new Promise((resolve) => setTimeout(resolve, 80)); // a heavy query
  return { id, name: "Asha", posts: 312 };
}

async function getProfile(id) {
  const cacheKey = key(`profile:${id}`);
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached); // hit

  const profile = await slowDatabase(id); // miss
  await redis.set(cacheKey, JSON.stringify(profile), { expiration: { type: "EX", value: 60 } });
  return profile;
}

await redis.del(key("profile:1"));
for (const attempt of ["miss", "hit"]) {
  const start = performance.now();
  await getProfile(1);
  console.log(`${attempt}: ${(performance.now() - start).toFixed(1)} ms`);
}

// When the profile changes, delete the cached copy. The next reader builds a new one.
//    await db.update(...);  await redis.del(cacheKey);

// ── 5. Tidy up ────────────────────────────────────────────────

// SCAN walks through the keys in small steps. KEYS * would block the whole server.
for await (const keys of redis.scanIterator({ MATCH: key("*") })) {
  if (keys.length > 0) await redis.del(keys);
}
await redis.close();

// ── GOOD TO KNOW ──────────────────────────────────────────────
//
//    look inside    docker compose exec redis redis-cli      then: SCAN 0, TTL key
//    Bun.redis      a client built into Bun, for simple projects
//    ioredis        another popular client. BullMQ uses it in lesson 37.
//    Valkey         a free fork of Redis, supported by AWS and Google. Same commands.
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    no TTL on cache keys      memory fills up, and old data stays for ever
//    KEYS * on a real server   everybody waits
//    Redis as the only copy    of data you cannot afford to lose
//
//  NEXT  Open exercise.js in this folder.
