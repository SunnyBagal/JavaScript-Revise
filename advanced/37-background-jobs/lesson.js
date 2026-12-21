// ══════════════════════════════════════════════════════════════
//  LESSON 37 · BACKGROUND JOBS WITH BULLMQ
//  First: docker compose up -d
//  Run:   bun advanced/37-background-jobs/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   Answer the user now, and do the slow work afterwards.
//
//  PICTURE
//
//      POST /signup ─▶ API ─▶ "201, welcome!"            after 5 ms
//                       │
//                       └─ add job ─▶ [ QUEUE in Redis ] ─▶ WORKER ─▶ send the email
//                                      ▪ ▪ ▪                 │
//                                        ▲                   │ failed?
//                                        └── try again ──────┘
//
//      A job survives a crash, because it is stored in Redis and not in your program.
//
//  USE IT FOR   emails, image resizing, reports, imports, payments, calls to slow APIs

import { Queue, QueueEvents, UnrecoverableError, Worker } from "bullmq"; // the usual job queue for Node and Bun

const connection = { host: "localhost", port: 6379 }; // the same Redis as in lesson 30
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Is Redis there? BullMQ would try again for ever, so we ask first.
const reachable = await Bun.connect({ hostname: "localhost", port: 6379, socket: { data() {} } }).then((socket) => { socket.end(); return true; }, () => false);
if (!reachable) {
  console.log("Redis does not answer. Start it with: docker compose up -d");
  process.exit(1);
}

// ── 1. The queue: where jobs are put ──────────────────────────

const emails = new Queue("lesson37-emails", {
  connection,
  defaultJobOptions: {
    attempts: 3, // try 3 times in total
    backoff: { type: "exponential", delay: 100 }, // wait 100 ms, then 200 ms (lesson 18)
    removeOnComplete: 100, // keep only the newest 100 finished jobs, or Redis fills up
    removeOnFail: 1000, // keep more failed ones, so you can look into them
  },
});
await emails.obliterate({ force: true }); // start empty, for the lesson only

// ── 2. The worker: who does the work ──────────────────────────

// Usually a program of its own, so that heavy work never slows down the API.
let mailServerIsUp = false;

const worker = new Worker(
  "lesson37-emails",
  async (job) => {
    if (!job.data.to.includes("@")) {
      throw new UnrecoverableError("not an address"); // trying again would not help
    }
    if (job.data.to.startsWith("ravi") && !mailServerIsUp) {
      mailServerIsUp = true;
      throw new Error("mail server is down"); // a normal error: BullMQ tries again
    }
    await job.updateProgress(50); // for a progress bar
    await wait(30);
    return `sent to ${job.data.to}`; // stored with the job
  },
  { connection, concurrency: 5 }, // up to 5 jobs at the same time
);

// A worker is an event emitter (lesson 21).
worker.on("completed", (job, result) => console.log(`   ✔ job ${job.id} ${result}, attempt ${job.attemptsMade}`));
worker.on("failed", (job, error) => console.log(`   ✘ job ${job.id} ${error.message}, attempt ${job.attemptsMade}`));
worker.on("error", () => {}); // problems with the connection

// ── 3. Adding jobs ────────────────────────────────────────────

console.log("1. Adding three jobs takes no time");
const start = performance.now();
await emails.add("welcome", { to: "asha@mail.com" }); // a name, and data as plain JSON
await emails.add("welcome", { to: "ravi@mail.com" }); // fails once, then works
await emails.add("welcome", { to: "nonsense" }); // fails for good
console.log(`   added in ${(performance.now() - start).toFixed(1)} ms\n`);
await wait(500);

// ── 4. Later, and only once ───────────────────────────────────

console.log("\n2. Delayed, and without duplicates");

// delay: run it later. For example a reminder after one day.
await emails.add("reminder", { to: "asha@mail.com" }, { delay: 200, jobId: "reminder-asha" });

// The same jobId is ignored while the first one exists.
// Why: a user who clicks twice must not get two emails.
await emails.add("reminder", { to: "asha@mail.com" }, { delay: 200, jobId: "reminder-asha" });
console.log("   waiting:", await emails.getDelayedCount()); // 1
await wait(400);

// ── 5. Again and again ────────────────────────────────────────

console.log("\n3. A schedule");

// setInterval (lesson 15) runs once PER SERVER. A scheduler runs once in total.
//    { every: 60_000 }                                every minute
//    { pattern: "0 9 * * 1", tz: "Asia/Kolkata" }     Mondays at 9:00, in cron style
//                │ │ │ │ └ day of the week, 1 = Monday
//                │ │ │ └ month
//                │ │ └ day of the month
//                │ └ hour
//                └ minute
await emails.upsertJobScheduler("news", { every: 150 }, { name: "newsletter", data: { to: "all@mail.com" } });
await wait(400);
await emails.removeJobScheduler("news");

// ── 6. Waiting for a result ───────────────────────────────────

console.log("\n4. Result");

const events = new QueueEvents("lesson37-emails", { connection }); // hears about jobs from every worker
const job = await emails.add("invoice", { to: "meera@mail.com" });
console.log("  ", await job.waitUntilFinished(events, 5000)); // use it rarely: the idea is NOT to wait

console.log("   counts:", await emails.getJobCounts("completed", "failed"));

// ── 7. Closing ────────────────────────────────────────────────

await worker.close(); // finishes the jobs it is working on, takes no new ones
await events.close();
await emails.obliterate({ force: true });
await emails.close();

// ── JOBS CAN RUN TWICE ────────────────────────────────────────
//
//    The worker sends the email and crashes before it can say "done". Another worker
//    does the job again. So write jobs that do no harm the second time ("idempotent"):
//
//      bad     balance = balance + 100
//      good    INSERT INTO payments (id, ...) ON CONFLICT (id) DO NOTHING
//
// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    big data in a job         store the file, put only its id into the job
//    no attempts               the default is 1: one hiccup, and the job is lost
//    nobody looks at "failed"  set an alarm, or use a dashboard such as Bull Board
//
//  NEXT  Open exercise.js in this folder.
