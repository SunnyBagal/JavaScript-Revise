// ══════════════════════════════════════════════════════════════
//  SOLUTION 30 · REDIS
//  Run: bun advanced/30-redis/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     SET with expiry, INCR, hashes, sorted sets, caching
//  USES AGAIN   closures (11), Date (14), sharing requests (17), Hono middleware (25)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d
import { Hono } from "hono";
import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL ?? "redis://localhost:6379", socket: { connectTimeout: 3000, reconnectStrategy: false } });
redis.on("error", () => {});
await redis.connect();
const key = (name) => `exercise30:${name}`; // use this for every key
for await (const keys of redis.scanIterator({ MATCH: key("*") })) if (keys.length) await redis.del(keys);

// 1. cached(name, seconds, load): return the value from Redis, or call load(), store the
//    result as JSON with an expiry, and return it. null is a valid value too:
//    load() must not run again only because it returned null.
async function cached(name, seconds, load) {
  const text = await redis.get(key(name));
  if (text !== null) return JSON.parse(text); // the text "null" is a hit, a missing key is not

  const value = await load();
  await redis.set(key(name), JSON.stringify(value), { expiration: { type: "EX", value: seconds } });
  return value;
}

// 2. Login codes. createCode stores a code for an email, for 60 seconds.
//    useCode returns true when the code is right, and each code works only ONCE,
//    even when two requests arrive together. Hint: redis.getDel reads and deletes
//    in one atomic step. (A wrong try may use up the code. That is safer anyway.)
async function createCode(email, code) {
  await redis.set(key(`code:${email}`), code, { expiration: { type: "EX", value: 60 } });
}
async function useCode(email, code) {
  return (await redis.getDel(key(`code:${email}`))) === code; // only one request gets it
}

// 3. A leaderboard.
//      addPoints(player, points)   add to the player's score
//      top(count)                  [{ rank: 1, player: "asha", points: 30 }], best first
async function addPoints(player, points) {
  await redis.zIncrBy(key("board"), points, player); // creates the player if needed
}
async function top(count) {
  const entries = await redis.zRangeWithScores(key("board"), 0, count - 1, { REV: true });
  return entries.map(({ value, score }, index) => ({ rank: index + 1, player: value, points: score }));
}

// 4. A rate limiter as Hono middleware: at most `max` requests per `seconds` for each
//    value of the header "x-user". Above that: 429 { error: "Too many requests" }.
//    INCR a key per user and time window. On the first request, set its expiry.
//    Hint: window = Math.floor(Date.now() / 1000 / seconds)
//    Why in Redis and not in a Map: with 3 servers, all 3 share one count.
function rateLimit(max, seconds) {
  return async (c, next) => {
    const window = Math.floor(Date.now() / 1000 / seconds); // same number during one window
    const counter = key(`limit:${c.req.header("x-user")}:${window}`);

    // multi sends both commands as one unit, so no counter can stay for ever.
    const [count] = await redis.multi().incr(counter).expire(counter, seconds).exec();

    if (count > max) return c.json({ error: "Too many requests" }, 429);
    await next();
  };
}

// ── Checks: do not change anything below ──────────────────────
check("1. cached, also for null", async () => { let loads = 0; const load = async () => { loads++; return { n: 1 }; }; const a = await cached("a", 30, load); const b = await cached("a", 30, load); let nulls = 0; await cached("z", 30, async () => { nulls++; return null; }); await cached("z", 30, async () => { nulls++; return null; }); return [a, b, loads, nulls, (await redis.ttl(key("a"))) > 0]; }, [{ n: 1 }, { n: 1 }, 1, 1, true]);
check("2. a code works once", async () => { await createCode("a@b.c", "123"); const both = await Promise.all([useCode("a@b.c", "123"), useCode("a@b.c", "123")]); await createCode("a@b.c", "456"); return [both.filter(Boolean).length, await useCode("a@b.c", "000"), await useCode("nobody", "123")]; }, [1, false, false]);
check("3. leaderboard", async () => { await addPoints("asha", 10); await addPoints("ravi", 25); await addPoints("asha", 20); await addPoints("meera", 5); return top(2); }, [{ rank: 1, player: "asha", points: 30 }, { rank: 2, player: "ravi", points: 25 }]);
check("4. rate limit per user", async () => { const app = new Hono(); app.use(rateLimit(2, 3600)); app.get("/", (c) => c.text("ok")); const get = async (user) => (await app.request("/", { headers: { "x-user": user } })).status; return [await get("asha"), await get("asha"), await get("asha"), await get("ravi")]; }, [200, 200, 429, 200]);
