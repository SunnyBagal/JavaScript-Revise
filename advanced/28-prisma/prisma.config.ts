// Settings for the prisma command. Since version 7 the database address lives here,
// and no longer in schema.prisma.
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "./schema.prisma",
  datasource: {
    // ?schema=prisma28 keeps these tables apart from the other lessons.
    url: process.env.PRISMA_URL ?? "postgres://learn:learn@localhost:5432/learn?schema=prisma28",
  },
});
