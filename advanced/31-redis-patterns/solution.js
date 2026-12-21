// ══════════════════════════════════════════════════════════════
//  SOLUTION 31 · REDIS PATTERNS
//  Run: bun advanced/31-redis-patterns/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     pub/sub, streams, locks, atomic scripts
//  USES AGAIN   wait and closures (11, 15), events (21), sorted sets and caching (30)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d
import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379", socket: { connectTimeout: 3000, reconnectStrategy: false } });
redis.on("error", () => {});
await redis.connect();
const key = (name) => `exercise31:${name}`; // use this for every key and channel
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
for await (const keys of redis.scanIterator({ MATCH: key("*") })) if (keys.length) await redis.del(keys);

// 1. An event bus between programs.
//      publish(channel, data)            send any object
//      subscribe(channel, handler)       handler gets the object back.
//                                        Returns an async stop function.
//    Remember: the subscriber needs its own connection.
async function publish(channel, data) {
  await redis.publish(key(channel), JSON.stringify(data)); // only text can travel
}
async function subscribe(channel, handler) {
  const listener = redis.duplicate();
  listener.on("error", () => {});
  await listener.connect();
  await listener.subscribe(key(channel), (text) => handler(JSON.parse(text)));
  return () => listener.close(); // closing the connection also ends the subscription
}

// 2. acquire(name, ms) returns a token, or null when the lock is taken.
//    release(name, token) opens the lock only when the token is the right one,
//    and returns true or false. Use the Lua script from the lesson.
async function acquire(name, ms) {
  const token = crypto.randomUUID();
  const answer = await redis.set(key(name), token, { condition: "NX", expiration: { type: "PX", value: ms } });
  return answer === "OK" ? token : null;
}
async function release(name, token) {
  const deleted = await redis.eval(
    `if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) end return 0`,
    { keys: [key(name)], arguments: [token] },
  );
  return deleted === 1;
}

// 3. A popular cache entry expires, and 50 requests miss it at the same moment.
//    Only ONE of them may call load(). The others wait briefly and read the cache again.
//    ("cache stampede"). Use acquire and release. The value never is null.
async function cachedOnce(name, load) {
  while (true) {
    const text = await redis.get(key(name));
    if (text !== null) return JSON.parse(text);

    const token = await acquire(`${name}:lock`, 2000);
    if (token) {
      try {
        // Look again: someone may have filled the cache just before we got the lock.
        const again = await redis.get(key(name));
        if (again !== null) return JSON.parse(again);

        const value = await load();
        await redis.set(key(name), JSON.stringify(value), { expiration: { type: "EX", value: 30 } });
        return value;
      } finally {
        await release(`${name}:lock`, token);
      }
    }
    await wait(10); // somebody is loading it, try again soon
  }
}

// 4. A delayed queue in a sorted set. The score is the time at which a job is due.
//      later(job, ms)   due in `ms` milliseconds. job is a text.
//      due()            take out all jobs that are due and return them, oldest first
//    No job may be handed out twice, even when two workers call due() together.
//    Hint: zRem returns 1 only for the worker that really removed it.
async function later(job, ms) {
  await redis.zAdd(key("later"), { score: Date.now() + ms, value: job });
}
async function due() {
  const candidates = await redis.zRangeByScore(key("later"), 0, Date.now());
  const removed = await Promise.all(candidates.map((job) => redis.zRem(key("later"), job)));
  return candidates.filter((_, index) => removed[index] === 1); // only what we won
}

// ── Checks: do not change anything below ──────────────────────
check("1. events arrive as objects, until you stop", async () => { const heard = []; const stop = await subscribe("chat", (data) => heard.push(data)); await publish("chat", { from: "asha" }); await wait(50); await stop(); await publish("chat", { from: "late" }); await wait(30); return heard; }, [{ from: "asha" }]);
check("2. one owner, and only the owner can open", async () => { const token = await acquire("door", 2000); const second = await acquire("door", 2000); const wrong = await release("door", "guess"); const right = await release("door", token); return [typeof token, second, wrong, right, typeof (await acquire("door", 50))]; }, ["string", null, false, true, "string"]);
check("2b. a lock opens by itself after a crash", async () => { const first = await acquire("crash", 40); await wait(80); return [typeof first, typeof (await acquire("crash", 40))]; }, ["string", "string"]);
check("3. 50 requests, one load", async () => { let loads = 0; const load = async () => { loads++; await wait(60); return { hot: true }; }; const all = await Promise.all(Array.from({ length: 50 }, () => cachedOnce("hot", load))); return [loads, all.length, all[49]]; }, [1, 50, { hot: true }]);
check("4. delayed jobs, handed out once", async () => { await later("b", 40); await later("a", 5); await later("c", 60_000); const early = await due(); await wait(90); const [one, two] = await Promise.all([due(), due()]); return [early, [...one, ...two].toSorted()]; }, [[], ["a", "b"]]);
