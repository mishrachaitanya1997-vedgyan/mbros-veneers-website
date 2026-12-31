// Renders a route of the real app to HTML, at build time and in the worker.
import { renderToString } from 'react-dom/server';
import App from '../src/App';
import type { CatalogCategory, CatalogProduct } from '../src/catalog/api';
import { resolveCategoryImage } from '../src/catalog/categoryFallbackImages';
import type { CatalogSeed } from '../src/catalog/seed';
import { groupVeneers, relatedVeneers } from '../src/catalog/veneerPages';
import { GUIDES } from '../src/content/guides';
import { LEGAL_ROUTES } from '../src/content/routeSeo';

export { getRouteSeo, localBusinessSchema, SITE_ORIGIN } from '../src/content/routeSeo';
export { veneerSeo } from '../src/content/veneerCopy';
export { groupVeneers, veneerPath } from '../src/catalog/veneerPages';
export { SITE_SETTINGS } from '../src/content/siteSettings';
export { DEFAULT_CATALOG_CATEGORIES } from '../src/catalog/defaultCategories';

export const veneerLinks = (products: CatalogProduct[]) =>
  groupVeneers(products).map(({ path, heading }) => ({ path, name: heading }));

/** Categories ready for the pages: images filled in, and only ids that are safe as addresses. */
export const cleanCategories = (categories: CatalogCategory[]): CatalogCategory[] =>
  categories
    .filter((c) => /^[a-z0-9-]+$/.test(c.id))
    .map((c) => ({ ...c, image: resolveCategoryImage(c.id, c.image) }));

/** Every public page except the single-veneer ones. */
export const publicRoutes = (categories: CatalogCategory[]): string[] => [
  '/',
  '/catalogue',
  ...Object.keys(GUIDES),
  ...categories.map((c) => `/veneers/${c.id}`).filter((route) => !(route in GUIDES)),
  ...Object.keys(LEGAL_ROUTES),
];

/** The catalogue data one of those pages needs. */
export function routeSeed(route: string, categories: CatalogCategory[], products: CatalogProduct[] | null): CatalogSeed {
  const base = { categories, veneerLinks: veneerLinks(products ?? []) };
  const guide = GUIDES[route];
  if (products && (route === '/catalogue' || guide?.stock || guide?.priceTable)) return { ...base, products, scope: 'all' };
  if (products && !guide && route.startsWith('/veneers/')) {
    const category = route.slice('/veneers/'.length);
    return { ...base, products: products.filter((p) => p.catalogueCategoryId === category), scope: { category } };
  }
  return { ...base, products: [], scope: 'none' };
}

/**
 * Everything one veneer page needs, or null when no lot has that address.
 * `past` holds lots that are no longer live; a page found only there is sold out.
 */
export function veneerSeed(
  products: CatalogProduct[],
  slug: string,
  categories: CatalogCategory[],
  past: CatalogProduct[] = []
): CatalogSeed | null {
  const pages = groupVeneers(products);
  const current = pages.find((p) => p.slug === slug);
  const page = current ?? groupVeneers(past).find((p) => p.slug === slug);
  if (!page) return null;
  return {
    categories,
    products: [page, ...relatedVeneers(pages, page)].flatMap((p) => p.lots),
    scope: { veneer: slug },
    veneerLinks: veneerLinks(products),
    ...(current ? {} : { soldOut: true }),
  };
}

export function renderRoute(path: string, seed: CatalogSeed): string {
  globalThis.__MBROS_CATALOG_SEED__ = seed;
  try {
    return renderToString(<App initialPath={path} />);
  } finally {
    globalThis.__MBROS_CATALOG_SEED__ = undefined;
  }
}
