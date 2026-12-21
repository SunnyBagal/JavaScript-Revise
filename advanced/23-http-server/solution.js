// ══════════════════════════════════════════════════════════════
//  SOLUTION 23 · AN HTTP SERVER FROM SCRATCH
//  Run: bun advanced/23-http-server/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     createServer, routing, reading bodies, status codes
//  USES AGAIN   regex (14), classes (12), async (18), fetch (21)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import { createServer } from "node:http";

// Build a tiny framework. When it is finished, this works:
//
//    const app = new App();
//    app.on("GET", "/users/:id", ({ params }) => ({ id: params.id }));
//    app.listen(3000);

// 1. Turn a route pattern into a regex with named groups (lesson 14).
//    "/users/:id" → /^\/users\/(?<id>[^/]+)$/
//    Hint: new RegExp(text) builds a regex from text. Replace /:(\w+)/g, where
//    "$1" stands for the captured name.
function toRegex(pattern) {
  const source = pattern.replace(/:(\w+)/g, "(?<$1>[^/]+)"); // :id → a group called id
  return new RegExp(`^${source}$`);
}

// 2. Read the whole request body as JSON. An empty body gives undefined.
//    Broken JSON: throw an Error "Invalid JSON" with status = 400.
async function readBody(request) {
  let text = "";
  request.setEncoding("utf8"); // chunks arrive as text, and no letter is cut in half
  for await (const chunk of request) text += chunk;
  if (text === "") return undefined;

  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

class App {
  #routes = []; // { method, regex, handler }

  // 3. Remember a route.
  on(method, pattern, handler) {
    this.#routes.push({ method, regex: toRegex(pattern), handler });
  }

  // 4. Find the route for a request. Return { handler, params }, or throw an Error:
  //      no pattern fits the path              → status 404, "Not found"
  //      a pattern fits, but not the method    → status 405, "Method not allowed"
  match(method, path) {
    const fitting = this.#routes.filter((route) => route.regex.test(path));
    if (fitting.length === 0) throw Object.assign(new Error("Not found"), { status: 404 });

    const route = fitting.find((entry) => entry.method === method);
    if (!route) throw Object.assign(new Error("Method not allowed"), { status: 405 });

    return { handler: route.handler, params: { ...path.match(route.regex).groups } };
  }

  // 5. Answer one request.
  //      Call the handler with { params, query, body }. It may be async.
  //      query is a plain object made from the text after "?".
  //      Send what it returns as JSON: status 201 for POST, otherwise 200.
  //      Errors: { error: message } with error.status. Without a status: 500 and
  //      the message "Internal error", so no detail leaks out.
  async handle(request, response) {
    let status = request.method === "POST" ? 201 : 200;
    let data;
    try {
      const url = new URL(request.url, "http://localhost");
      const { handler, params } = this.match(request.method, url.pathname);
      const query = Object.fromEntries(url.searchParams); // pairs → object
      data = await handler({ params, query, body: await readBody(request) });
    } catch (error) {
      status = error.status ?? 500;
      data = { error: error.status ? error.message : "Internal error" };
    }
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(data));
  }

  // Given: starts the server and returns its address.
  async listen(port) {
    this.server = createServer((request, response) => this.handle(request, response));
    await new Promise((resolve) => this.server.listen(port, resolve));
    return `http://localhost:${this.server.address().port}`;
  }
}

// ── Checks: do not change anything below ──────────────────────
const app = new App();
app.on("GET", "/users/:id", ({ params, query }) => ({ id: params.id, query }));
app.on("POST", "/users", async ({ body }) => ({ created: body.name }));
app.on("GET", "/crash", () => { throw new Error("database password is 1234"); });

let base;
const call = async (method, path, body) => {
  base ??= await app.listen(0);
  const response = await fetch(base + path, { method, body, signal: AbortSignal.timeout(800) });
  return [response.status, await response.json()];
};

check("1. pattern to regex", () => ({ ..."/posts/7/comments/x".match(toRegex("/posts/:post/comments/:id")).groups }), { post: "7", id: "x" });
check("2 + 5. params and query", () => call("GET", "/users/42?sort=new"), [200, { id: "42", query: { sort: "new" } }]);
check("3. POST with a body", () => call("POST", "/users", '{"name":"Asha"}'), [201, { created: "Asha" }]);
check("4. broken JSON is a 400", () => call("POST", "/users", "{oops"), [400, { error: "Invalid JSON" }]);
check("5a. 404 and 405", async () => [await call("GET", "/nope"), await call("DELETE", "/users")], [[404, { error: "Not found" }], [405, { error: "Method not allowed" }]]);
check("5b. a crash leaks nothing", () => call("GET", "/crash"), [500, { error: "Internal error" }]);
