// ══════════════════════════════════════════════════════════════
//  EXERCISE 19 · MODULES AND PACKAGES
//  Run: bun intermediate/19-modules-and-packages/exercise.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     export, import, packages, one job per file
//  USES AGAIN   reduce (08), copying (09), custom errors (12), async (18)
//
//  Replace each `undefined` and each "your code here", then run the file.
//  Stuck for 15 minutes? Compare with solution.js, close it, and retype it.

import { check } from "../../check.js"; // the checker that grades your answers

// This exercise has two files, like a real project:
//
//    exercise.js          only the checks. Nothing to write here.
//    exercise-shop.js     the module. Your code goes in there.

import * as shop from "./exercise-shop.js"; // everything the module exports

// ── Checks: do not change anything below ──────────────────────
check("1. CURRENCY is exported", () => shop.CURRENCY, "INR");
check("2. products is not exported", () => [typeof shop.findProduct, "products" in shop], ["function", false]);
check("3. findProduct gives a copy, or a 404 ShopError", () => { shop.findProduct(1).price = 0; try { return [shop.findProduct(1).price, shop.findProduct(9)]; } catch (error) { return [shop.findProduct(1).price, error instanceof shop.ShopError, error.status]; } }, [10, true, 404]);
check("4. cartTotal", () => shop.cartTotal([{ id: 1, quantity: 3 }, { id: 2, quantity: 1 }]), 930);
check("5. default export: checkout", async () => { const receipt = await shop.default([{ id: 1, quantity: 2 }]); return [receipt.total, receipt.currency, /^[0-9a-f-]{36}$/.test(receipt.id)]; }, [20, "INR", true]);
