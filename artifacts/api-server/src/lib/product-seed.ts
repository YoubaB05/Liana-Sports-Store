export interface ProductSeedStore<TProduct> {
  existsBySlug(slug: string): Promise<boolean>;
  insertIfAbsent(product: TProduct): Promise<void>;
}

/** Seed only a missing product; the insert operation must handle concurrent inserts atomically. */
export async function ensureProductSeed<TProduct extends { slug: string }>(
  store: ProductSeedStore<TProduct>,
  seed: TProduct,
): Promise<void> {
  if (await store.existsBySlug(seed.slug)) return;

  await store.insertIfAbsent(seed);
}
