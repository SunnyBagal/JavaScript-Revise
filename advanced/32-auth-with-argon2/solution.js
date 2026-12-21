// ══════════════════════════════════════════════════════════════
//  SOLUTION 32 · AUTH WITH ARGON2, SESSIONS AND TOKENS
//  Run: bun advanced/32-auth-with-argon2/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     Argon2id, cookies, sessions, JWT, roles
//  USES AGAIN   Map (13), expiry (14), Zod and guards (25), rate limits (30)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { createHash, randomBytes } from "node:crypto";
import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { jwtVerify, SignJWT } from "jose";

const users = new Map(); // email → { id, email, role, passwordHash }
const sessions = new Map(); // hashed token → { email, expiresAt }
const fingerprint = (token) => createHash("sha256").update(token).digest("hex"); // given

// 1. Hash a password with Argon2id: memoryCost 19456, timeCost 2.
async function hashPassword(password) {
  return Bun.password.hash(password, { algorithm: "argon2id", memoryCost: 19_456, timeCost: 2 });
}

// 2. Create a session that lives `ms` milliseconds. Return a random token (32 bytes,
//    base64url). Store only its fingerprint. readSession gives the user, or null when
//    the token is unknown or expired. Expired sessions are deleted on the way.
function createSession(email, ms) {
  const token = randomBytes(32).toString("base64url"); // impossible to guess
  sessions.set(fingerprint(token), { email, expiresAt: Date.now() + ms });
  return token; // the only time the real token exists on the server
}
function readSession(token) {
  const id = fingerprint(token ?? ""); // no cookie gives undefined, which would crash the hash
  const session = sessions.get(id);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(id);
    return null;
  }
  return users.get(session.email) ?? null;
}

// 3. POST /login { email, password }
//      200 { email } and a cookie "session" that is httpOnly, secure and sameSite "Lax"
//      401 "Wrong email or password" in every other case
//      After 3 wrong tries for an email: 429 "Try again later", even with the right
//      password. A successful login sets the counter back to 0.
const app = new Hono();
app.onError((error, c) => c.json({ error: error.status ? error.message : "Something went wrong" }, error.status ?? 500));
const failures = new Map(); // email → number of wrong tries. Use Redis with a TTL in a real app.

app.post("/login", async (c) => {
  const { email, password } = await c.req.json();
  if ((failures.get(email) ?? 0) >= 3) throw new HTTPException(429, { message: "Try again later" });

  const user = users.get(email);
  // For unknown emails we still hash something, so the answer takes equally long.
  const correct = user ? await Bun.password.verify(String(password), user.passwordHash) : (await hashPassword("x"), false);
  if (!correct) {
    failures.set(email, (failures.get(email) ?? 0) + 1);
    throw new HTTPException(401, { message: "Wrong email or password" });
  }

  failures.delete(email);
  setCookie(c, "session", createSession(email, 60_000), { httpOnly: true, secure: true, sameSite: "Lax", path: "/" });
  return c.json({ email });
});

// 4. A guard: requireRole("admin")
//      no valid session → 401 "Please log in"       wrong role → 403 "Not allowed"
//      otherwise c.set("user", user), then continue
function requireRole(role) {
  return async (c, next) => {
    const user = readSession(getCookie(c, "session"));
    if (!user) throw new HTTPException(401, { message: "Please log in" }); // who are you?
    if (user.role !== role) throw new HTTPException(403, { message: "Not allowed" }); // you may not
    c.set("user", user);
    await next();
  };
}

// 5. A link for resetting a password, as a JWT (HS256, signed with `secret`).
//      createResetToken(email, lifetime)   lifetime is text like "10m". Put the email
//                                          into the subject, and use issuer "reset".
//      readResetToken(token)               the email, or null when anything is wrong
const secret = randomBytes(32);
async function createResetToken(email, lifetime) {
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuer("reset") // so that a token made for something else is refused
    .setExpirationTime(lifetime)
    .sign(secret);
}
async function readResetToken(token) {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"], issuer: "reset" });
    return payload.sub;
  } catch {
    return null; // expired, changed, or not a token at all: all the same to us
  }
}

// ── Checks: do not change anything below ──────────────────────
const add = async (id, email, role) => users.set(email, { id, email, role, passwordHash: await hashPassword("a long password") });
const login = (email, password) => app.request("/login", { method: "POST", body: JSON.stringify({ email, password }) });
const cookieOf = (response) => response.headers.get("set-cookie") ?? "";

check("1. an Argon2id hash with the right settings", async () => { const hash = await hashPassword("secret"); return [hash.startsWith("$argon2id$v=19$m=19456,t=2,"), await Bun.password.verify("secret", hash)]; }, [true, true]);
check("2. sessions, hashed and expiring", async () => { await add(1, "asha@x.y", "admin"); await add(2, "ravi@x.y", "member"); const token = createSession("asha@x.y", 1000); const old = createSession("asha@x.y", -1); return [token.length, sessions.has(token), readSession(token).id, readSession(old), readSession(undefined), sessions.size]; }, [43, false, 1, null, null, 1]);
check("3a. login sets a safe cookie", async () => { const response = await login("asha@x.y", "a long password"); const cookie = cookieOf(response); return [response.status, await response.json(), ["HttpOnly", "Secure", "SameSite=Lax"].every((flag) => cookie.includes(flag))]; }, [200, { email: "asha@x.y" }, true]);
check("3b. same answer for a wrong password and an unknown email", async () => { const all = [await login("asha@x.y", "nope"), await login("ghost@x.y", "nope")]; return Promise.all(all.map(async (response) => [response.status, (await response.json()).error])); }, [[401, "Wrong email or password"], [401, "Wrong email or password"]]);
check("3c. locked after 3 wrong tries", async () => { for (let n = 0; n < 3; n++) await login("ravi@x.y", "nope"); return [(await login("ravi@x.y", "a long password")).status, (await login("asha@x.y", "a long password")).status]; }, [429, 200]);
check("4. 401, 403 and 200", async () => { const guarded = new Hono(); guarded.get("/admin", requireRole("admin"), (c) => c.json({ hi: c.get("user").email })); const as = async (cookie) => (await guarded.request("/admin", { headers: { cookie } })).status; return [await as(""), await as(`session=${createSession("ravi@x.y", 1000)}`), await as(`session=${createSession("asha@x.y", 1000)}`)]; }, [401, 403, 200]);
check("5. reset tokens", async () => { const token = await createResetToken("asha@x.y", "10m"); const foreign = await new SignJWT().setProtectedHeader({ alg: "HS256" }).setSubject("a").setIssuer("login").sign(secret); return [await readResetToken(token), await readResetToken(`${token.slice(0, -5)}AAAAA`), await readResetToken(foreign), await readResetToken(await createResetToken("a", "-1m"))]; }, ["asha@x.y", null, null, null]);
