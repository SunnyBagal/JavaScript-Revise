// ══════════════════════════════════════════════════════════════
//  LESSON 39 · READY FOR PRODUCTION
//  Run: bun advanced/39-production/lesson.js      then press Ctrl + C and watch
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Works on my laptop is half of the job. The other half is this lesson.
//
//  PICTURE   What stands between the internet and your route
//
//      request ─▶ size limit ─▶ request id + log ─▶ security headers ─▶ rate limit
//                                                                          │
//      answer  ◀─ error handler ◀─ timeout ◀──────────────── your route ◀──┘

import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit"; // refuses huge bodies
import { etag } from "hono/etag"; // "you already have the newest version"
import { requestId } from "hono/request-id"; // an id for each request
import { secureHeaders } from "hono/secure-headers"; // tells browsers to be careful
import { timeout } from "hono/timeout"; // gives up after a while
import pino from "pino"; // very fast logging, in JSON
import * as z from "zod";

// ── 1. Settings, checked at the start ─────────────────────────

// Why: a missing setting stops the program now, and not tonight at three o'clock.
const config = z
  .object({
    PORT: z.coerce.number().int().default(3000),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  })
  .parse(process.env);

// ── 2. Logs that a machine can search ─────────────────────────

//    console.log   User 7 bought pen
//    pino          {"level":30,"userId":7,"item":"pen","msg":"bought"}
//                  now you can ask: all errors of user 7, yesterday
const log = pino({
  level: config.LOG_LEVEL,
  // These fields never reach the log file, wherever they appear.
  redact: ["password", "*.password", "headers.authorization", "headers.cookie"],
});

log.info({ user: { email: "asha@mail.com", password: "secret" } }, "redaction demo"); // [Redacted]

// ── 3. The layers ─────────────────────────────────────────────

const app = new Hono();

app.use(requestId()); // c.get("requestId"), and the header x-request-id

app.use(async (c, next) => {
  const start = performance.now();
  await next();
  log.info(
    { requestId: c.get("requestId"), method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - start) },
    "request",
  );
});

app.use(secureHeaders({ contentSecurityPolicy: { defaultSrc: ["'self'"] } }));
//    content-security-policy     scripts only from our own address. Stops most XSS.
//    strict-transport-security   always https from now on
//    x-content-type-options      do not guess file types
//    x-frame-options             nobody may put our page into theirs

app.use(bodyLimit({ maxSize: 100 * 1024 })); // 100 KB, then 413
app.use("/api/*", timeout(5_000)); // no request may take longer than 5 s, then 504

// ── 4. Health checks ──────────────────────────────────────────

let ready = true;

// "Am I alive?" If this fails, the platform restarts the program.
app.get("/health/live", (c) => c.text("ok"));

// "Should I get visitors?" Check the database here. If it fails, no new requests come.
app.get("/health/ready", (c) => (ready ? c.text("ok") : c.text("shutting down", 503)));

// ── 5. Caching in the browser ─────────────────────────────────

//    first time    200 + data + etag "abc"
//    next time     "I have abc" ─▶ 304, no data            saves time and traffic
app.get("/api/products", etag(), (c) => {
  c.header("cache-control", "private, max-age=10"); // do not even ask again for 10 seconds
  return c.json([{ id: 1, name: "Pen" }]);
});

// ── 6. A circuit breaker ──────────────────────────────────────

//    CLOSED   everything goes through     ── 3 failures ──▶   OPEN   refuse at once
//       ▲                                                       │ after a pause
//       └────── one test call works ──── HALF OPEN ◀────────────┘
//
// Why: when a service is down, waiting for it on every request takes you down too.
function circuitBreaker(call, { failures = 3, pause = 10_000 } = {}) {
  let count = 0;
  let openUntil = 0;
  return async (...args) => {
    if (Date.now() < openUntil) throw new Error("Circuit is open"); // fail fast
    try {
      const result = await call(...args);
      count = 0; // healthy again
      return result;
    } catch (error) {
      count++;
      if (count >= failures) openUntil = Date.now() + pause;
      throw error;
    }
  };
}

let calls = 0;
const weather = circuitBreaker(async () => { calls++; throw new Error("weather service is down"); });
for (let n = 0; n < 6; n++) await weather().catch(() => {});
log.info({ asked: 6, reallyCalled: calls }, "circuit breaker"); // 6 and 3

// ── 7. Errors ─────────────────────────────────────────────────

app.onError((error, c) => {
  const status = error.status ?? 500;
  if (status >= 500) log.error({ err: error, requestId: c.get("requestId") }, "request failed"); // with stack trace
  return c.json({ error: status >= 500 ? "Something went wrong" : error.message, requestId: c.get("requestId") }, status);
});

// ── 8. Start, and stop politely ───────────────────────────────

const server = Bun.serve({ port: config.PORT, fetch: app.fetch, maxRequestBodySize: 1024 * 1024 });
log.info({ url: server.url.href }, "listening");

// A new version is deployed: the platform sends SIGTERM and waits about 30 seconds.
//    1. say "not ready", so no new visitors come
//    2. finish the requests that are running
//    3. close database, Redis and workers
//    4. leave with exit code 0
async function shutdown(signal) {
  if (!ready) return; // pressed twice
  ready = false;
  log.info({ signal }, "shutting down");

  setTimeout(() => process.exit(1), 10_000).unref(); // an emergency exit, if something hangs
  await server.stop(); // no new connections, wait for the running ones
  // await sql.end(); await redis.close(); await worker.close();
  log.info("goodbye");
  process.exit(0);
}
process.on("SIGTERM", () => shutdown("SIGTERM")); // from the platform, for example Docker
process.on("SIGINT", () => shutdown("SIGINT")); // from you: Ctrl + C

// ── 9. Try it ─────────────────────────────────────────────────

const first = await fetch(`${server.url}api/products`);
const again = await fetch(`${server.url}api/products`, { headers: { "if-none-match": first.headers.get("etag") } });
console.log(`\nfirst ${first.status}, again ${again.status}`); // 200, then 304
console.log("csp:", first.headers.get("content-security-policy"));
console.log("\nPress Ctrl + C to see the polite shutdown.");

// ── 10. The Bun compiler ──────────────────────────────────────
//
//    One file that contains your code, all libraries and Bun itself:
//
//      bun build --compile --minify advanced/39-production/lesson.js --outfile playground/server
//      ./playground/server
//
//    Copy it to a server and start it. Nothing has to be installed there.
//    For another system add for example: --target=bun-linux-x64
//
//    Or with Docker, in a file called Dockerfile:
//
//      FROM oven/bun:1
//      WORKDIR /app
//      COPY package.json bun.lock ./
//      RUN bun install --frozen-lockfile --production     exactly the versions of bun.lock
//      COPY . .
//      USER bun                                           not as root
//      CMD ["bun", "server.js"]
//
// ── BEFORE YOU GO LIVE ────────────────────────────────────────
//
//    □ https, and secure cookies            □ bun audit shows nothing serious
//    □ rate limits on login and sign-up     □ backups, and you tried to restore one
//    □ secrets only in the environment      □ an alarm when errors go up
//    □ indexes for slow queries             □ OpenTelemetry, to follow a request
//                                             through several services
//
//  NEXT  Open exercise.js in this folder.
