// A small shop module. Add "export" where the task asks for it.

const products = [
  { id: 1, name: "Pen", price: 10 },
  { id: 2, name: "Bag", price: 900 },
]; // stays private. Other files have to go through findProduct.

// 1. Export a constant CURRENCY with the value "INR".
export const CURRENCY = "INR";

// 2. Export a class ShopError that extends Error and has a status (lesson 12).
export class ShopError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ShopError";
    this.status = status;
  }
}

// 3. Export findProduct(id). Return a COPY of the product, so nobody can change ours.
//    Throw a ShopError with status 404 when it does not exist.
export function findProduct(id) {
  const product = products.find((entry) => entry.id === id);
  if (!product) throw new ShopError(404, `Product ${id} not found`);
  return { ...product }; // a copy (lesson 09)
}

// 4. Export cartTotal(items). items look like [{ id: 1, quantity: 3 }].
export function cartTotal(items) {
  return items.reduce((sum, { id, quantity }) => sum + findProduct(id).price * quantity, 0);
}

// 5. Make checkout(items) the DEFAULT export. It is async and returns
//    { id: a random UUID, total, currency }. Import randomUUID from "node:crypto".
import { randomUUID } from "node:crypto"; // imports may stand anywhere, the top is nicer

export default async function checkout(items) {
  return { id: randomUUID(), total: cartTotal(items), currency: CURRENCY };
}
