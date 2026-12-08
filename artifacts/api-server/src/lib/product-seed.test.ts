import assert from "node:assert/strict";
import { test } from "node:test";
import { ensureProductSeed, type ProductSeedStore } from "./product-seed.ts";

interface Product {
  slug: string;
  priceDa: number;
  imageUrls: string[];
  stock: number;
  available: boolean;
  adminNote: string;
}

const seed: Product = {
  slug: "magnetic-gym-bag",
  priceDa: 3500,
  imageUrls: ["/seed-a.jpg", "/seed-b.jpg"],
  stock: 25,
  available: true,
  adminNote: "seed value",
};

function memoryStore(initial: Product[] = []) {
  const products = new Map(initial.map((product) => [product.slug, structuredClone(product)]));
  let insertAttempts = 0;
  const store: ProductSeedStore<Product> = {
    async existsBySlug(slug) {
      return products.has(slug);
    },
    async insertIfAbsent(product) {
      insertAttempts += 1;
      if (!products.has(product.slug)) products.set(product.slug, structuredClone(product));
    },
  };
  return {
    store,
    product(slug: string) {
      const value = products.get(slug);
      return value && structuredClone(value);
    },
    get insertAttempts() {
      return insertAttempts;
    },
  };
}

test("seeds the complete product when it is missing", async () => {
  const db = memoryStore();
  await ensureProductSeed(db.store, seed);

  assert.deepEqual(db.product(seed.slug), seed);
  assert.equal(db.insertAttempts, 1);
});

test("does not replace a manually changed price", async () => {
  const existing = { ...seed, priceDa: 4700 };
  const db = memoryStore([existing]);
  await ensureProductSeed(db.store, seed);

  assert.equal(db.product(seed.slug)?.priceDa, 4700);
  assert.equal(db.insertAttempts, 0);
});

test("preserves existing image URLs and stock quantities", async () => {
  const existing = { ...seed, imageUrls: ["/admin-photo.jpg"], stock: 8 };
  const db = memoryStore([existing]);
  await ensureProductSeed(db.store, seed);

  assert.deepEqual(db.product(seed.slug)?.imageUrls, ["/admin-photo.jpg"]);
  assert.equal(db.product(seed.slug)?.stock, 8);
  assert.equal(db.insertAttempts, 0);
});

test("repeated initialization leaves every existing product field unchanged", async () => {
  const existing = {
    ...seed,
    priceDa: 4700,
    imageUrls: ["/admin-photo.jpg"],
    stock: 8,
    available: false,
    adminNote: "managed in admin",
  };
  const db = memoryStore([existing]);

  await ensureProductSeed(db.store, seed);
  await ensureProductSeed(db.store, seed);

  assert.deepEqual(db.product(seed.slug), existing);
  assert.equal(db.insertAttempts, 0);
});

test("concurrent initialization attempts cannot replace the first inserted product", async () => {
  const db = memoryStore();
  const alternateSeed = { ...seed, priceDa: 9999, stock: 1 };

  await Promise.all([
    ensureProductSeed(db.store, seed),
    ensureProductSeed(db.store, alternateSeed),
  ]);

  assert.ok([seed, alternateSeed].some((product) => JSON.stringify(product) === JSON.stringify(db.product(seed.slug))));
  assert.equal(db.insertAttempts, 2);
});
