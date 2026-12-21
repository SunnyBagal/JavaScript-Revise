// ══════════════════════════════════════════════════════════════
//  SOLUTION 09 · DESTRUCTURING AND COPYING
//  Run: bun beginner/09-destructuring-and-copying/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     spread, rest, destructuring, references
//  USES AGAIN   functions (05), arrays (06), objects (07), map and filter (08)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// 1. Return a new user with the changes applied. The original must stay the same.
//    updateUser({ name: "Asha", age: 24 }, { age: 25 }) → { name: "Asha", age: 25 }
function updateUser(user, changes) {
  return { ...user, ...changes }; // changes come last, so they win
}

// 2. Return the user without the password. Use rest in destructuring.
function toPublicUser(user) {
  const { password, ...publicUser } = user; // take password out, keep the rest
  return publicUser;
}

// 3. Return a NEW list where the todo with this id has done: true.
//    All other todos stay as they are. Use map and spread.
function completeTodo(todos, id) {
  return todos.map((todo) =>
    todo.id === id
      ? { ...todo, done: true } // the match becomes a changed copy
      : todo, // everything else passes through
  );
}

// 4. Accept an options object. Defaults: page = 1, limit = 20.
//    describe({ limit: 5 }) → "page 1, 5 per page"
//    Hint: change the parameter itself into a destructuring pattern.
function describe(options) {
  const { page = 1, limit = 20 } = options; // the same pattern also fits in the ( )
  return `page ${page}, ${limit} per page`;
}

// 5. Accept any number of tag lists and return one list without duplicates.
//    mergeTags(["js"], ["api", "js"]) → ["js", "api"]
//    The three dots are already in place. `lists` is an array of arrays.
function mergeTags(...lists) {
  return lists
    .reduce((all, list) => [...all, ...list], []) // many lists → one list
    .filter((tag, index, all) => all.indexOf(tag) === index); // first time only
}

// ── Checks: do not change anything below ──────────────────────
const asha = { name: "Asha", age: 24 };
const todos = [{ id: 1, done: false }, { id: 2, done: false }];

check("1. updated copy, original untouched", () => [updateUser(asha, { age: 25 }), asha], [{ name: "Asha", age: 25 }, { name: "Asha", age: 24 }]);
check("2. the password is gone", () => toPublicUser({ id: 1, name: "Ravi", password: "secret" }), { id: 1, name: "Ravi" });
check("3. one todo is done, original untouched", () => [completeTodo(todos, 2), todos[1].done], [[{ id: 1, done: false }, { id: 2, done: true }], false]);
check("4. options with defaults", () => [describe({ limit: 5 }), describe({ page: 3 }), describe({})], ["page 1, 5 per page", "page 3, 20 per page", "page 1, 20 per page"]);
check("5. merged tags", () => mergeTags(["js"], ["api", "js"], ["ws"]), ["js", "api", "ws"]);
