// ══════════════════════════════════════════════════════════════
//  SOLUTION 14 · REGEX AND DATES
//  Run: bun intermediate/14-regex-and-dates/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     test, match, replace, Date, ISO text, timestamps
//  USES AGAIN   destructuring (09), throw (10), reduce (08), Map (13)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

const MINUTE = 60_000;

// 1. A username has 3 to 16 characters: small letters, digits or _ .
//    It has to start with a letter.
function isUsername(text) {
  return /^[a-z][a-z0-9_]{2,15}$/.test(text); // 1 letter + 2 to 15 more = 3 to 16
}

// 2. Parse one line of a server log into an object. Throw Error("Bad line") when it
//    does not fit.
//    "2026-01-05T10:00:00Z GET /users 200 35ms"
//      → { time: a Date, method: "GET", path: "/users", status: 200, ms: 35 }
function parseLog(line) {
  const match = line.match(/^(?<time>\S+) (?<method>[A-Z]+) (?<path>\S+) (?<status>\d{3}) (?<ms>\d+)ms$/);
  if (!match) throw new Error("Bad line"); // match gives null when nothing fits

  const { time, method, path, status, ms } = match.groups;
  return { time: new Date(time), method, path, status: Number(status), ms: Number(ms) }; // groups are always text
}

// 3. Return the average ms per path: { "/users": 40, "/login": 100 }
//    Skip bad lines. Use parseLog.
function averagePerPath(lines) {
  const times = new Map(); // path → list of ms
  for (const line of lines) {
    try {
      const { path, ms } = parseLog(line);
      times.set(path, [...(times.get(path) ?? []), ms]);
    } catch {
      // a broken line is expected in real logs, so we move on
    }
  }

  const averages = {};
  for (const [path, list] of times) {
    averages[path] = list.reduce((sum, ms) => sum + ms, 0) / list.length;
  }
  return averages;
}

// 4. A login token was created at `createdAt` (a Date) and lives 15 minutes.
//    Is it expired at `now` (also a Date)?
function isExpired(createdAt, now) {
  return now - createdAt >= 15 * MINUTE; // date - date = milliseconds
}

// 5. "just now" under 1 minute, "5 min ago" under 1 hour, otherwise "3 h ago".
function timeAgo(date, now) {
  const minutes = Math.floor((now - date) / MINUTE);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} h ago`;
}

// ── Checks: do not change anything below ──────────────────────
const at = (time) => new Date(`2026-01-05T${time}Z`);

check("1. usernames", () => ["asha_01", "1asha", "ab", "Asha", "asha!x"].map(isUsername), [true, false, false, false, false]);
check("2a. a log line", () => parseLog("2026-01-05T10:00:00Z GET /users 200 35ms"), { time: at("10:00:00"), method: "GET", path: "/users", status: 200, ms: 35 });
check("2b. a bad line throws", () => { try { return parseLog("hello"); } catch (error) { return error.message; } }, "Bad line");
check("3. averages", () => averagePerPath(["2026-01-05T10:00:00Z GET /users 200 30ms", "broken", "2026-01-05T10:00:01Z GET /users 200 50ms", "2026-01-05T10:00:02Z POST /login 401 100ms"]), { "/users": 40, "/login": 100 });
check("4. expiry", () => [isExpired(at("10:00:00"), at("10:14:59")), isExpired(at("10:00:00"), at("10:15:00"))], [false, true]);
check("5. time ago", () => [timeAgo(at("10:00:00"), at("10:00:30")), timeAgo(at("10:00:00"), at("10:05:10")), timeAgo(at("10:00:00"), at("13:20:00"))], ["just now", "5 min ago", "3 h ago"]);
