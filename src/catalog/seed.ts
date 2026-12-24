// Catalogue snapshot taken at build time (see prerender/plugin.ts). It is
// embedded in each prerendered page so the first client render matches the
// static HTML; the live API still refreshes everything after mount.
import type { CatalogCategory, CatalogProduct } from './api';

export type CatalogSeed = {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  /** Which products are included: every one, one category's, or none. */
  scope: 'all' | 'none' | { category: string };
};

declare global {
  // eslint-disable-next-line no-var
  var __MBROS_CATALOG_SEED__: CatalogSeed | undefined;
}

export function getSeedCategories(): CatalogCategory[] | null {
  const list = globalThis.__MBROS_CATALOG_SEED__?.categories;
  return list && list.length > 0 ? list : null;
}

/** Seeded products for a view, or null when this page's snapshot doesn't cover it. */
export function getSeedProducts(category?: string): CatalogProduct[] | null {
  const seed = globalThis.__MBROS_CATALOG_SEED__;
  if (!seed || seed.scope === 'none') return null;
  if (seed.scope === 'all') {
    return category ? seed.products.filter((p) => p.catalogueCategoryId === category) : seed.products;
  }
  return category === seed.scope.category ? seed.products : null;
}
