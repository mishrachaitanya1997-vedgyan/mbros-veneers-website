// Build-time only: renders a route of the real app to HTML.
import { renderToString } from 'react-dom/server';
import App from '../src/App';
import type { CatalogSeed } from '../src/catalog/seed';

export { getRouteSeo, localBusinessSchema, LEGAL_ROUTES, SITE_ORIGIN } from '../src/content/routeSeo';
export { GUIDES } from '../src/content/guides';
export { SITE_SETTINGS } from '../src/content/siteSettings';
export { DEFAULT_CATALOG_CATEGORIES } from '../src/catalog/defaultCategories';
export { resolveCategoryImage } from '../src/catalog/categoryFallbackImages';

export function renderRoute(path: string, seed: CatalogSeed): string {
  globalThis.__MBROS_CATALOG_SEED__ = seed;
  try {
    return renderToString(<App initialPath={path} />);
  } finally {
    globalThis.__MBROS_CATALOG_SEED__ = undefined;
  }
}
