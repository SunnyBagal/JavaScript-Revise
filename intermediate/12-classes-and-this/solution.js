// ══════════════════════════════════════════════════════════════
//  SOLUTION 12 · CLASSES AND THIS
//  Run: bun intermediate/12-classes-and-this/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     class, constructor, #private, getters, extends, static
//  USES AGAIN   array methods (08), copying (09), throwing errors (10), private state (11)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Finish this error class. It extends Error and has a status.
//    name must be "HttpError". HttpError.notFound("User") builds
//    a 404 with the message "User not found".
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError"; // shown in logs instead of plain "Error"
    this.status = status;
  }

  static notFound(what) {
    return new HttpError(404, `${what} not found`); // one place for the wording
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
    const item = { id: this.#nextId++, ...data }; // use the number, then raise it
    this.#items.push(item);
    return item;
  }

  get(id) {
    const item = this.#items.find((entry) => entry.id === id);
    if (!item) throw HttpError.notFound("Item");
    return item;
  }

  update(id, data) {
    const updated = { ...this.get(id), ...data, id }; // get() throws the 404 for us
    this.#items = this.#items.map((entry) => (entry.id === id ? updated : entry));
    return updated;
  }

  remove(id) {
    this.get(id); // throws when it does not exist
    this.#items = this.#items.filter((entry) => entry.id !== id);
  }

  get count() {
    return this.#items.length;
  }
}

// 3. TodoStore extends Store. create(title) stores { title, done: false }.
//    complete(id) sets done to true and returns the todo.
class TodoStore extends Store {
  create(title) {
    return super.create({ title, done: false }); // the parent does the real work
  }

  complete(id) {
    return this.update(id, { done: true }); // inherited method
  }
}

// ── Checks: do not change anything below ──────────────────────
const attempt = (action) => { try { return action(); } catch (error) { return `${error.name} ${error.status} ${error.message}`; } };

check("1. HttpError.notFound", () => attempt(() => { throw HttpError.notFound("User"); }), "HttpError 404 User not found");
check("2a. create and get", () => { const s = new Store(); s.create({ n: "a" }); s.create({ n: "b" }); return [s.get(2), s.count]; }, [{ id: 2, n: "b" }, 2]);
check("2b. update keeps the other keys", () => { const s = new Store(); s.create({ n: "a", size: 1 }); s.update(1, { size: 5 }); return s.get(1); }, { id: 1, n: "a", size: 5 });
check("2c. remove, then 404. Ids are never reused", () => { const s = new Store(); s.create({}); s.remove(1); return [attempt(() => s.remove(1)), s.create({}).id]; }, ["HttpError 404 Item not found", 2]);
check("3. TodoStore", () => { const t = new TodoStore(); t.create("learn closures"); return t.complete(1); }, { id: 1, title: "learn closures", done: true });
