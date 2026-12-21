// Integration tests: the real app, with the real databases (lesson 40).
// Run: bun test ./advanced/41-capstone/app.test.js
import { afterAll, beforeAll, expect, test } from "bun:test";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { connect, migrate } from "./db.js";

const run = crypto.randomUUID().slice(0, 6); // new names for every run, so tests never collide
const events = []; // instead of WebSockets we write down what was published
let services;
let app;

beforeAll(async () => {
  services = await connect(config);
  await migrate(services.sql);
  for await (const keys of services.redis.scanIterator({ MATCH: "capstone:limit:*:test:*" })) if (keys.length) await services.redis.del(keys);
  app = createApp({ ...services, live: { publish: async (event) => { events.push(event); } } });
});
afterAll(async () => {
  await services.sql`DELETE FROM capstone.users WHERE name LIKE ${`%_${run}`}`; // tasks go too (CASCADE)
  await services.close();
});

// A small browser: it sends JSON, and remembers its cookie.
function browser() {
  let cookie = "";
  return async (method, path, body) => {
    const response = await app.request(path, { method, headers: { cookie }, body: body && JSON.stringify(body) });
    cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
}
const password = "correct horse battery";
const asha = browser();
const ravi = browser();

test("without a login there is no board", async () => {
  expect((await browser()("GET", "/api/tasks")).status).toBe(401);
});

test("sign-up works once per name", async () => {
  expect((await asha("POST", "/api/auth/signup", { name: `asha_${run}`, password })).status).toBe(201);
  expect((await ravi("POST", "/api/auth/signup", { name: `ravi_${run}`, password })).status).toBe(201);
  expect((await browser()("POST", "/api/auth/signup", { name: `asha_${run}`, password })).status).toBe(409);
});

test("login gives the same answer for a wrong name and a wrong password", async () => {
  const wrongPassword = await browser()("POST", "/api/auth/login", { name: `asha_${run}`, password: "wrong password!" });
  const wrongName = await browser()("POST", "/api/auth/login", { name: `ghost_${run}`, password });
  expect(wrongPassword).toEqual({ status: 401, body: { error: "Wrong name or password" } });
  expect(wrongName).toEqual(wrongPassword);
});

test("a task can be added, moved by others, and only deleted by its owner", async () => {
  const { status, body: task } = await asha("POST", "/api/tasks", { title: " Learn SQL ", owner: "hacker" });
  expect(status).toBe(201);
  expect(task).toMatchObject({ title: "Learn SQL", status: "todo", owner: `asha_${run}` });

  expect((await ravi("PATCH", `/api/tasks/${task.id}`, { status: "doing" })).body.status).toBe("doing");
  expect((await ravi("DELETE", `/api/tasks/${task.id}`)).status).toBe(403);
  expect((await asha("DELETE", `/api/tasks/${task.id}`)).status).toBe(204);
  expect((await asha("DELETE", `/api/tasks/${task.id}`)).status).toBe(404);

  expect(events.map((event) => event.type)).toEqual(["task.saved", "task.saved", "task.deleted"]);
});

test("bad input never reaches the database", async () => {
  expect((await asha("POST", "/api/tasks", { title: "  " })).status).toBe(400);
  expect((await asha("PATCH", "/api/tasks/1", { status: "later" })).status).toBe(400);
  expect((await asha("PATCH", "/api/tasks/1", {})).status).toBe(400);
  expect((await asha("PATCH", "/api/tasks/abc", { status: "done" })).status).toBe(404);
});

test("logout ends the session on the server", async () => {
  await ravi("POST", "/api/auth/logout");
  expect((await ravi("GET", "/api/tasks")).status).toBe(401);
});

test("guessing passwords is slowed down", async () => {
  const guess = () => browser()("POST", "/api/auth/login", { name: `asha_${run}`, password: "guess number one" });
  const answers = await Promise.all(Array.from({ length: 12 }, guess));
  expect(answers.some((answer) => answer.status === 429)).toBe(true);
});
