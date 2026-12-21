// ══════════════════════════════════════════════════════════════
//  LESSON 17 · PROMISES
//  Run: bun intermediate/17-promises/lesson.js
// ══════════════════════════════════════════════════════════════
//
//  IN ONE LINE   A promise is a receipt for a value that is not ready yet.
//
//  PICTURE   Like the buzzer you get in a food court
//
//                        ┌──▶ FULFILLED   with a value    → .then(...)
//      PENDING ──────────┤
//      (still cooking)   └──▶ REJECTED    with an error   → .catch(...)
//
//      It changes once, and then stays that way for ever.

// ── 1. Why promises exist ─────────────────────────────────────

// Before promises, every slow step needed a callback inside a callback:
//
//    getUser(1, (user) => {
//      getOrders(user, (orders) => {
//        getInvoice(orders[0], (invoice) => {
//          ...and errors had to be handled at every level
//
// Promises make that flat, and give you one place for errors.

// ── 2. Making one ─────────────────────────────────────────────

console.log("2. Creating a promise");

// new Promise takes a function that receives two functions:
//    resolve(value)   call it when the work succeeded
//    reject(error)    call it when it failed
// wait turns setTimeout (lesson 15) into something you can chain.
// You will copy this one-liner into many projects.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A pretend database. Real ones look the same from the outside.
function findUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id === 1) resolve({ id: 1, name: "Asha" });
      else reject(new Error(`User ${id} not found`));
    }, 50);
  });
}

console.log(findUser(1)); // Promise { <pending> }  the receipt, not the user

// ── 3. then, catch, finally ───────────────────────────────────

findUser(1)
  .then((user) => {
    console.log("\n3. then:", user.name); // runs when the value arrives
    return user.name.length; // whatever you return goes to the next then
  })
  .then((length) => console.log("   next then:", length)) // 4
  .then(() => findUser(99)) // return a promise, and the chain waits for it
  .then(() => console.log("   skipped")) // an error jumps over every then...
  .catch((error) => console.log("   catch:", error.message)) // ...to the next catch
  .finally(() => console.log("   finally: always runs"))
  .then(runTogether); // continue with part 4

//    findUser ─▶ then ─▶ then ─▶ findUser(99) ✗
//                                      ╲
//                                       ╲ skips thens
//                                        ▼
//                                      catch ─▶ finally

// ── 4. Several at once ────────────────────────────────────────

const job = (name, ms) => wait(ms).then(() => name); // finishes after ms with its name
const broken = () => wait(30).then(() => { throw new Error("disk full"); });

function runTogether() {
  console.log("\n4. Several promises");
  const start = performance.now();

  //    one after another   ├─ 100 ─┤├─ 100 ─┤├─ 100 ─┤   300 ms
  //    Promise.all         ├─ 100 ─┤
  //                        ├─ 100 ─┤                      100 ms
  //                        ├─ 100 ─┤

  return Promise.all([job("user", 100), job("orders", 100), job("cart", 100)])
    .then((results) => {
      // Results keep the order of the input, whoever finished first.
      console.log("   all:", results, `${Math.round(performance.now() - start)} ms`);

      // all rejects as soon as one fails. allSettled waits and reports each one.
      return Promise.allSettled([job("email", 20), broken()]);
    })
    .then((results) => {
      console.log("   allSettled:", results.map((result) => result.status)); // fulfilled, rejected

      // race: the first one to finish wins, whether it worked or not.
      return Promise.race([job("fast server", 10), job("slow server", 80)]);
    })
    .then((winner) => {
      console.log("   race:", winner);

      // any: the first SUCCESS wins. Failures are ignored.
      return Promise.any([broken(), job("backup server", 60)]);
    })
    .then((winner) => console.log("   any:", winner));
}

//    all          I need every result, one failure ruins it    page data
//    allSettled   I want to know how each one went             send 100 emails
//    race         whoever is first                             timeouts
//    any          any success will do                          backup servers

// ── MISTAKES YOU WILL MAKE ────────────────────────────────────
//
//    .then(() => { save() })   no return: the chain does not wait for save
//    no .catch at the end      an unhandled rejection ends the program
//    findUser(1).name          undefined. You are holding the receipt.
//
// ── RECAP ─────────────────────────────────────────────────────
//
//    pending → fulfilled or rejected, once
//    then for values, catch for errors, finally for cleaning up
//
//  NEXT  Open exercise.js in this folder.
