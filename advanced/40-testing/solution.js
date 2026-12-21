// ══════════════════════════════════════════════════════════════
//  SOLUTION 40 · TESTING
//  Run: bun advanced/40-testing/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     assertions, edges, fakes, tests that catch bugs
//  USES AGAIN   callbacks (05), errors (10), async (18), Hono (24)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

import assert from "node:assert/strict"; // throws an error when something is not as expected

// Today you write the tests. The checker runs each of them against
//    a CORRECT version   → your test has to pass
//    several BROKEN ones → your test has to fail
// A test that never fails is worth nothing.
//
//    assert.equal(actual, expected)           for text, numbers, booleans
//    assert.deepEqual(actual, expected)       for objects and lists
//    assert.throws(() => code(), /message/)   the code must throw
//    await assert.rejects(promise, /message/) the same for a promise

// 1. discount(total) gives 10 % off from 1000 on: discount(999) → 999, discount(1000) → 900
//    One broken version uses > instead of >=. Another always gives the discount.
function testDiscount(discount) {
  assert.equal(discount(999), 999); // just below the edge
  assert.equal(discount(1000), 900); // exactly on the edge
  assert.equal(discount(2000), 1800); // well above
}

// 2. addTag(post, tag) returns a new post with the tag added at the end. It never adds a
//    tag twice, and never changes the post it was given.
function testAddTag(addTag) {
  const post = { title: "x", tags: ["js"] };
  assert.deepEqual(addTag(post, "api"), { title: "x", tags: ["js", "api"] });
  assert.deepEqual(addTag(post, "js"), { title: "x", tags: ["js"] }); // no duplicate
  assert.deepEqual(post, { title: "x", tags: ["js"] }); // the original is untouched
}

// 3. withdraw(balance, amount) returns the new balance. It throws /positive/ for amounts
//    of 0 and below, and /enough/ when there is too little money. Taking everything is
//    allowed: withdraw(50, 50) → 0
function testWithdraw(withdraw) {
  assert.equal(withdraw(100, 30), 70);
  assert.equal(withdraw(50, 50), 0); // the edge: everything
  assert.throws(() => withdraw(50, 51), /enough/); // the other side of the edge
  assert.throws(() => withdraw(50, 0), /positive/);
  assert.throws(() => withdraw(50, -10), /positive/); // would otherwise ADD money
}

// 4. register(email, { find, save, sendMail }) is async.
//      email already exists (find returns a user) → reject with /taken/. Save and send nothing.
//      otherwise → save({ email }), then sendMail(email)
//    Write fakes that remember their calls, and test both cases.
async function testRegister(register) {
  const setup = (existing) => {
    const calls = []; // everything that happens, in order
    return {
      calls,
      find: async () => existing,
      save: async (user) => { calls.push(["save", user]); },
      sendMail: async (email) => { calls.push(["mail", email]); },
    };
  };

  const fresh = setup(null);
  await register("a@b.c", fresh);
  assert.deepEqual(fresh.calls, [["save", { email: "a@b.c" }], ["mail", "a@b.c"]]); // both, in this order

  const known = setup({ email: "a@b.c" });
  await assert.rejects(register("a@b.c", known), /taken/);
  assert.deepEqual(known.calls, []); // nothing was saved, nothing was sent
}

// ── Checks: do not change anything below ──────────────────────
const verdict = async (runTest, correct, broken) => {
  const passes = async (version) => { try { await runTest(version); return true; } catch { return false; } };
  const missed = [];
  for (const [name, version] of Object.entries(broken)) if (await passes(version)) missed.push(name);
  return { correctPasses: await passes(correct), bugsYouMissed: missed };
};
const perfect = { correctPasses: true, bugsYouMissed: [] };

check("1. discount", () => verdict(testDiscount, (t) => (t >= 1000 ? t * 0.9 : t), { "> instead of >=": (t) => (t > 1000 ? t * 0.9 : t), "always 10 %": (t) => t * 0.9, "never": (t) => t }), perfect);
check("2. addTag", () => verdict(testAddTag, (p, t) => (p.tags.includes(t) ? p : { ...p, tags: [...p.tags, t] }), { "adds twice": (p, t) => ({ ...p, tags: [...p.tags, t] }), "changes the original": (p, t) => { if (!p.tags.includes(t)) p.tags.push(t); return { ...p, tags: [...p.tags] }; }, "adds at the front": (p, t) => (p.tags.includes(t) ? p : { ...p, tags: [t, ...p.tags] }), "loses the title": (p, t) => ({ tags: [...new Set([...p.tags, t])] }) }), perfect);
const withdrawWith = (tooMuch, notPositive) => (b, a) => { if (notPositive(a)) throw new Error("must be positive"); if (tooMuch(b, a)) throw new Error("not enough"); return b - a; };
check("3. withdraw", () => verdict(testWithdraw, withdrawWith((b, a) => a > b, (a) => a <= 0), { ">= instead of >": withdrawWith((b, a) => a >= b, (a) => a <= 0), "zero is accepted": withdrawWith((b, a) => a > b, (a) => a < 0), "negative is accepted": withdrawWith((b, a) => a > b, (a) => a === 0), "no limit": withdrawWith(() => false, (a) => a <= 0) }), perfect);
check("4. register", () => verdict(testRegister, async (e, d) => { if (await d.find(e)) throw new Error("taken"); await d.save({ email: e }); await d.sendMail(e); }, { "never checks": async (e, d) => { await d.save({ email: e }); await d.sendMail(e); }, "no mail": async (e, d) => { if (await d.find(e)) throw new Error("taken"); await d.save({ email: e }); }, "saves before checking": async (e, d) => { await d.save({ email: e }); if (await d.find(e)) throw new Error("taken"); await d.sendMail(e); }, "mail before save": async (e, d) => { if (await d.find(e)) throw new Error("taken"); await d.sendMail(e); await d.save({ email: e }); } }), perfect);
