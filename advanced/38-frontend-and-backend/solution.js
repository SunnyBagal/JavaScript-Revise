// ══════════════════════════════════════════════════════════════
//  SOLUTION 38 · CONNECTING FRONTEND AND BACKEND
//  Run: bun advanced/38-frontend-and-backend/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     CORS, preflight, an API client, state from events, escaping
//  USES AGAIN   replace (14), retry (18), fetch errors (21), Hono (24), cookies (32)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { Hono } from "hono";
import { cors } from "hono/cors";

// 1. An API for a page at http://localhost:5173. That page sends cookies along.
//    Allow only this origin, with credentials, for the methods GET, POST and DELETE.
const app = new Hono();
app.use(
  cors({
    origin: ["http://localhost:5173"], // an exact address, because "*" is not allowed with cookies
    credentials: true,
    allowMethods: ["GET", "POST", "DELETE"],
  }),
);
app.get("/api/me", (c) => c.json({ name: "Asha" })); // given

// 2. A client for the frontend. createApi(baseUrl, fetcher) returns { get, post }.
//      get(path)          → the parsed JSON
//      post(path, body)   → sends JSON, gives back the parsed JSON
//      Both send cookies: credentials: "include"
//      not ok             → throw an Error with the server's { error } text, and .status
//      no connection      → throw an Error "You are offline" (fetcher itself throws)
//      status 204         → return null
//    Use fetcher instead of fetch. Why: a test can hand in a fake one.
function createApi(baseUrl, fetcher = fetch) {
  async function request(method, path, body) {
    let response;
    try {
      response = await fetcher(baseUrl + path, {
        method,
        credentials: "include",
        headers: body === undefined ? {} : { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error("You are offline"); // a text that a person understands
    }
    if (response.status === 204) return null; // there is no body to parse
    const data = await response.json().catch(() => null);
    if (!response.ok) throw Object.assign(new Error(data?.error ?? "Something went wrong"), { status: response.status });
    return data;
  }
  return { get: (path) => request("GET", path), post: (path, body) => request("POST", path, body) };
}

// 3. The state of a page changes through events. Return the NEW state, and never change
//    the old one. (React and Redux call this a reducer.)
//      state   { items: [{ id, title }], online: true }
//      { type: "added", item }      add it, or replace the item that has the same id
//      { type: "removed", id }      take it out
//      { type: "offline" } and { type: "online" }
//      anything else                return the same state
function reducer(state, event) {
  switch (event.type) {
    case "added": {
      const known = state.items.some((item) => item.id === event.item.id);
      const items = known
        ? state.items.map((item) => (item.id === event.item.id ? event.item : item)) // same place
        : [...state.items, event.item];
      return { ...state, items };
    }
    case "removed":
      return { ...state, items: state.items.filter((item) => item.id !== event.id) };
    case "offline":
      return { ...state, online: false };
    case "online":
      return { ...state, online: true };
    default:
      return state; // a newer server may send events that we do not know yet
  }
}

// 4. If you ever build HTML from text, escape it: & < > " ' become
//    &amp; &lt; &gt; &quot; &#39;       "<b>" → "&lt;b&gt;"
//    Then finish renderItem: `<li title="…">…</li>`, both with the escaped title.
function escapeHtml(text) {
  const codes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return text.replace(/[&<>"']/g, (character) => codes[character]); // one pass, so nothing is escaped twice
}
function renderItem({ title }) {
  const safe = escapeHtml(title);
  return `<li title="${safe}">${safe}</li>`;
}

// 5. "Optimistic update": show the new item at once, and take it back when saving fails.
//      1. dispatch({ type: "added", item: { id: temporaryId, title } })
//      2. save(title) returns the real item. On success: dispatch "removed" for the
//         temporary id, then "added" with the real item.
//      3. On failure: dispatch "removed" for the temporary id, and throw the error again.
async function addOptimistic(title, { dispatch, save, temporaryId }) {
  dispatch({ type: "added", item: { id: temporaryId, title } }); // feels instant
  try {
    const item = await save(title);
    dispatch({ type: "removed", id: temporaryId });
    dispatch({ type: "added", item });
  } catch (error) {
    dispatch({ type: "removed", id: temporaryId }); // it never happened
    throw error; // the page should still show a message
  }
}

// ── Checks: do not change anything below ──────────────────────
const preflight = async (origin) => { const { headers } = await app.request("/api/me", { method: "OPTIONS", headers: { origin, "access-control-request-method": "POST" } }); return [headers.get("access-control-allow-origin"), headers.get("access-control-allow-credentials"), headers.get("access-control-allow-methods")]; };
const seen = [];
const fake = (status, body) => async (url, options) => { seen.push([url, options]); return new Response(body === undefined ? null : JSON.stringify(body), { status }); };
const errorOf = (promise) => promise.then(() => "no error", (error) => [error.message, error.status]);
const start = { items: [{ id: 1, title: "a" }, { id: 2, title: "b" }], online: true };

check("1. CORS for one page only", async () => [await preflight("http://localhost:5173"), (await preflight("https://evil.example"))[0]], [["http://localhost:5173", "true", "GET,POST,DELETE"], null]);
check("2a. the client sends and reads JSON", async () => { const result = await createApi("http://api", fake(201, { id: 1 })).post("/todos", { title: "x" }); const [url, options] = seen.at(-1); return [result, url, options.method, options.credentials, options.body, new Headers(options.headers).get("content-type")]; }, [{ id: 1 }, "http://api/todos", "POST", "include", '{"title":"x"}', "application/json"]);
check("2b. the client explains errors", async () => [await errorOf(createApi("", fake(409, { error: "Taken" })).get("/")), await errorOf(createApi("", async () => { throw new TypeError("fetch failed"); }).get("/")), await createApi("", fake(204)).get("/")], [["Taken", 409], ["You are offline", undefined], null]);
check("3. reducer", () => [reducer(start, { type: "added", item: { id: 1, title: "A" } }).items, reducer(start, { type: "added", item: { id: 3, title: "c" } }).items.length, reducer(start, { type: "removed", id: 1 }).items, reducer(start, { type: "offline" }).online, reducer(start, { type: "?" }) === start, start.items.length], [[{ id: 1, title: "A" }, { id: 2, title: "b" }], 3, [{ id: 2, title: "b" }], false, true, 2]);
check("4. escaping", () => renderItem({ title: `<img onerror="x('&')">` }), '<li title="&lt;img onerror=&quot;x(&#39;&amp;&#39;)&quot;&gt;">&lt;img onerror=&quot;x(&#39;&amp;&#39;)&quot;&gt;</li>');
check("5. optimistic, with a way back", async () => { const run = async (save) => { let state = { items: [], online: true }; const steps = []; const dispatch = (event) => { state = reducer(state, event); steps.push(state.items.map((item) => item.id).join()); }; const error = await errorOf(addOptimistic("x", { dispatch, save, temporaryId: "tmp" })); return [steps, error]; }; return [await run(async (title) => ({ id: 7, title })), await run(async () => { throw new Error("no"); })]; }, [[["tmp", "", "7"], "no error"], [["tmp", ""], ["no", undefined]]]);
