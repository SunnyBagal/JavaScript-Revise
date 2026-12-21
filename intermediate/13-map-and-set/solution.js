// ══════════════════════════════════════════════════════════════
//  SOLUTION 13 · MAP AND SET
//  Run: bun intermediate/13-map-and-set/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     Set, Map, index lookups
//  USES AGAIN   array methods (08), spread (09), closures (11), classes (12)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return the values that appear more than once, each only once.
//    duplicates([1, 2, 2, 3, 1]) → [2, 1]  (in the order the repeat was found)
function duplicates(list) {
  const seen = new Set();
  const repeated = new Set(); // a Set, so a value found three times is listed once
  for (const item of list) {
    if (seen.has(item)) repeated.add(item);
    seen.add(item);
  }
  return [...repeated];
}

// 2. Add the author's name to every post. Build a Map first, do not search with find.
//    [{ title, authorId }] + [{ id, name }] → [{ title, author: "Asha" }]
//    When the author is unknown, use "deleted user".
function withAuthors(posts, users) {
  const namesById = new Map(users.map(({ id, name }) => [id, name])); // the index
  return posts.map(({ title, authorId }) => ({
    title,
    author: namesById.get(authorId) ?? "deleted user",
  }));
}

// 3. A chat server keeps track of who is in which room.
//      join(room, user), leave(room, user), members(room) → sorted array
//    An empty room must be deleted, so roomCount goes down again.
class Rooms {
  #rooms = new Map(); // room name → Set of users

  join(room, user) {
    if (!this.#rooms.has(room)) this.#rooms.set(room, new Set()); // first visitor opens it
    this.#rooms.get(room).add(user); // a Set: joining twice changes nothing
  }

  leave(room, user) {
    const members = this.#rooms.get(room);
    if (!members) return; // unknown room, nothing to do
    members.delete(user);
    if (members.size === 0) this.#rooms.delete(room); // or memory grows forever
  }

  members(room) {
    return [...(this.#rooms.get(room) ?? [])].toSorted();
  }

  get roomCount() {
    return this.#rooms.size;
  }
}

// 4. An LRU cache holds at most `max` entries. When it is full, the entry that
//    was not used for the longest time is thrown out. get() counts as "used".
//    Return { get, set }. Hint: a Map keeps insertion order, so the oldest key
//    is map.keys().next().value. To make a key the newest, delete it and set it again.
function createLru(max) {
  const entries = new Map(); // private, thanks to the closure
  return {
    get(key) {
      if (!entries.has(key)) return undefined;
      const value = entries.get(key);
      entries.delete(key); // remove and add again: now it is the newest
      entries.set(key, value);
      return value;
    },
    set(key, value) {
      entries.delete(key);
      entries.set(key, value);
      if (entries.size > max) entries.delete(entries.keys().next().value); // drop the oldest
    },
  };
}

// ── Checks: do not change anything below ──────────────────────
check("1. duplicates", () => duplicates([1, 2, 2, 3, 1, 2]), [2, 1]);
check("2. posts with authors", () => withAuthors([{ title: "A", authorId: 2 }, { title: "B", authorId: 5 }], [{ id: 1, name: "Asha" }, { id: 2, name: "Ravi" }]), [{ title: "A", author: "Ravi" }, { title: "B", author: "deleted user" }]);
check("3. rooms open and close", () => { const r = new Rooms(); r.join("js", "ravi"); r.join("js", "asha"); r.join("js", "asha"); r.join("go", "ravi"); const before = [r.members("js"), r.roomCount]; r.leave("go", "ravi"); r.leave("nope", "x"); return [...before, r.roomCount, r.members("go")]; }, [["asha", "ravi"], 2, 1, []]);
check("4. LRU drops the least used", () => { const c = createLru(2); c.set("a", 1); c.set("b", 2); c.get("a"); c.set("c", 3); return [c.get("a"), c.get("b"), c.get("c")]; }, [1, undefined, 3]);
