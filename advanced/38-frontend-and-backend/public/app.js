// This file runs in the BROWSER, not on the server.
// "document" is the page. It exists only here.

// ── Finding the parts of the page ─────────────────────────────

const form = document.querySelector("#form"); // "#form" = the element with id="form"
const list = document.querySelector("#list");
const message = document.querySelector("#message");

// ── One function for all requests ─────────────────────────────

// Why: headers, JSON and errors are handled once, and not in ten places.
async function api(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(8000), // lesson 21: never wait for ever
    });
  } catch {
    throw new Error("The server cannot be reached"); // offline, or it has stopped
  }
  const data = await response.json().catch(() => null); // the answer may be empty
  if (!response.ok) throw new Error(data?.error ?? "Something went wrong"); // the text comes from the server
  return data;
}

// ── Drawing ───────────────────────────────────────────────────

// The list on the page is always built from the data. Never the other way round.
function draw(todos) {
  list.replaceChildren(
    ...todos.map((todo) => {
      const item = document.createElement("li");
      const label = document.createElement("label");
      const box = document.createElement("input");
      const text = document.createElement("span");

      box.type = "checkbox";
      box.checked = todo.done;
      box.addEventListener("change", () => run(() => api(`/todos/${todo.id}`, { method: "PATCH", body: { done: box.checked } })));

      // textContent shows the text as text. innerHTML would run scripts hidden in it.
      text.textContent = todo.title;

      label.append(box, text);
      item.append(label);
      return item;
    }),
  );
}

const refresh = async () => draw(await api("/todos"));

// Runs an action, and shows its error on the page.
async function run(action) {
  message.textContent = "";
  try {
    await action();
  } catch (error) {
    message.textContent = error.message;
  }
}

// ── Reacting ──────────────────────────────────────────────────

form.addEventListener("submit", (event) => {
  event.preventDefault(); // without this, the browser reloads the page
  run(async () => {
    await api("/todos", { method: "POST", body: { title: form.elements.title.value } });
    form.reset(); // only after success, so nobody has to type it again
  });
});

// The server says "change", and we load the list again. This works in every window.
const events = new EventSource("/api/events"); // opens the line, and reopens it when it breaks
events.addEventListener("change", () => run(refresh));
events.addEventListener("open", () => run(refresh)); // also after a reconnect, we may have missed something
