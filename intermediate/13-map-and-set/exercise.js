// ══════════════════════════════════════════════════════════════
//  EXERCISE 13 · MAP AND SET
//  Run: bun intermediate/13-map-and-set/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     Set, Map, index lookups
//  USES AGAIN   array methods (08), spread (09), closures (11), classes (12)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return the values that appear more than once, each only once.
//    duplicates([1, 2, 2, 3, 1]) → [2, 1]  (in the order the repeat was found)
function duplicates(list) {
  // your code here
}

// 2. Add the author's name to every post. Build a Map first, do not search with find.
//    [{ title, authorId }] + [{ id, name }] → [{ title, author: "Asha" }]
//    When the author is unknown, use "deleted user".
function withAuthors(posts, users) {
  // your code here
}

// 3. A chat server keeps track of who is in which room.
//      join(room, user), leave(room, user), members(room) → sorted array
//    An empty room must be deleted, so roomCount goes down again.
class Rooms {
  #rooms = new Map(); // room name → Set of users

  join(room, user) {
    // your code here
  }

  leave(room, user) {
    // your code here
  }

  members(room) {
    // your code here
  }

  get roomCount() {
    // your code here
  }
}

// 4. An LRU cache holds at most `max` entries. When it is full, the entry that
//    was not used for the longest time is thrown out. get() counts as "used".
//    Return { get, set }. Hint: a Map keeps insertion order, so the oldest key
//    is map.keys().next().value. To make a key the newest, delete it and set it again.
function createLru(max) {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
check("1. duplicates", () => duplicates([1, 2, 2, 3, 1, 2]), [2, 1]);
check("2. posts with authors", () => withAuthors([{ title: "A", authorId: 2 }, { title: "B", authorId: 5 }], [{ id: 1, name: "Asha" }, { id: 2, name: "Ravi" }]), [{ title: "A", author: "Ravi" }, { title: "B", author: "deleted user" }]);
check("3. rooms open and close", () => { const r = new Rooms(); r.join("js", "ravi"); r.join("js", "asha"); r.join("js", "asha"); r.join("go", "ravi"); const before = [r.members("js"), r.roomCount]; r.leave("go", "ravi"); r.leave("nope", "x"); return [...before, r.roomCount, r.members("go")]; }, [["asha", "ravi"], 2, 1, []]);
check("4. LRU drops the least used", () => { const c = createLru(2); c.set("a", 1); c.set("b", 2); c.get("a"); c.set("c", 3); return [c.get("a"), c.get("b"), c.get("c")]; }, [1, undefined, 3]);
