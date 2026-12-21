// ══════════════════════════════════════════════════════════════
//  LESSON 40 · TESTING
//  Run:   bun test ./advanced/40-testing/lesson.test.js
//  Watch: bun test --watch ./advanced/40-testing/lesson.test.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A test is a small program that checks another one, again and again,
//                in milliseconds.
//
//  PICTURE
//
//                 ▲  few      end to end     a real browser, clicks through the app
//                ╱ ╲
//               ╱   ╲  some   integration    the API with a real database
//              ╱     ╲
//             ╱───────╲ many  unit           one function
//
//      EVERY TEST HAS THREE PARTS
//      arrange   prepare what you need
//      act       do ONE thing
//      assert    compare the result with what you expect
//
//  First read shop.js in this folder, the code under test.
//  Files that end in .test.js are found by "bun test" on its own.

import { beforeEach, describe, expect, mock, test } from "bun:test"; // Bun's test tools, same names as in Jest and Vitest
import { createShop, shippingCost } from "./shop.js";

// ── 1. Unit tests ─────────────────────────────────────────────

// describe puts tests together. The names should read like a sentence.
describe("shippingCost", () => {
  test("costs 40 for a small order", () => {
    expect(shippingCost(100)).toBe(40); // toBe is ===
  });

  // Bugs live at the edges, so test exactly there: 499, 500 and not only 1000.
  test.each([
    [499, 40],
    [500, 0],
    [501, 0],
  ])("an order of %d costs %d", (total, expected) => {
    expect(shippingCost(total)).toBe(expected);
  });

  test("refuses a total of zero", () => {
    // Wrap it in a function. Otherwise the error is thrown before expect can catch it.
    expect(() => shippingCost(0)).toThrow("Total must be positive");
  });
});

// ── 2. Testing an API ─────────────────────────────────────────

describe("POST /orders", () => {
  let orders;
  let sendEmail;
  let app;

  // Runs before EACH test. Why: every test starts clean and can run on its own.
  beforeEach(() => {
    orders = [];
    sendEmail = mock(async () => {}); // a fake function that remembers how it was called
    app = createShop({ orders, sendEmail, now: () => new Date("2027-01-01T00:00:00Z") }); // time stands still
  });

  const post = (body) => app.request("/orders", { method: "POST", body: JSON.stringify(body) });

  test("stores the order and answers 201", async () => {
    const response = await post({ email: "asha@mail.com", total: 100 }); // act

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ // toEqual compares the contents of objects
      id: 1,
      email: "asha@mail.com",
      total: 100,
      shipping: 40,
      createdAt: "2027-01-01T00:00:00.000Z",
    });
    expect(orders).toHaveLength(1);
  });

  test("sends one email", async () => {
    await post({ email: "asha@mail.com", total: 100 });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenCalledWith("asha@mail.com", "Order 1 is confirmed");
  });

  test("refuses bad input, and does nothing else", async () => {
    const response = await post({ email: "nope", total: -5 });
    expect(response.status).toBe(400);
    expect(orders).toHaveLength(0); // just as important: what did NOT happen
    expect(sendEmail).not.toHaveBeenCalled();
  });

  test("a failing mail server gives a 500", async () => {
    sendEmail.mockImplementation(async () => { throw new Error("mail server is down"); });
    app.onError((_, c) => c.json({ error: "Something went wrong" }, 500));
    expect((await post({ email: "asha@mail.com", total: 100 })).status).toBe(500);
    // Look closely: the order is stored, but the customer sees an error. This test shows
    // a real weakness. The cure is lesson 37: put the email into a queue.
    expect(orders).toHaveLength(1);
  });
});

// ── TEST-DRIVEN DEVELOPMENT ───────────────────────────────────
//
//    red        write a test for something that does not exist yet, and see it fail
//    green      write just enough code to make it pass
//    refactor   clean up, while the tests watch over you
//
//    Found a bug? First write a test that shows it, then fix it. It never comes back.
//
// ── WHAT TO TEST ──────────────────────────────────────────────
//
//    yes   edges, errors, permissions, money, everything that broke before
//    no    that Hono, Zod or JavaScript work
//
//    Run them for every push: a CI service such as GitHub Actions does "bun test" for you.
//
//  TOOLS   bun test (this course), Vitest (same style, for Vite and Node),
//          Playwright (a real browser)
//
//  NEXT  Open exercise.js. This time YOU write the tests.
