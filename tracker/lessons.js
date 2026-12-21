// The course as data. The page is built from this list, so a new lesson is one new line.
//
//    id, folder, title, topic
//
// topic decides which corner of the radar chart the lesson counts for.

const LEVELS = [
  {
    name: "Beginner",
    folder: "beginner",
    lessons: [
      ["01", "01-variables", "Variables and types", "Basics"],
      ["02", "02-strings-and-numbers", "Strings and numbers", "Basics"],
      ["03", "03-decisions", "Decisions", "Basics"],
      ["04", "04-loops", "Loops", "Basics"],
      ["05", "05-functions", "Functions", "Basics"],
      ["06", "06-arrays", "Arrays", "Data"],
      ["07", "07-objects", "Objects and JSON", "Data"],
      ["08", "08-array-methods", "Array methods", "Data"],
      ["09", "09-destructuring-and-copying", "Destructuring and copying", "Data"],
      ["10", "10-errors-and-debugging", "Errors and debugging", "Patterns"],
    ],
  },
  {
    name: "Intermediate",
    folder: "intermediate",
    lessons: [
      ["11", "11-closures", "Closures", "Patterns"],
      ["12", "12-classes-and-this", "Classes and this", "Patterns"],
      ["13", "13-map-and-set", "Map and Set", "Data"],
      ["14", "14-regex-and-dates", "Regex and dates", "Data"],
      ["15", "15-timers", "setTimeout and setInterval", "Async"],
      ["16", "16-event-loop", "Event loop", "Async"],
      ["17", "17-promises", "Promises", "Async"],
      ["18", "18-async-await", "Async and await", "Async"],
      ["19", "19-modules-and-packages", "Modules and packages", "Patterns"],
      ["20", "20-files-and-processes", "Files and processes", "Server"],
      ["21", "21-fetch-and-events", "Fetch and events", "Async"],
      ["22", "22-typescript", "TypeScript", "Patterns", { extension: "ts" }],
    ],
  },
  {
    name: "Advanced",
    folder: "advanced",
    lessons: [
      ["23", "23-http-server", "HTTP server", "Server"],
      ["24", "24-rest-api-with-hono", "REST API with Hono", "Server"],
      ["25", "25-validation-and-middleware", "Zod and middleware", "Server"],
      ["26", "26-sql-with-sqlite", "SQL with SQLite", "Databases"],
      ["27", "27-postgresql", "PostgreSQL", "Databases"],
      ["28", "28-prisma", "Prisma", "Databases"],
      ["29", "29-mongodb", "MongoDB", "Databases"],
      ["30", "30-redis", "Redis", "Databases"],
      ["31", "31-redis-patterns", "Redis patterns", "Realtime"],
      ["32", "32-auth-with-argon2", "Auth with Argon2", "Production"],
      ["33", "33-better-auth", "Better Auth", "Production"],
      ["34", "34-websockets", "WebSockets", "Realtime"],
      ["35", "35-realtime-rooms", "Realtime rooms", "Realtime"],
      ["36", "36-streams-and-sse", "Streams and SSE", "Realtime"],
      ["37", "37-background-jobs", "Background jobs", "Realtime"],
      ["38", "38-frontend-and-backend", "Frontend and backend", "Server"],
      ["39", "39-production", "Production", "Production"],
      ["40", "40-testing", "Testing", "Production", { lesson: "lesson.test.js", command: "bun test ./advanced/40-testing/lesson.test.js" }],
      ["41", "41-capstone", "Capstone", "Production", { lesson: "server.js" }],
    ],
  },
];

// Turn each short line into an object with everything the page needs.
for (const level of LEVELS) {
  level.lessons = level.lessons.map(([id, folder, title, topic, options = {}]) => {
    const path = `${level.folder}/${folder}`;
    const extension = options.extension ?? "js";
    const lessonFile = `${path}/${options.lesson ?? `lesson.${extension}`}`;
    const exerciseFile = `${path}/exercise.${extension}`;
    return {
      id,
      title,
      topic,
      level: level.name,
      // Each lesson has two things to finish. The key is what gets saved.
      parts: [
        { key: `${id}:lesson`, kind: "lesson", file: lessonFile, command: options.command ?? `bun ${lessonFile}` },
        { key: `${id}:exercise`, kind: "exercise", file: exerciseFile, command: `bun ${exerciseFile}` },
      ],
    };
  });
}

const LESSONS = LEVELS.flatMap((level) => level.lessons); // all 41 in one list
const PARTS = LESSONS.flatMap((lesson) => lesson.parts); // all 82 things to tick
const TOPICS = ["Basics", "Data", "Patterns", "Async", "Server", "Databases", "Realtime", "Production"];
