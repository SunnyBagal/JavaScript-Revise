// The one place that creates the database client. Lesson and exercise import it.
// Why one place: every PrismaClient opens its own connection pool. You want one.

import { PrismaPg } from "@prisma/adapter-pg"; // connects Prisma to the "pg" driver, required since version 7

let PrismaClient;
try {
  // The generated client knows your models, so your editor completes db.book.find...
  ({ PrismaClient } = await import("./generated/client.ts"));
} catch {
  console.log("The Prisma client does not exist yet. Run these two commands first:");
  console.log("  docker compose up -d");
  console.log("  bun run prisma:setup");
  process.exit(1);
}

export const db = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: process.env.PRISMA_URL ?? "postgres://learn:learn@localhost:5432/learn" },
    { schema: "prisma28" }, // the same schema as in prisma.config.ts
  ),
});
