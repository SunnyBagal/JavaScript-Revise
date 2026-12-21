// ══════════════════════════════════════════════════════════════
//  LESSON 41 · CAPSTONE: A LIVE TASK BOARD
//  First: docker compose up -d
//  Run:   bun advanced/41-capstone/server.js
//  Open:  http://localhost:3000   in two different browsers, with two accounts
//  Test:  bun test ./advanced/41-capstone/app.test.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Everything you have learned, in one small but complete backend.
//
//  PICTURE
//
//      browser ─── HTTP ───▶ app.js ─┬─▶ auth.js   ─▶ PostgreSQL  users
//         │                          │            ─▶ Redis       sessions
//         │                          └─▶ tasks.js  ─▶ PostgreSQL  tasks
//         │                                 │
//         │                                 │ "a task has changed"
//         │                                 ▼
//         └═══ WebSocket ═══ live.js ◀══ Redis pub/sub ══▶ other servers
//
//  READ IN THIS ORDER
//      config.js      settings, checked at the start           lessons 20, 25
//      db.js          the tables, and the connections          lessons 27, 30
//      auth.js        sign-up, login, guard                    lesson 32
//      tasks.js       the API for tasks                        lessons 24, 25
//      live.js        WebSockets on many servers               lessons 34, 35
//      app.js         puts the layers together                 lessons 25, 39
//      server.js      start and stop                           lesson 39
//      app.test.js    proves that it works                     lesson 40
//      public/        the page in the browser                  lesson 38

import { createApp } from "./app.js";
import { config } from "./config.js";
import { connect, migrate } from "./db.js";
import { createLive } from "./live.js";
import { log } from "./log.js";

// ── Start: from the inside to the outside ─────────────────────

let services;
try {
  services = await connect(config); // PostgreSQL and Redis
} catch (error) {
  log.error(`${error.message}. Start the databases with: docker compose up -d`);
  process.exit(1);
}
await migrate(services.sql); // create the tables, if they are not there yet

const live = await createLive(services);
const app = createApp({ ...services, live });

const server = Bun.serve({
  port: config.PORT,
  maxRequestBodySize: 100 * 1024, // 100 KB are plenty for tasks
  websocket: live.websocket,
  fetch(request, server) {
    // /live becomes a WebSocket, everything else goes to Hono
    if (new URL(request.url).pathname === "/live") return live.upgrade(request, server);
    return app.fetch(request, server); // server is passed on, so that Hono can ask for the IP address
  },
});
live.attach(server);
log.info(`Task board on ${server.url}`);

// ── Stop: from the outside to the inside ──────────────────────

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  log.info("shutting down");
  setTimeout(() => process.exit(1), 10_000).unref(); // emergency exit

  live.closeAll(); // WebSockets never end by themselves
  await server.stop(); // let running requests finish
  await live.stop();
  await services.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
