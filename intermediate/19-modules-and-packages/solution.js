// ══════════════════════════════════════════════════════════════
//  SOLUTION 19 · MODULES AND PACKAGES
//  Run: bun intermediate/19-modules-and-packages/solution.js
// ══════════════════════════════════════════════════════════════
//
//  NEW HERE     export, import, packages, one job per file
//  USES AGAIN   reduce (08), copying (09), custom errors (12), async (18)
//
//  One correct answer. Yours can look different and still pass.

import { check } from "../../check.js"; // the checker that grades your answers

// This exercise has two files, like a real project:
//
//    solution.js          only the checks. Nothing to write here.
//    solution-shop.js     the module. Your code goes in there.

import * as shop from "./solution-shop.js"; // everything the module exports

// ── Checks: do not change anything below ──────────────────────
check("1. CURRENCY is exported", () => shop.CURRENCY, "INR");
check("2. products is not exported", () => [typeof shop.findProduct, "products" in shop], ["function", false]);
check("3. findProduct gives a copy, or a 404 ShopError", () => { shop.findProduct(1).price = 0; try { return [shop.findProduct(1).price, shop.findProduct(9)]; } catch (error) { return [shop.findProduct(1).price, error instanceof shop.ShopError, error.status]; } }, [10, true, 404]);
check("4. cartTotal", () => shop.cartTotal([{ id: 1, quantity: 3 }, { id: 2, quantity: 1 }]), 930);
check("5. default export: checkout", async () => { const receipt = await shop.default([{ id: 1, quantity: 2 }]); return [receipt.total, receipt.currency, /^[0-9a-f-]{36}$/.test(receipt.id)]; }, [20, "INR", true]);
