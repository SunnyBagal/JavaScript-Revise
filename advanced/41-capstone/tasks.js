// The API for tasks (lesson 24). Everybody who is logged in shares one board.
// Rules: all may see, add and move tasks. Only the owner may delete one.
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import * as z from "zod";
import { validate } from "./middleware.js";

const Status = z.enum(["todo", "doing", "done"]);
const Title = z.string().trim().min(1, "Please write a title").max(120);
const NewTask = z.object({ title: Title });
const TaskPatch = z
  .object({ title: Title, status: Status })
  .partial() // both may be missing...
  .refine((patch) => Object.keys(patch).length > 0, "Nothing to change"); // ...but not both together

// Ids from a URL are text. "abc" becomes a 404 and never reaches the database.
export function readId(c) {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw new HTTPException(404, { message: "Task not found" });
  return id;
}

export function createTasks({ sql, publish }) {
  const routes = new Hono();

  // One place that says what a task looks like from the outside.
  const load = async (id) => {
    const [task] = await sql`
      SELECT tasks.id, tasks.title, tasks.status, users.name AS owner
      FROM capstone.tasks JOIN capstone.users ON users.id = tasks.owner_id
      WHERE tasks.id = ${id}
    `;
    return task;
  };

  routes.get("/", async (c) => {
    // One query with a JOIN, and not one query per task (lesson 26).
    const tasks = await sql`
      SELECT tasks.id, tasks.title, tasks.status, users.name AS owner
      FROM capstone.tasks JOIN capstone.users ON users.id = tasks.owner_id
      ORDER BY tasks.id
      LIMIT 500
    `;
    return c.json({ items: tasks });
  });

  routes.post("/", validate(NewTask), async (c) => {
    const [{ id }] = await sql`
      INSERT INTO capstone.tasks (title, owner_id)
      VALUES (${c.get("body").title}, ${c.get("user").id}) RETURNING id
    `; // the owner comes from the session, never from the body
    const task = await load(id);
    await publish({ type: "task.saved", task }); // tell every open window
    return c.json(task, 201);
  });

  routes.patch("/:id", validate(TaskPatch), async (c) => {
    const id = readId(c);
    // sql(object) turns { status: "done" } into: status = 'done'. The keys are safe,
    // because Zod lets only title and status through.
    const { count } = await sql`UPDATE capstone.tasks SET ${sql(c.get("body"))}, updated_at = now() WHERE id = ${id}`;
    if (count === 0) throw new HTTPException(404, { message: "Task not found" });
    const task = await load(id);
    await publish({ type: "task.saved", task });
    return c.json(task);
  });

  routes.delete("/:id", async (c) => {
    const id = readId(c);
    const task = await load(id);
    if (!task) throw new HTTPException(404, { message: "Task not found" });
    // Everybody can see the task, so a 403 gives nothing away here (compare lesson 33).
    if (task.owner !== c.get("user").name) throw new HTTPException(403, { message: "Only the owner can delete this" });

    await sql`DELETE FROM capstone.tasks WHERE id = ${id} AND owner_id = ${c.get("user").id}`;
    await publish({ type: "task.deleted", id });
    return c.body(null, 204);
  });

  return routes;
}
