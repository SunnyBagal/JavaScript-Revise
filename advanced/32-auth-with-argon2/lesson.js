// ══════════════════════════════════════════════════════════════
//  LESSON 32 · AUTH: ARGON2, SESSIONS AND TOKENS
//  Run: bun advanced/32-auth-with-argon2/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Authentication: who are you?   Authorization: are you allowed to?
//
//  PICTURE
//
//      SIGN UP   password ──▶ Argon2id ──▶ "$argon2id$v=19$..." ──▶ database
//
//      LOG IN    password ──▶ verify against the stored hash ──▶ session cookie
//
//      LATER     cookie   ──▶ look up the session ──▶ user ──▶ allowed? ──▶ answer
//
//      You never store a password. Not even you can read it.

import { createHash, randomBytes } from "node:crypto"; // built-in cryptography
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie"; // reads and writes cookies
import { HTTPException } from "hono/http-exception";
import { jwtVerify, SignJWT } from "jose"; // signs and checks tokens (JWT)
import * as z from "zod";

// ── 1. Hashing passwords with Argon2id ────────────────────────

console.log("1. Argon2id");

// A hash is a one-way street: easy to compute, impossible to turn back.
// Argon2id is slow on purpose and needs a lot of memory. Why: a graphics card can
// try billions of fast hashes per second, but it does not have 19 MB for each try.
const settings = {
  algorithm: "argon2id",
  memoryCost: 19_456, // in KiB, so 19 MiB of memory per hash
  timeCost: 2, // 2 rounds over that memory
}; // these are the minimum values that OWASP recommends

const start = performance.now();
const hash = await Bun.password.hash("correct horse battery", settings);
console.log(hash);
console.log(`took ${Math.round(performance.now() - start)} ms`);

//    $argon2id $v=19 $m=19456,t=2,p=1 $c2FsdA... $aGFzaA...
//     method   version  settings       salt       hash
//
// The salt is random, so two equal passwords get different hashes. Everything needed
// for checking is inside this one text. Store all of it.

console.log(await Bun.password.verify("correct horse battery", hash)); // true
console.log(await Bun.password.verify("wrong", hash)); // false

//    ALGORITHM   VERDICT
//    Argon2id    first choice for new projects
//    scrypt      good, when Argon2 is not available     node:crypto has it
//    bcrypt      fine in old projects, cuts off after 72 bytes
//    SHA-256     never for passwords: far too fast
//    MD5, SHA-1  broken
//
// Outside Bun: the npm packages "argon2" and "@node-rs/argon2" do the same.

// ── 2. Sessions ───────────────────────────────────────────────

//    COOKIE        a small text that the browser sends back with every request
//    SESSION       a random ticket in the cookie, and the details stay on the server
//
//    browser  [ session=9f3a... ] ──▶ server ──▶ sessions: 9f3a → user 1, until 18:00

const users = new Map(); // email → user. Use PostgreSQL in a real app.
const sessions = new Map(); // hashed token → session. Use Redis or PostgreSQL.
const WEEK = 7 * 24 * 60 * 60; // in seconds

// Store only a hash of the token. Why: whoever steals the database cannot use it to
// log in. SHA-256 is fine here, because a random 32 byte token cannot be guessed.
const fingerprint = (token) => createHash("sha256").update(token).digest("hex");

function startSession(c, user) {
  const token = randomBytes(32).toString("base64url"); // never use Math.random for secrets
  sessions.set(fingerprint(token), { userId: user.id, email: user.email, expiresAt: Date.now() + WEEK * 1000 });

  setCookie(c, "session", token, {
    httpOnly: true, // JavaScript in the page cannot read it, so injected scripts cannot steal it
    secure: true, // only over https. Chrome and Firefox also accept it on localhost.
    sameSite: "Lax", // not sent with form posts from other sites: stops CSRF
    path: "/",
    maxAge: WEEK,
  });
}

// ── 3. Sign up, log in, log out ───────────────────────────────

const Credentials = z.object({ email: z.email().toLowerCase(), password: z.string().min(12).max(128) });
const app = new Hono();

app.post("/signup", async (c) => {
  const { email, password } = Credentials.parse(await c.req.json());
  if (users.has(email)) throw new HTTPException(409, { message: "Email is taken" });

  const user = { id: users.size + 1, email, role: "member", passwordHash: await Bun.password.hash(password, settings) };
  users.set(email, user);
  startSession(c, user);
  return c.json({ id: user.id, email }, 201); // never send the hash
});

// Computed once. We check against it when the email does not exist.
const dummyHash = await Bun.password.hash("nobody", settings);

app.post("/login", async (c) => {
  const { email, password } = await c.req.json();
  const user = users.get(String(email).toLowerCase());

  // Always do the slow check, also for unknown emails. Why: otherwise the quick
  // answer tells an attacker which emails have an account.
  const correct = await Bun.password.verify(String(password), user?.passwordHash ?? dummyHash);
  if (!user || !correct) throw new HTTPException(401, { message: "Wrong email or password" }); // say no more than that

  startSession(c, user);
  return c.json({ email: user.email });
});

app.post("/logout", (c) => {
  sessions.delete(fingerprint(getCookie(c, "session") ?? "")); // the ticket is worthless from now on
  deleteCookie(c, "session");
  return c.body(null, 204);
});

// ── 4. Guards ─────────────────────────────────────────────────

// Who is it? Puts the user into the context, or stops with 401.
async function requireUser(c, next) {
  const session = sessions.get(fingerprint(getCookie(c, "session") ?? ""));
  if (!session || session.expiresAt < Date.now()) throw new HTTPException(401, { message: "Please log in" });
  c.set("user", users.get(session.email));
  await next();
}

// Is this user allowed to? 401 = I do not know you. 403 = I know you, and no.
const requireRole = (role) => async (c, next) => {
  if (c.get("user").role !== role) throw new HTTPException(403, { message: "Not allowed" });
  await next();
};

app.get("/me", requireUser, (c) => c.json({ email: c.get("user").email }));
app.get("/admin", requireUser, requireRole("admin"), (c) => c.json({ secret: 42 }));
app.onError((error, c) => c.json({ error: error instanceof z.ZodError ? "Invalid input" : error.message }, error instanceof z.ZodError ? 400 : (error.status ?? 500)));

console.log("\n2. Sessions");
const asha = { email: "asha@mail.com", password: "correct horse battery" };
const call = async (method, path, body, cookie = "") => {
  const response = await app.request(path, { method, headers: { cookie }, body: body && JSON.stringify(body) });
  console.log(`${method.padEnd(5)}${path.padEnd(9)}${response.status}  ${await response.text()}`);
  return response.headers.get("set-cookie")?.split(";")[0]; // what a browser would remember
};

await call("POST", "/signup", asha);
await call("POST", "/login", { ...asha, password: "guess" }); // 401
const cookie = await call("POST", "/login", asha); // 200, and a cookie
await call("GET", "/me", undefined, cookie); // 200
await call("GET", "/me"); // 401, no cookie
await call("GET", "/admin", undefined, cookie); // 403, only a member
await call("POST", "/logout", undefined, cookie); // 204
await call("GET", "/me", undefined, cookie); // 401, the old cookie is dead

// ── 5. JWT: a signed note ─────────────────────────────────────

console.log("\n3. JWT");

//    eyJhbGciOi... . eyJzdWIiOiIx... . SflKxwRJSM...
//    header          payload           signature
//                    READABLE by       proves that nobody
//                    everyone!         changed the payload
//
// The server needs no lookup, it only checks the signature.
const secret = randomBytes(32); // in a real app from process.env, the same after a restart

const token = await new SignJWT({ role: "member" })
  .setProtectedHeader({ alg: "HS256" }) // the signing method
  .setSubject("1") // whom it is about: the user id
  .setIssuer("js-course") // who made it
  .setExpirationTime("15m") // keep it short, because you cannot take it back
  .sign(secret);

// Always name the allowed method and issuer, so a forged token cannot choose its own.
const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"], issuer: "js-course" });
console.log(payload.sub, payload.role); // 1 member

try {
  await jwtVerify(`${token.slice(0, -4)}AAAA`, secret, { algorithms: ["HS256"] }); // signature changed
} catch (error) {
  console.log(error.code); // ERR_JWS_SIGNATURE_VERIFICATION_FAILED
}

//                    SESSION                       JWT
//    log out         works at once                 stays valid until it expires
//    lookup          one per request (Redis)       none
//    use it for      websites, your own app        service to service, mobile, short lived
//
//    Not sure? Take sessions.

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    token in localStorage         any injected script can read it. Use an httpOnly cookie.
//    "This email does not exist"   tells attackers who your users are
//    no rate limit on /login       add the one from lesson 31
//    secrets in the code           they end up on GitHub. Use .env
//
//  Building it once teaches you how it works. For real products, the next lesson shows
//  a library that also does Google login, two factors and password resets.
//
//  NEXT  Open exercise.js in this folder.
