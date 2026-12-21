// ══════════════════════════════════════════════════════════════
//  LESSON 33 · BETTER AUTH
//  Run: bun advanced/33-better-auth/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A library that does sign-up, login, sessions and Google login for you,
//                in your own server and your own database.
//
//  PICTURE
//
//      browser ──▶ /api/auth/*  ──▶ Better Auth ──▶ tables: user, session,
//         │                                          account, verification
//         │ cookie                        ▲
//         ▼                               │ "whose cookie is this?"
//      browser ──▶ /notes       ──▶ your routes
//
//  WHY A LIBRARY   Lesson 32 was the engine. Around it, a product also needs password
//                  resets, email checks, Google login, two factors, rate limits and
//                  many small protections. Every one of them is easy to get wrong.

import { Database } from "bun:sqlite"; // Bun's own SQLite client (lesson 26)
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration"; // creates the tables
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

const origin = "http://localhost:3000"; // the address where our app lives

// ── 1. Configure ──────────────────────────────────────────────

const auth = betterAuth({
  database: new Database(":memory:"), // a pool to PostgreSQL works here as well
  baseURL: origin,
  logger: { level: "error" }, // only report real problems
  // Signs the cookies. In a real app: BETTER_AUTH_SECRET in .env, and never in Git.
  // Create one with: openssl rand -base64 32
  secret: process.env.BETTER_AUTH_SECRET ?? crypto.randomUUID() + crypto.randomUUID(),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    // Better Auth uses scrypt by default. We plug in Argon2id from lesson 32.
    password: {
      hash: (password) => Bun.password.hash(password, { algorithm: "argon2id", memoryCost: 19_456, timeCost: 2 }),
      verify: ({ hash, password }) => Bun.password.verify(password, hash),
    },
  },

  // Login with Google is only a few lines more:
  //   socialProviders: { google: { clientId: process.env.GOOGLE_ID, clientSecret: process.env.GOOGLE_SECRET } }

  user: {
    additionalFields: {
      // input: false = a client can never set this field by itself (lesson 25)
      role: { type: "string", defaultValue: "member", input: false },
    },
  },
});

// Creates the tables. In a project you would run: bunx auth migrate
await (await getMigrations(auth.options)).runMigrations();

// ── 2. Connect it to Hono ─────────────────────────────────────

const app = new Hono();

// Better Auth answers everything under /api/auth. c.req.raw is the plain Request.
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// The guard from lesson 32, now two lines.
async function requireUser(c, next) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers }); // reads the cookie
  if (!session) throw new HTTPException(401, { message: "Please log in" });
  c.set("user", session.user);
  await next();
}

app.get("/notes", requireUser, (c) => c.json({ owner: c.get("user").name, role: c.get("user").role }));

// ── 3. Try it ─────────────────────────────────────────────────

let cookie = "";
const call = async (method, path, body) => {
  const response = await app.request(origin + path, {
    method,
    headers: { "content-type": "application/json", origin, cookie }, // Better Auth checks the origin
    body: body && JSON.stringify(body),
  });
  const fresh = response.headers.getSetCookie().map((line) => line.split(";")[0]);
  if (fresh.length) cookie = fresh.join("; "); // a browser does this for you
  console.log(`${method.padEnd(5)}${path.padEnd(26)}${response.status}  ${(await response.text()).slice(0, 70)}`);
};

await call("GET", "/notes"); // 401
await call("POST", "/api/auth/sign-up/email", { name: "Asha", email: "asha@mail.com", password: "short" }); // 400
await call("POST", "/api/auth/sign-up/email", { name: "Asha", email: "asha@mail.com", password: "correct horse battery" });
await call("GET", "/notes"); // 200, the sign-up already set the cookie
await call("POST", "/api/auth/sign-out", {});
await call("GET", "/notes"); // 401 again
await call("POST", "/api/auth/sign-in/email", { email: "asha@mail.com", password: "correct horse battery" });
await call("GET", "/notes"); // 200

// ── IN THE BROWSER ────────────────────────────────────────────
//
//    import { createAuthClient } from "better-auth/client";
//    const authClient = createAuthClient();
//    await authClient.signIn.email({ email, password });
//    const { data } = await authClient.getSession();
//
// ── PLUGINS WORTH KNOWING ─────────────────────────────────────
//
//    twoFactor       a second step with an app
//    passkey         fingerprint or face instead of a password
//    magicLink       log in with a link in an email
//    organization    teams, invitations and roles
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    a new secret on each start     everybody is logged out
//    403 "Invalid origin"           your frontend has to be in trustedOrigins
//    checking the role in the page  the server has to check it, always
//
//  NEXT  Open exercise.js in this folder.
