// Saves your progress in this browser. localStorage survives closing the page and
// restarting the computer. It is a small Map from text to text (lessons 07 and 13).
//
//    { "01:lesson": "2026-12-21T09:30:00.000Z", ... }     what → when it was finished

const STORAGE_KEY = "javascript-course-progress";
const VALID_KEYS = new Set(PARTS.map((part) => part.key));

const store = {
  done: new Map(), // key → Date
  listeners: [],

  // Keep only known keys with real dates. Data from a file or an older version of
  // this page may contain anything.
  clean(data) {
    return new Map(
      Object.entries(data ?? {})
        .filter(([key]) => VALID_KEYS.has(key))
        .map(([key, time]) => [key, new Date(time)])
        .filter(([, date]) => !Number.isNaN(date.getTime())),
    );
  },

  load() {
    try {
      this.done = this.clean(JSON.parse(localStorage.getItem(STORAGE_KEY)));
    } catch {
      this.done = new Map(); // nothing saved yet, or it cannot be read
    }
  },

  // Save first, then tell every part of the page to draw itself again.
  commit() {
    localStorage.setItem(STORAGE_KEY, this.toJson());
    this.notify();
  },
  notify() {
    for (const listener of this.listeners) listener();
  },

  // Pass a date to restore an old tick. Without one, it was finished right now.
  set(key, isDone, date = new Date()) {
    if (isDone) this.done.set(key, date);
    else this.done.delete(key);
    this.commit();
  },
  replace(data) {
    this.done = this.clean(data);
    this.commit();
  },
  toJson() {
    return JSON.stringify(Object.fromEntries(this.done)); // dates become ISO text
  },
};

store.load();

// Another tab has changed something: load it, and draw again.
addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY) return;
  store.load();
  store.notify();
});

// ── Questions about the progress ──────────────────────────────

// "2026-12-21" in YOUR time zone. toISOString would use UTC, and evenings in India
// or mornings in America could land on the wrong day.
const dayKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// setDate handles the end of months, and days with 23 or 25 hours.
const addDays = (date, days) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const partByKey = new Map(PARTS.map((part) => [part.key, part]));

// One entry per day, oldest first, days without work included: { date, lesson, exercise }
function activity(days, end = new Date()) {
  const list = Array.from({ length: days }, (_, index) => ({ date: addDays(end, index - days + 1), lesson: 0, exercise: 0 }));
  const byDay = new Map(list.map((entry) => [dayKey(entry.date), entry]));
  for (const [key, date] of store.done) {
    const entry = byDay.get(dayKey(date));
    if (entry) entry[partByKey.get(key).kind]++;
  }
  return list;
}

// Days in a row. Today does not break the row as long as yesterday counted.
function streak() {
  const days = new Set([...store.done.values()].map(dayKey));
  let day = new Date();
  if (!days.has(dayKey(day))) day = addDays(day, -1);
  let count = 0;
  while (days.has(dayKey(day))) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

const countDone = (parts) => parts.filter((part) => store.done.has(part.key)).length;
const percent = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100));
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
