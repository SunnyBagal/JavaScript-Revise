// All settings in one place, checked once. The rest of the code never reads process.env.
import * as z from "zod";

export const config = z
  .object({
    PORT: z.coerce.number().int().min(0).max(65535).default(3000),
    DATABASE_URL: z.string().default("postgres://learn:learn@localhost:5432/learn"),
    REDIS_URL: z.string().default("redis://localhost:6379"),
    // Where the page lives. Used for checking WebSocket origins.
    ORIGIN: z.string().optional(),
  })
  .parse(process.env);
