// ══════════════════════════════════════════════════════════════
//  EXERCISE 22 · TYPESCRIPT
//  Run: bun intermediate/22-typescript/exercise.ts
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     types, unions, generics, unknown
//  USES AGAIN   groupBy (08), classes (12), Map (13), promises (17), events (21)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.ts, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

//
// Two tools grade you here:
//    bun intermediate/22-typescript/exercise.ts    does it work?
//    bunx tsc                                      are the types right?

type Task = { id: number; title: string; status: "todo" | "doing" | "done" };

// 1. Make a type TaskInput: a Task without its id. Use Omit.
//    Then replace `any` with it, here and in exercise 2.
// your code here

// 2. Add an id to the input and return a Task.
function createTask(id: number, input: any): Task {
  // your code here
}

// 3. Count tasks per status. All three statuses must be in the result.
//    Record<A, B> is an object whose keys are A and whose values are B.
function countByStatus(tasks: Task[]): Record<Task["status"], number> {
  // your code here
}

// 4. A generic store that works for every type with an id.
//      save(item)   add or replace       get(id)   the item, or undefined
//      all()        every item, sorted by id
class Repository<T extends { id: number }> {
  #items = new Map<number, T>();

  save(item: T): void {
    // your code here
  }

  get(id: number): T | undefined {
    // your code here
  }

  all(): T[] {
    // your code here
  }
}

// 5. `data` comes from a request, so nothing is known about it.
//    Return { ok: true, value } when it has a title (non-empty string) and a valid
//    status, otherwise { ok: false, error: "Invalid task" }.
type Parsed = { ok: true; value: Omit<Task, "id"> } | { ok: false; error: string };

function parseTask(data: unknown): Parsed {
  // your code here
}

// ── Checks: do not change anything below ──────────────────────
const tasks: Task[] = [{ id: 2, title: "b", status: "done" }, { id: 1, title: "a", status: "todo" }];

check("1 + 2. createTask", () => createTask(1, { title: "learn types", status: "todo" }), { id: 1, title: "learn types", status: "todo" });
check("3. counts, with zeros", () => countByStatus(tasks), { todo: 1, doing: 0, done: 1 });
check("4. repository", () => { const repo = new Repository<Task>(); tasks.forEach((task) => repo.save(task)); repo.save({ id: 2, title: "b2", status: "done" }); return [repo.get(2)?.title, repo.all().map((task) => task.id)]; }, ["b2", [1, 2]]);
check("5. unknown data", () => [parseTask({ title: "x", status: "todo", hack: 1 }), parseTask({ title: "", status: "todo" }), parseTask({ title: "x", status: "later" }), parseTask(null)], [{ ok: true, value: { title: "x", status: "todo" } }, { ok: false, error: "Invalid task" }, { ok: false, error: "Invalid task" }, { ok: false, error: "Invalid task" }]);
