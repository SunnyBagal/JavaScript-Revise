// Runs in the browser. The pattern: data in `state`, one function that draws it, and
// events that change the data (lesson 38).

const $ = (selector) => document.querySelector(selector); // shorter to write
const columns = [["todo", "To do"], ["doing", "Doing"], ["done", "Done"]];
const state = { user: null, tasks: new Map() }; // id → task, so updates are easy
let socket;
let retryDelay = 500; // milliseconds, grows after each failure

// ── Talking to the API ────────────────────────────────────────

async function api(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error("The server cannot be reached");
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(data?.error ?? "Something went wrong"), { status: response.status });
  return data;
}

// Every click goes through here, so every error ends up on the page.
async function run(action) {
  $("#message").textContent = "";
  try {
    await action();
  } catch (error) {
    if (error.status === 401 && state.user) return leave(); // the session is over
    $("#message").textContent = error.message;
  }
}

// ── Drawing ───────────────────────────────────────────────────

// A helper that builds elements. textContent keeps user text harmless.
function element(tag, { text, className, onclick, label } = {}, ...children) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  if (onclick) node.addEventListener("click", onclick);
  if (label) node.setAttribute("aria-label", label);
  node.append(...children);
  return node;
}

function card(task) {
  const position = columns.findIndex(([status]) => status === task.status);
  const move = (step, symbol) => {
    const target = columns[position + step];
    if (!target) return ""; // already in the first or last column
    return element("button", {
      text: symbol,
      className: "quiet",
      label: `Move ${task.title} to ${target[1]}`,
      onclick: () => run(() => api(`/tasks/${task.id}`, { method: "PATCH", body: { status: target[0] } })),
    });
  };
  const remove = task.owner === state.user.name // only comfort. The server checks it again.
    ? element("button", { text: "✕", className: "quiet", label: `Delete ${task.title}`, onclick: () => run(() => api(`/tasks/${task.id}`, { method: "DELETE" })) })
    : "";
  return element("article", {}, element("p", { text: task.title }), element("div", { className: "row" }, element("span", { text: task.owner, className: "owner" }), move(-1, "←"), move(1, "→"), remove));
}

function draw() {
  $("#welcome").hidden = Boolean(state.user);
  $("#board").hidden = !state.user;
  if (!state.user) return;

  const tasks = [...state.tasks.values()].sort((a, b) => a.id - b.id);
  $("#columns").replaceChildren(
    ...columns.map(([status, title]) => {
      const own = tasks.filter((task) => task.status === status);
      return element("section", {}, element("h2", { text: `${title} (${own.length})` }), ...own.map(card));
    }),
  );
}

// ── Live updates ──────────────────────────────────────────────

function listen() {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const line = new WebSocket(`${protocol}//${location.host}/live`); // the cookie goes along by itself
  socket = line;

  line.onopen = () => {
    retryDelay = 500;
    $("#line").textContent = `${state.user.name}, live`;
    run(loadTasks); // we may have missed something while we were away
  };
  line.onmessage = ({ data }) => {
    const event = JSON.parse(data);
    if (event.type === "task.saved") state.tasks.set(event.task.id, event.task);
    if (event.type === "task.deleted") state.tasks.delete(event.id);
    draw();
  };
  line.onclose = () => {
    if (socket !== line || !state.user) return; // closed on purpose
    $("#line").textContent = "reconnecting";
    setTimeout(() => { if (socket === line && state.user) listen(); }, retryDelay + Math.random() * 300); // backoff, plus a random bit
    retryDelay = Math.min(retryDelay * 2, 15_000);
  };
}

// ── Coming and going ──────────────────────────────────────────

async function loadTasks() {
  const { items } = await api("/tasks");
  state.tasks = new Map(items.map((task) => [task.id, task]));
  draw();
}
function enter(user) {
  state.user = user;
  draw();
  listen();
}
function leave() {
  state.user = null;
  state.tasks.clear();
  socket?.close();
  draw();
}

$("#auth").addEventListener("submit", (event) => {
  event.preventDefault();
  const action = event.submitter?.value ?? "login"; // which of the two buttons was it?
  const body = Object.fromEntries(new FormData(event.target)); // { name, password }
  run(async () => {
    enter(await api(`/auth/${action}`, { method: "POST", body }));
    event.target.reset();
  });
});
$("#add").addEventListener("submit", (event) => {
  event.preventDefault();
  run(async () => {
    await api("/tasks", { method: "POST", body: { title: event.target.elements.title.value } });
    event.target.reset();
  });
});
$("#logout").addEventListener("click", () => run(async () => { await api("/auth/logout", { method: "POST" }); leave(); }));

// Is there still a session from last time?
api("/auth/me").then(enter, draw);
