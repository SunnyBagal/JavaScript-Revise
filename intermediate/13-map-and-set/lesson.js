// ══════════════════════════════════════════════════════════════
//  LESSON 13 · MAP AND SET
//  Run: bun intermediate/13-map-and-set/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Map finds a value by key instantly. Set keeps values unique.
//
//  PICTURE   Finding one user among 1,000,000
//
//      Array.find   [ ? ][ ? ][ ? ][ ? ] ...   looks at them one by one
//      Map.get      key ──▶ value              jumps straight there

// ── 1. Set: every value once ──────────────────────────────────

console.log("1. Set");

const online = new Set(); // starts empty
online.add("Asha");
online.add("Ravi");
online.add("Asha"); // already in there, nothing happens

console.log(online.size); // 2   it is size here, not length
console.log(online.has("Asha")); // true
online.delete("Ravi");
console.log([...online]); // [ 'Asha' ]  spread turns a Set into an array

// The shortest way to remove duplicates. You wrote this by hand in lesson 06.
console.log([...new Set(["js", "api", "js"])]); // [ 'js', 'api' ]

// Compare two groups.
const canRead = new Set(["asha", "ravi", "meera"]);
const canWrite = new Set(["meera", "kabir"]);
console.log([...canRead.intersection(canWrite)]); // [ 'meera' ]  in both
console.log([...canRead.difference(canWrite)]); // [ 'asha', 'ravi' ]  only in the first

// ── 2. Map: key → value ───────────────────────────────────────

console.log("\n2. Map");

const sessions = new Map();
sessions.set("token-1", { user: "Asha" }); // store
sessions.set("token-2", { user: "Ravi" });

console.log(sessions.get("token-1").user); // Asha
console.log(sessions.get("nope")); // undefined
console.log(sessions.has("token-2")); // true
sessions.delete("token-2");
console.log(sessions.size); // 1

// A Map remembers the order in which keys were added.
for (const [token, session] of sessions) {
  console.log(token, session);
}

// ── 3. Object or Map? ─────────────────────────────────────────
//
//    OBJECT                             MAP
//    fixed, known keys                  keys come and go while running
//    { name, age, email }               token → session, id → socket
//    turns into JSON                    does not turn into JSON
//    keys are strings                   keys can be anything, also objects
//
// Why it matters: on a server, use a Map for anything keyed by user input.
// A key such as "constructor" exists on every plain object, not on a Map.
console.log("\n3. The surprise in plain objects");
console.log("constructor" in {}); // true
console.log(new Map().has("constructor")); // false

// ── 4. An index ───────────────────────────────────────────────

console.log("\n4. Build an index once, look up many times");

const users = [
  { id: 7, name: "Asha" },
  { id: 9, name: "Ravi" },
];
const orders = [
  { item: "pen", userId: 9 },
  { item: "bag", userId: 7 },
];

// new Map takes a list of [key, value] pairs.
const usersById = new Map(users.map((user) => [user.id, user]));

// One jump per order, instead of searching the whole user list every time.
const report = orders.map((order) => `${usersById.get(order.userId).name}: ${order.item}`);
console.log(report); // [ 'Ravi: pen', 'Asha: bag' ]
// Why: databases do exactly this. It is called an index, you meet it in lesson 26.

// ── 5. Grouping ───────────────────────────────────────────────

console.log("\n5. Object.groupBy");

// The reduce from lesson 08, now built in.
const byLength = Object.groupBy(["get", "post", "put"], (method) => `${method.length} letters`);
console.log(byLength); // 3 letters: get, put    4 letters: post

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    map["key"] = 1         sets a property on the object. Use map.set
//    map.get(1) / get("1")  a number key and a string key are different
//    JSON.stringify(map)    gives {}. Use Object.fromEntries(map) first
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    Set   add has delete size         "is it in there?"
//    Map   set get has delete size     "what belongs to this key?"
//
//  NEXT  Open exercise.js in this folder.
