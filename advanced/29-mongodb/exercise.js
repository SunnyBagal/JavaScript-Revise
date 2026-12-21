// ══════════════════════════════════════════════════════════════
//  EXERCISE 29 · MONGODB
//  Run: bun advanced/29-mongodb/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     documents, $ operators, aggregation, unique indexes
//  USES AGAIN   regex (14), REST (24), Zod (25), atomic updates (27)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

//
// First: docker compose up -d
import { Hono } from "hono";
import { MongoClient, ObjectId } from "mongodb";
import * as z from "zod";

const client = new MongoClient(process.env.MONGO_URL ?? "mongodb://localhost:27017", { serverSelectionTimeoutMS: 3000 });
const recipes = client.db("exercise29").collection("recipes");
await recipes.deleteMany({});

// 1. Search recipes. Every option may be missing:
//      tag          the recipe has this tag
//      maxMinutes   it takes at most this long
//    Return [{ title, minutes }], fastest first, without _id.
async function search({ tag, maxMinutes } = {}) {
  // your code here
}

// 2. A user rates a recipe from 1 to 5. Push { user, stars } into `ratings`.
//    Each user may rate once: return true when it was stored, false when this user
//    has rated before. One atomic update.
//    Hint: { "ratings.user": { $ne: user } } in the filter = not in the list yet.
async function rate(id, user, stars) {
  // your code here
}

// 3. The best recipes: [{ title, average, votes }], highest average first.
//    Recipes without ratings are left out. Use aggregate.
//    Steps: $unwind ratings → $group by title with $avg and $sum → $sort → $project
async function topRated() {
  // your code here
}

// 4. The API.
//      POST /recipes      { title, minutes, tags } → 201 { id }, or 400
//                         Also store an empty list `ratings`.
//      GET /recipes/:id   200 { id, title, minutes, tags }, or 404.
//                         An id that is not even valid is a 404 too, never a 500.
const app = new Hono();
// your code here

// ── Checks: do not change anything below ──────────────────────
const call = async (method, path, body) => { const response = await app.request(path, { method, body: body && JSON.stringify(body) }); return [response.status, await response.json()]; };
const { insertedIds: ids } = await recipes.insertMany([
  { title: "Dal", minutes: 40, tags: ["veg", "indian"], ratings: [] },
  { title: "Omelette", minutes: 10, tags: ["quick"], ratings: [] },
  { title: "Poha", minutes: 20, tags: ["veg", "quick"], ratings: [] },
]);

check("1. search with any mix of options", async () => [await search({ tag: "veg", maxMinutes: 30 }), (await search()).map((recipe) => recipe.title)], [[{ title: "Poha", minutes: 20 }], ["Omelette", "Poha", "Dal"]]);
check("2. one vote per user, even at the same moment", async () => { const votes = await Promise.all([rate(ids[0], "asha", 5), rate(ids[0], "asha", 1), rate(ids[0], "ravi", 4), rate(ids[2], "asha", 3)]); return [votes.filter(Boolean).length, (await recipes.findOne({ _id: ids[0] })).ratings.length]; }, [3, 2]);
check("3. top rated", async () => { await recipes.updateOne({ _id: ids[0] }, { $set: { ratings: [{ user: "a", stars: 5 }, { user: "b", stars: 4 }] } }); return topRated(); }, [{ average: 4.5, votes: 2, title: "Dal" }, { average: 3, votes: 1, title: "Poha" }]);
check("4a. create and read", async () => { const [status, { id }] = await call("POST", "/recipes", { title: " Chai ", minutes: 8 }); const [, recipe] = await call("GET", `/recipes/${id}`); return [status, recipe.title, recipe.tags, recipe.id === id]; }, [201, "Chai", [], true]);
check("4b. bad input and bad ids", async () => [(await call("POST", "/recipes", { title: "x", minutes: "8" }))[0], (await call("GET", "/recipes/abc"))[0], (await call("GET", "/recipes/65f000000000000000000000"))[0]], [400, 404, 404]);
