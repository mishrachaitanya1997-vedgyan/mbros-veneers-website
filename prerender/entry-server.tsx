// Renders a route of the real app to HTML, at build time and in the worker.
import { renderToString } from 'react-dom/server';
import App from '../src/App';
import type { CatalogCategory, CatalogProduct } from '../src/catalog/api';
import type { CatalogSeed } from '../src/catalog/seed';
import { groupVeneers, relatedVeneers } from '../src/catalog/veneerPages';

export { getRouteSeo, localBusinessSchema, LEGAL_ROUTES, SITE_ORIGIN } from '../src/content/routeSeo';
export { veneerSeo } from '../src/content/veneerCopy';
export { groupVeneers, veneerPath } from '../src/catalog/veneerPages';
export { GUIDES } from '../src/content/guides';
export { SITE_SETTINGS } from '../src/content/siteSettings';
export { DEFAULT_CATALOG_CATEGORIES } from '../src/catalog/defaultCategories';
export { resolveCategoryImage } from '../src/catalog/categoryFallbackImages';

export const veneerLinks = (products: CatalogProduct[]) =>
  groupVeneers(products).map(({ path, heading }) => ({ path, name: heading }));

/** Everything one veneer page needs, or null when no lot has that address. */
export function veneerSeed(products: CatalogProduct[], slug: string, categories: CatalogCategory[]): CatalogSeed | null {
  const pages = groupVeneers(products);
  const page = pages.find((p) => p.slug === slug);
  if (!page) return null;
  return {
    categories,
    products: [page, ...relatedVeneers(pages, page)].flatMap((p) => p.lots),
    scope: { veneer: slug },
    veneerLinks: veneerLinks(products),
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
