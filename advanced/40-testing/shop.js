// The code that lesson.test.js tests. A small shop API, built so that it is easy to test:
// everything it needs is handed in from outside ("dependency injection").

import { Hono } from "hono";
import * as z from "zod";

// A pure function: the same input always gives the same output, and nothing else happens.
// Those are the easiest things in the world to test.
export function shippingCost(total) {
  if (total <= 0) throw new RangeError("Total must be positive");
  return total >= 500 ? 0 : 40; // free from 500 on
}

// Why hand in `orders` and `sendEmail`? In production they are a database and a mail
// service. In a test they are simple stand-ins, so no real email is ever sent.
export function createShop({ orders, sendEmail, now = () => new Date() }) {
  const app = new Hono();

  app.post("/orders", async (c) => {
    const input = z.object({ email: z.email(), total: z.number().positive() }).safeParse(await c.req.json().catch(() => undefined));
    if (!input.success) return c.json({ error: "Invalid input" }, 400);

    const { email, total } = input.data;
    const order = { id: orders.length + 1, email, total, shipping: shippingCost(total), createdAt: now().toISOString() };
    orders.push(order);
    await sendEmail(email, `Order ${order.id} is confirmed`);
    return c.json(order, 201);
  });

  return app;
}
