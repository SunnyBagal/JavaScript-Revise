// The lesson list, the "next" card and the numbers at the top.

const byId = (id) => document.getElementById(id);

// The first thing in course order that is not done yet.
const nextPart = () => PARTS.find((part) => !store.done.has(part.key));
const lessonOf = (part) => LESSONS.find((lesson) => lesson.parts.includes(part));

// Open on the level you are working on.
let openLevel = nextPart() ? lessonOf(nextPart()).level : LEVELS.at(-1).name;

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

// ── Numbers ───────────────────────────────────────────────────

function drawNumbers() {
  const today = activity(1)[0];
  byId("total").textContent = `${store.done.size} of ${PARTS.length}`;
  byId("today").textContent = today.lesson + today.exercise;
  byId("streak").textContent = plural(streak(), "day");
}

// ── What comes next ───────────────────────────────────────────

function drawNext() {
  const part = nextPart();
  byId("next").hidden = !part;
  if (!part) return;
  const { id, title } = lessonOf(part);
  byId("next-title").textContent = `${id} ${title}, ${part.kind}`;
  byId("next-title").href = part.file;
  byId("next-command").textContent = part.command;
}

// Works on a page opened from disk as well, where the newer clipboard may be blocked.
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = element("textarea", { style: "position:fixed;opacity:0" });
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}
byId("copy").addEventListener("click", async () => {
  await copy(byId("next-command").textContent);
  byId("copy").textContent = "Copied";
  setTimeout(() => { byId("copy").textContent = "Copy"; }, 1200); // lesson 15
});

// ── Tabs ──────────────────────────────────────────────────────

function openTab(name, focus = false) {
  openLevel = name;
  drawList();
  if (focus) byId("tabs").querySelector('[aria-selected="true"]').focus();
}

function drawTabs() {
  byId("tabs").replaceChildren(
    ...LEVELS.map((level) => {
      const parts = level.lessons.flatMap((lesson) => lesson.parts);
      const selected = level.name === openLevel;
      const tab = element("button", { role: "tab", type: "button", "aria-selected": selected, "aria-controls": "lessons", tabindex: selected ? 0 : -1 },
        level.name, element("span", {}, `${countDone(parts)}/${parts.length}`));
      tab.addEventListener("click", () => openTab(level.name, true));
      return tab;
    }),
  );
}
byId("tabs").addEventListener("keydown", (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  const index = LEVELS.findIndex((level) => level.name === openLevel);
  openTab(LEVELS[(index + step + LEVELS.length) % LEVELS.length].name, true);
});

// ── The list ──────────────────────────────────────────────────

function drawLessons() {
  const level = LEVELS.find(({ name }) => name === openLevel);
  byId("lessons").replaceChildren(
    ...level.lessons.map((lesson) => {
      const finished = countDone(lesson.parts) === 2;
      const boxes = lesson.parts.map((part) => {
        const box = element("input", { type: "checkbox", id: part.key, "aria-label": `${lesson.title}, ${part.kind}` });
        box.checked = store.done.has(part.key);
        box.addEventListener("change", () => toggle(part, box.checked));
        return element("label", { class: part.kind }, box, part.kind === "lesson" ? "Lesson" : "Exercise");
      });
      return element("li", finished ? { class: "finished" } : {},
        element("span", { class: "number" }, lesson.id),
        element("a", { href: lesson.parts[0].file, target: "_blank" }, lesson.title),
        ...boxes);
    }),
  );
}

function drawList() {
  // Drawing replaces the boxes, so remember which one had the focus.
  const focused = document.activeElement?.id;
  drawTabs();
  drawLessons();
  if (VALID_KEYS.has(focused)) byId(focused)?.focus();
}

// ── Ticking, with a way back ──────────────────────────────────

let undoTimer;

function toggle(part, isDone) {
  const oldDate = store.done.get(part.key); // needed to bring back the original day
  store.set(part.key, isDone);

  // Removing a tick deletes the day it was finished, so offer to undo that.
  byId("undo").hidden = isDone;
  clearTimeout(undoTimer);
  if (isDone) return;
  byId("undo-text").textContent = `Removed ${lessonOf(part).title}, ${part.kind}`;
  byId("undo-button").onclick = () => {
    store.set(part.key, true, oldDate);
    byId("undo").hidden = true;
  };
  undoTimer = setTimeout(() => { byId("undo").hidden = true; }, 6000);
}
