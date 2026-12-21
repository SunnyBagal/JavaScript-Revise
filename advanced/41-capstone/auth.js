// Sign-up, login, logout, and the guard (lesson 32).
// Users live in PostgreSQL. Sessions live in Redis, which deletes old ones by itself.
import { createHash, randomBytes } from "node:crypto";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import * as z from "zod";
import { rateLimit, validate } from "./middleware.js";

const WEEK = 7 * 24 * 60 * 60; // seconds
const argon2id = { algorithm: "argon2id", memoryCost: 19_456, timeCost: 2 }; // OWASP minimum
const dummyHash = await Bun.password.hash("nobody", argon2id); // for logins with an unknown name

const Credentials = z.object({
  name: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, "Name: 3 to 20 letters, digits or _"),
  password: z.string().min(12, "Password: at least 12 characters").max(128),
});

// Only the fingerprint of a token is stored, never the token itself.
const sessionKey = (token) => `capstone:session:${createHash("sha256").update(token).digest("hex")}`;

// Used by the guard below, and by the WebSocket in live.js.
export async function readSession(redis, token) {
  if (!token) return null;
  const text = await redis.get(sessionKey(token));
  return text ? JSON.parse(text) : null; // { id, name }
}

export function createAuth({ sql, redis }) {
  const routes = new Hono();

  async function startSession(c, user) {
    const token = randomBytes(32).toString("base64url");
    await redis.set(sessionKey(token), JSON.stringify(user), { expiration: { type: "EX", value: WEEK } });
    // On http://localhost Safari ignores "secure" cookies, so it depends on the address.
    const secure = new URL(c.req.url).protocol === "https:" || c.req.header("x-forwarded-proto") === "https";
    setCookie(c, "session", token, { httpOnly: true, secure, sameSite: "Lax", path: "/", maxAge: WEEK });
  }

  // Guessing passwords: 10 tries per minute for each address.
  const slowDown = rateLimit(redis, { name: "auth", max: 10, seconds: 60 });

  routes.post("/signup", slowDown, validate(Credentials), async (c) => {
    const { name, password } = c.get("body");
    const hash = await Bun.password.hash(password, argon2id);

    // Try it, and let the UNIQUE rule decide. Checking first would leave a gap in which
    // two people could take the same name (lesson 27).
    const [user] = await sql`
      INSERT INTO capstone.users (name, password_hash) VALUES (${name}, ${hash})
      ON CONFLICT (name) DO NOTHING
      RETURNING id, name
    `;
    if (!user) throw new HTTPException(409, { message: "This name is taken" });

    await startSession(c, { ...user });
    return c.json(user, 201);
  });

  routes.post("/login", slowDown, validate(Credentials), async (c) => {
    const { name, password } = c.get("body");
    const [user] = await sql`SELECT id, name, password_hash FROM capstone.users WHERE name = ${name}`;

    // Always verify something, so the time it takes gives nothing away.
    const correct = await Bun.password.verify(password, user?.password_hash ?? dummyHash);
    if (!user || !correct) throw new HTTPException(401, { message: "Wrong name or password" });

    await startSession(c, { id: user.id, name: user.name });
    return c.json({ id: user.id, name: user.name });
  });

  routes.post("/logout", async (c) => {
    const token = getCookie(c, "session");
    if (token) await redis.del(sessionKey(token)); // the cookie is worthless from now on
    deleteCookie(c, "session", { path: "/" });
    return c.body(null, 204);
  });

  // The guard. Every route behind it can rely on c.get("user").
  async function requireUser(c, next) {
    const user = await readSession(redis, getCookie(c, "session"));
    if (!user) throw new HTTPException(401, { message: "Please log in" });
    c.set("user", user);
    await next();
  }

  routes.get("/me", requireUser, (c) => c.json(c.get("user")));

  return { routes, requireUser };
}
