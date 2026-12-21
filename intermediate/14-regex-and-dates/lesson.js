// ══════════════════════════════════════════════════════════════
//  LESSON 14 · REGEX AND DATES
//  Run: bun intermediate/14-regex-and-dates/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A regex describes what text looks like. A Date is one moment in time.
//
//  PICTURE   /^\d{4}-\d{2}$/   read it piece by piece
//
//      ^        start of the text
//      \d{4}    exactly 4 digits
//      -        a dash
//      \d{2}    exactly 2 digits
//      $        end of the text
//
//      "2026-12"    ✅        "26-12"    ❌

// ── 1. test: does it match? ───────────────────────────────────

console.log("1. test");

const isMonth = /^\d{4}-\d{2}$/; // a regex lives between two slashes
console.log(isMonth.test("2026-12")); // true
console.log(isMonth.test("on 2026-12 maybe")); // false, because of ^ and $
// Why ^ and $ matter: without them, a match anywhere in the text is enough.
// That turns a validation check into an open door.

//    \d  digit         +    one or more       [abc]    one of these
//    \w  letter,       *    zero or more      [^abc]   none of these
//        digit, _      ?    optional          a|b      a or b
//    \s  space         {2}  exactly two       .        any character

// ── 2. match: take pieces out ─────────────────────────────────

console.log("\n2. match with named groups");

const line = "GET /users/42 200";

// (?<name>...) captures a part and gives it a name.
const pattern = /^(?<method>[A-Z]+) (?<path>\S+) (?<status>\d{3})$/;
const { method, path, status } = line.match(pattern).groups; // destructuring (lesson 09)
console.log(method, path, Number(status)); // GET /users/42 200

console.log("no log line".match(pattern)); // null  so check before using .groups

// ── 3. replace and matchAll ───────────────────────────────────

console.log("\n3. replace and matchAll");

// g = global: every match, not just the first. i = ignore capitals.
console.log("card 4111 1111".replace(/\d/g, "*")); // card **** ****

const text = "ping @asha and @ravi";
console.log([...text.matchAll(/@(\w+)/g)].map((match) => match[1])); // [ 'asha', 'ravi' ]

// "My First Post!" → "my-first-post", used in web addresses
const slug = "My First Post!".toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
console.log(slug);

// ── 4. Dates ──────────────────────────────────────────────────

console.log("\n4. Dates");

//    one moment, many ways to write it
//
//    1766313000000                milliseconds since 1 Jan 1970 (a timestamp)
//    2025-12-21T10:30:00.000Z     ISO text in UTC. Z means UTC.
//    21 Dec 2025 at 4:00 PM       how a person in India reads the same moment

const meeting = new Date("2025-12-21T10:30:00Z");
console.log(meeting.getTime()); // 1766313000000
console.log(meeting.toISOString()); // the format for APIs and databases

// Rule used everywhere: store and send UTC, convert only when showing it.
const forIndia = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
console.log(forIndia.format(meeting)); // 21 Dec 2025 at 4:00 PM

// ── 5. Calculating with time ──────────────────────────────────

console.log("\n5. Calculating");

// Give long numbers a name, and use _ to make them readable.
const MINUTE = 60_000; // in milliseconds
const DAY = 24 * 60 * MINUTE;

const expiresAt = new Date(meeting.getTime() + 15 * MINUTE);
console.log(expiresAt.toISOString()); // 15 minutes later

const newYear = new Date("2026-01-01T00:00:00Z");
console.log(Math.ceil((newYear - meeting) / DAY)); // 11  subtracting gives milliseconds

console.log(newYear > meeting); // true  dates can be compared

// Date.now() is the current timestamp. Measuring how long something takes:
const start = performance.now(); // more precise than Date.now()
for (let i = 0; i < 1e6; i++); // some work
console.log(`took ${(performance.now() - start).toFixed(1)} ms`);

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    new Date(2026, 0, 1)      months start at 0, so 0 is January
//    dateA === dateB           two objects. Compare getTime()
//    regex for a full email    impossible to get right. Use Zod (lesson 25)
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    test      yes or no             toISOString   for machines
//    match     take parts out        Intl          for people
//    replace   change text           getTime       for maths
//
//  NEXT  Open exercise.js in this folder.
