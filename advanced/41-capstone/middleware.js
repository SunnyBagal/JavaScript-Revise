// Small layers that several files use (lesson 25).
import * as z from "zod";

// Checks the JSON body. The route reads the clean data with c.get("body").
export const validate = (schema) => async (c, next) => {
  const result = schema.safeParse(await c.req.json().catch(() => undefined));
  if (!result.success) {
    return c.json({ error: result.error.issues[0].message, fields: z.flattenError(result.error).fieldErrors }, 400);
  }
  c.set("body", result.data);
  await next();
};

// At most `max` requests per time window for each client (lesson 30).
export const rateLimit = (redis, { name, max, seconds }) => async (c, next) => {
  // c.env is what server.js gave to app.fetch: Bun's server, which knows the address.
  // Behind a proxy you would read the header your proxy sets, and trust no other.
  const address = c.env?.requestIP?.(c.req.raw)?.address ?? "test";
  const window = Math.floor(Date.now() / 1000 / seconds);
  const key = `capstone:limit:${name}:${address}:${window}`;

  const [count] = await redis.multi().incr(key).expire(key, seconds).exec();
  if (count > max) {
    c.header("retry-after", String(seconds)); // a polite hint for the client
    return c.json({ error: "Too many tries. Please wait a minute." }, 429);
  }
  await next();
};
