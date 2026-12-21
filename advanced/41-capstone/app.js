// Puts the layers and routes together. It opens no port and no connection by itself, so
// tests can use it directly.
import path from "node:path";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { createAuth } from "./auth.js";
import { log } from "./log.js";
import { createTasks } from "./tasks.js";

export function createApp({ sql, redis, live, extend }) {
  const app = new Hono();

  // ── Layers for every request (lesson 39) ────────────────────
  app.use(requestId());
  app.use(async (c, next) => {
    const start = performance.now();
    await next();
    log.info({ requestId: c.get("requestId"), method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - start) }, "request");
  });
  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"], // scripts and styles only from us
        connectSrc: ["'self'", "ws:", "wss:"], // the WebSocket
        imgSrc: ["'self'", "data:"], // the empty icon in index.html
      },
    }),
  );

  // ── Health ──────────────────────────────────────────────────
  app.get("/health", async (c) => {
    try {
      await Promise.all([sql`SELECT 1`, redis.ping()]);
      return c.text("ok");
    } catch {
      return c.text("not ready", 503);
    }
  });

  // ── The API ─────────────────────────────────────────────────
  const { routes: authRoutes, requireUser } = createAuth({ sql, redis });
  app.route("/api/auth", authRoutes);

  app.use("/api/tasks/*", requireUser); // everything below needs a login
  app.route("/api/tasks", createTasks({ sql, publish: live.publish }));

  extend?.(app, { sql, publish: live.publish }); // the exercise plugs its routes in here

  // ── The page ────────────────────────────────────────────────
  const files = { "/": "index.html", "/app.js": "app.js", "/style.css": "style.css" };
  for (const [address, file] of Object.entries(files)) {
    app.get(address, () => new Response(Bun.file(path.join(import.meta.dirname, "public", file))));
  }

  // ── Everything that goes wrong ends here ────────────────────
  app.notFound((c) => c.json({ error: "Not found" }, 404));
  app.onError((error, c) => {
    if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
    log.error({ err: error, requestId: c.get("requestId") }, "request failed");
    return c.json({ error: "Something went wrong", requestId: c.get("requestId") }, 500);
  });

  return app;
}
