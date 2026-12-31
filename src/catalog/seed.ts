// Catalogue snapshot taken when the page's HTML was rendered (at build time by
// prerender/plugin.ts, or on request by prerender/worker.ts). It is embedded in
// each page so the first client render matches the static HTML; the live API
// still refreshes everything after mount.
import type { CatalogCategory, CatalogProduct } from './api';
import { groupVeneers, type VeneerPageData } from './veneerPages';

export type VeneerLink = { path: string; name: string };

export type CatalogSeed = {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  /** Which products are included: every one, one category's, one veneer page's (its lots plus related ones), or none. */
  scope: 'all' | 'none' | { category: string } | { veneer: string };
  /** Every veneer page, for the homepage and footer links. */
  veneerLinks?: VeneerLink[];
  /** The veneer page's lots have left the live catalogue. */
  soldOut?: boolean;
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
  return 'category' in seed.scope && category === seed.scope.category ? seed.products : null;
}

export function getSeedVeneer(slug: string): { page: VeneerPageData; related: VeneerPageData[]; soldOut: boolean } | null {
  const seed = globalThis.__MBROS_CATALOG_SEED__;
  if (!seed || typeof seed.scope !== 'object' || !('veneer' in seed.scope) || seed.scope.veneer !== slug) return null;
  const pages = groupVeneers(seed.products);
  const page = pages.find((p) => p.slug === slug);
  return page ? { page, related: pages.filter((p) => p !== page), soldOut: seed.soldOut === true } : null;
}

export const getVeneerLinks = (): VeneerLink[] => globalThis.__MBROS_CATALOG_SEED__?.veneerLinks ?? [];
