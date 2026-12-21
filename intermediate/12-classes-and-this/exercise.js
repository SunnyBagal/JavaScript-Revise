// ══════════════════════════════════════════════════════════════
//  EXERCISE 12 · CLASSES AND THIS
//  Run: bun intermediate/12-classes-and-this/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     class, constructor, #private, getters, extends, static
//  USES AGAIN   array methods (08), copying (09), throwing errors (10), private state (11)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Finish this error class. It extends Error and has a status.
//    name must be "HttpError". HttpError.notFound("User") builds
//    a 404 with the message "User not found".
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    // your code here
  }

  static notFound(what) {
    // your code here
  }
}

// 2. A Store keeps a private list of items, each with its own id.
//      create(data)       add { id, ...data } and return it. Ids start at 1.
//      get(id)            return the item, or throw HttpError.notFound("Item")
//      update(id, data)   change only the given keys and return the new item
//      remove(id)         delete it. Throw the same 404 when it is missing.
//      count              a getter with the number of items
//    You are writing the storage layer of every API you will build later.
class Store {
  #items = [];
  #nextId = 1;

  create(data) {
    // your code here
  }

  get(id) {
    // your code here
  }

  update(id, data) {
    // your code here
  }

  remove(id) {
    // your code here
  }

  get count() {
    // your code here
  }
}

// 3. TodoStore extends Store. create(title) stores { title, done: false }.
//    complete(id) sets done to true and returns the todo.
class TodoStore extends Store {
  create(title) {
    // your code here
  }

  complete(id) {
    // your code here
  }
}

// ── Checks: do not change anything below ──────────────────────
const attempt = (action) => { try { return action(); } catch (error) { return `${error.name} ${error.status} ${error.message}`; } };

check("1. HttpError.notFound", () => attempt(() => { throw HttpError.notFound("User"); }), "HttpError 404 User not found");
check("2a. create and get", () => { const s = new Store(); s.create({ n: "a" }); s.create({ n: "b" }); return [s.get(2), s.count]; }, [{ id: 2, n: "b" }, 2]);
check("2b. update keeps the other keys", () => { const s = new Store(); s.create({ n: "a", size: 1 }); s.update(1, { size: 5 }); return s.get(1); }, { id: 1, n: "a", size: 5 });
check("2c. remove, then 404. Ids are never reused", () => { const s = new Store(); s.create({}); s.remove(1); return [attempt(() => s.remove(1)), s.create({}).id]; }, ["HttpError 404 Item not found", 2]);
check("3. TodoStore", () => { const t = new TodoStore(); t.create("learn closures"); return t.complete(1); }, { id: 1, title: "learn closures", done: true });
