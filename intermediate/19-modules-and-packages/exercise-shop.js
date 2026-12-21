// A small shop module. Add "export" where the task asks for it.

const products = [
  { id: 1, name: "Pen", price: 10 },
  { id: 2, name: "Bag", price: 900 },
]; // stays private. Other files have to go through findProduct.

// 1. Export a constant CURRENCY with the value "INR".
// your code here

// 2. Export a class ShopError that extends Error and has a status (lesson 12).
// your code here

// 3. Export findProduct(id). Return a COPY of the product, so nobody can change ours.
//    Throw a ShopError with status 404 when it does not exist.
// your code here

// 4. Export cartTotal(items). items look like [{ id: 1, quantity: 3 }].
// your code here

// 5. Make checkout(items) the DEFAULT export. It is async and returns
//    { id: a random UUID, total, currency }. Import randomUUID from "node:crypto".
// your code here
