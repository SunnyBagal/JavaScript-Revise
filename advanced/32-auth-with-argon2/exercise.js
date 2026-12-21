// ══════════════════════════════════════════════════════════════
//  EXERCISE 32 · AUTH WITH ARGON2, SESSIONS AND TOKENS
//  Run: bun advanced/32-auth-with-argon2/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     Argon2id, cookies, sessions, JWT, roles
//  USES AGAIN   Map (13), expiry (14), Zod and guards (25), rate limits (30)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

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
  // your code here
}

// 2. Create a session that lives `ms` milliseconds. Return a random token (32 bytes,
//    base64url). Store only its fingerprint. readSession gives the user, or null when
//    the token is unknown or expired. Expired sessions are deleted on the way.
function createSession(email, ms) {
  // your code here
}
function readSession(token) {
  // your code here
}

// 3. POST /login { email, password }
//      200 { email } and a cookie "session" that is httpOnly, secure and sameSite "Lax"
//      401 "Wrong email or password" in every other case
//      After 3 wrong tries for an email: 429 "Try again later", even with the right
//      password. A successful login sets the counter back to 0.
const app = new Hono();
app.onError((error, c) => c.json({ error: error.status ? error.message : "Something went wrong" }, error.status ?? 500));
// your code here

// 4. A guard: requireRole("admin")
//      no valid session → 401 "Please log in"       wrong role → 403 "Not allowed"
//      otherwise c.set("user", user), then continue
function requireRole(role) {
  // your code here
}

// 5. A link for resetting a password, as a JWT (HS256, signed with `secret`).
//      createResetToken(email, lifetime)   lifetime is text like "10m". Put the email
//                                          into the subject, and use issuer "reset".
//      readResetToken(token)               the email, or null when anything is wrong
const secret = randomBytes(32);
async function createResetToken(email, lifetime) {
  // your code here
}
async function readResetToken(token) {
  // your code here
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
