// ══════════════════════════════════════════════════════════════
//  LESSON 29 · MONGODB
//  First: docker compose up -d
//  Run:   bun advanced/29-mongodb/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   MongoDB stores documents that look like JavaScript objects.
//
//  PICTURE   The same blog post
//
//      POSTGRESQL: three tables             MONGODB: one document
//
//      posts      id, title                 {
//      comments   id, post_id, text           title: "Hello",
//      post_tags  post_id, tag                tags: ["js", "api"],
//                                             comments: [ { by: "Ravi", text: "Nice" } ]
//      put together with JOIN               }   read in one go
//
//      table → collection      row → document      column → field

import { MongoClient, ObjectId } from "mongodb"; // the official driver

// ── 1. Connect ────────────────────────────────────────────────

const client = new MongoClient(process.env.MONGO_URL ?? "mongodb://localhost:27017", {
  serverSelectionTimeoutMS: 3000, // give up after 3 seconds instead of 30
});
try {
  await client.connect();
} catch {
  console.log("MongoDB does not answer. Start it with: docker compose up -d");
  process.exit(1);
}

const db = client.db("lesson29"); // created the moment you write into it
const posts = db.collection("posts");
await posts.deleteMany({}); // start empty. {} means "all of them".

// ── 2. Insert ─────────────────────────────────────────────────

console.log("1. insert");

const { insertedId } = await posts.insertOne({
  title: "Hello MongoDB",
  author: "asha",
  tags: ["js", "db"], // lists and objects can go straight in
  likes: 0,
  comments: [],
  createdAt: new Date(),
});
console.log(insertedId instanceof ObjectId); // true  every document gets a unique _id

await posts.insertMany([
  { title: "Closures", author: "ravi", tags: ["js"], likes: 12, comments: [], createdAt: new Date() },
  { title: "Docker", author: "asha", tags: ["ops"], likes: 7, comments: [], createdAt: new Date() },
]);

// ── 3. Find ───────────────────────────────────────────────────

console.log("\n2. find");

// The filter is an object. Operators start with $.
//    { likes: { $gte: 5 } }          5 or more       ($gt $lt $lte $ne)
//    { tags: "js" }                  the list contains "js"
//    { author: { $in: ["a", "b"] }}  one of these
//    { $or: [ {...}, {...} ] }       at least one fits
const popular = await posts
  .find({ likes: { $gte: 5 } })
  .project({ _id: 0, title: 1, likes: 1 }) // 1 = show, 0 = hide
  .sort({ likes: -1 }) // -1 = largest first
  .limit(10)
  .toArray();
console.log(popular); // Closures 12, Docker 7

// An id from a URL is text, but _id is an ObjectId. Convert it, or you find nothing.
const idFromUrl = insertedId.toString();
console.log((await posts.findOne({ _id: new ObjectId(idFromUrl) })).title); // Hello MongoDB
console.log(ObjectId.isValid("abc")); // false  check first, new ObjectId("abc") throws

// ── 4. Update ─────────────────────────────────────────────────

console.log("\n3. update");

//    $set    change fields          $push      add to a list
//    $inc    add to a number        $addToSet  add, but only if it is new
//    $unset  remove a field         $pull      take out of a list
const updated = await posts.findOneAndUpdate(
  { _id: insertedId },
  {
    $inc: { likes: 1 }, // atomic: 100 likes at once are all counted
    $push: { comments: { by: "ravi", text: "Nice" } },
    $addToSet: { tags: "js" }, // is there already, so nothing happens
  },
  { returnDocument: "after" }, // hand me the new version
);
console.log(updated.likes, updated.comments, updated.tags);

// Without $set you would replace the whole document. The driver stops you:
//    updateOne({ ... }, { likes: 5 })   → error: update needs $ operators

// ── 5. Aggregation: a pipeline of steps ───────────────────────

console.log("\n4. aggregate");

//    documents ─▶ $match ─▶ $unwind ─▶ $group ─▶ $sort ─▶ result
//
// The same idea as filter → map → reduce (lesson 08), done by the database.
const perTag = await posts
  .aggregate([
    { $unwind: "$tags" }, // one document per tag. "$tags" = the value of tags.
    { $group: { _id: "$tags", posts: { $sum: 1 }, likes: { $sum: "$likes" } } },
    { $sort: { likes: -1 } },
  ])
  .toArray();
console.table(perTag);

// ── 6. Rules and indexes ──────────────────────────────────────

console.log("5. indexes and rules");

const users = db.collection("users");
await users.deleteMany({});
await users.createIndex({ email: 1 }, { unique: true }); // fast lookups, and no email twice

await users.insertOne({ email: "asha@mail.com" });
try {
  await users.insertOne({ email: "asha@mail.com" });
} catch (error) {
  console.log(error.code); // 11000 = duplicate key, so answer 409
}
// MongoDB takes any shape. Your code has to insist on the right one: check with Zod
// (lesson 25) before every insert.

// Documents that delete themselves, for example login codes after 10 minutes:
//    codes.createIndex({ createdAt: 1 }, { expireAfterSeconds: 600 })

await client.close();

// ── EMBED OR REFERENCE? ───────────────────────────────────────
//
//    embed       belongs together, is read together, stays small    address, order lines
//    reference   shared, or grows without limit                     user, 10,000 comments
//
// ── MONGODB OR POSTGRESQL? ────────────────────────────────────
//
//    PostgreSQL   money, bookings, many relations. The safe default.
//    MongoDB      documents of different shape, nested data that is read as a whole
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    findOne({ _id: "65f..." })     text is not an ObjectId
//    find(...) without toArray()    you get a cursor, not a list
//    findOne(await c.req.json())    a client could send { "$ne": null }. Validate first!
//
//  NEXT  Open exercise.js in this folder.
