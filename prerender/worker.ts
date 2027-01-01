// Cloudflare Pages worker (built into dist/_worker.js by plugin.ts). It only
// runs for the paths in dist/_routes.json; everything else stays static.
//
// Why it exists: static pages are frozen at deploy time, so a veneer or
// category added today would be missing from the HTML and the sitemap until the
// next deploy. This compares each page with the live catalogue and renders it
// again when something changed.
import type { CatalogCategory, CatalogProduct } from '../src/catalog/api';
import type { CatalogSeed } from '../src/catalog/seed';
import type { RouteSeo } from '../src/content/routeSeo';
import {
  cleanCategories, getRouteSeo, groupVeneers, localBusinessSchema, publicRoutes, renderRoute, routeSeed, SITE_ORIGIN, SITE_SETTINGS,
  veneerPath, veneerSeed, veneerSeo,
} from './entry-server';
import { buildPage, sitemapXml } from './html';

type Catalogue = { categories: CatalogCategory[]; products: CatalogProduct[] };
export type BuildData = Catalogue & {
  /** Changes on every build, so cached pages never point at old asset files. */
  buildId: string;
  apiUrl: string;
  template: string;
  /** Lots behind addresses that are no longer live: sold out or renamed. */
  history: CatalogProduct[];
};

declare global {
  // eslint-disable-next-line no-var
  var __MBROS_BUILD__: BuildData;
}

type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };
type Context = { waitUntil(promise: Promise<unknown>): void };

const FRESH_MS = 60_000;
const API_TIMEOUT_MS = 20_000; // the API scales to zero, so a cold start is slow
/** How long a page that already has a good static copy waits for the live catalogue. */
const QUICK_WAIT_MS = 1_500;
const HEADERS = {
  // public/_headers does not apply to responses made here.
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
};
const HTML_HEADERS = { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache, no-store, must-revalidate' };

const edgeCache = () => (caches as unknown as { default: Cache }).default;
const CATALOGUE_KEY = `${SITE_ORIGIN}/__cache/catalogue`;

async function fetchCatalogue(): Promise<Catalogue | null> {
  const get = async (name: string) => {
    const res = await fetch(`${globalThis.__MBROS_BUILD__.apiUrl}/public/catalog/${name}`, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return res.json();
  };
  try {
    const [{ categories }, { products }] = (await Promise.all([get('categories'), get('products')])) as [Partial<Catalogue>, Partial<Catalogue>];
    // An empty list is far more likely to be a fault than an empty showroom.
    if (!products?.length || !categories?.length) return null;
    const catalogue = { categories: cleanCategories(categories), products };
    await edgeCache().put(CATALOGUE_KEY, new Response(JSON.stringify({ at: Date.now(), catalogue }), { headers: { 'Cache-Control': 'max-age=86400' } }));
    return catalogue;
  } catch (error) {
    console.error('[worker] catalogue', error);
    return null;
  }
}

/** Live catalogue, or null when it cannot be had within `waitMs`. A slightly old copy is refreshed in the background. */
async function liveCatalogue(ctx: Context, waitMs: number): Promise<Catalogue | null> {
  const hit = await edgeCache().match(CATALOGUE_KEY);
  const cached = hit && ((await hit.json()) as { at: number; catalogue: Catalogue });
  if (cached && Date.now() - cached.at < FRESH_MS) return cached.catalogue;
  const pending = fetchCatalogue();
  ctx.waitUntil(pending);
  if (cached) return cached.catalogue;
  return Promise.race([pending, new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs))]);
}

/**
 * Which of a page's past lots were deleted in inventory, rather than sold out or
 * hidden. Empty when the API cannot say in time, which keeps the page for now.
 */
async function deletedLots(ctx: Context, slug: string, lotIds: string[]): Promise<Set<string>> {
  const key = `${SITE_ORIGIN}/__cache/deleted/${slug}`;
  const hit = await edgeCache().match(key);
  if (hit) return new Set((await hit.json()) as string[]);
  const ask = async (): Promise<string[]> => {
    try {
      const query = lotIds.slice(0, 50).join(','); // the API's limit
      const res = await fetch(`${globalThis.__MBROS_BUILD__.apiUrl}/public/catalog/removed-lots?lotIds=${query}`, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { removedLotIds } = (await res.json()) as { removedLotIds: string[] };
      await edgeCache().put(key, new Response(JSON.stringify(removedLotIds), { headers: { 'Cache-Control': 'max-age=60' } }));
      return removedLotIds;
    } catch (error) {
      console.error('[worker] removed lots', error);
      return [];
    }
  };
  const pending = ask();
  ctx.waitUntil(pending);
  return new Set(await Promise.race([pending, new Promise<string[]>((resolve) => setTimeout(() => resolve([]), QUICK_WAIT_MS))]));
}

/** Renders a page, reusing the copy made earlier for the same content. */
async function rendered(ctx: Context, path: string, seo: RouteSeo, seed: CatalogSeed): Promise<Response> {
  const { buildId, template } = globalThis.__MBROS_BUILD__;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([buildId, path, seed])));
  const key = `${SITE_ORIGIN}/__cache/page/${[...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  const hit = await edgeCache().match(key);
  if (hit) return new Response(hit.body, { headers: HTML_HEADERS });
  const html = buildPage(template, { seo, business: localBusinessSchema(SITE_SETTINGS), body: renderRoute(path, seed), seed });
  ctx.waitUntil(edgeCache().put(key, new Response(html, { headers: { 'Cache-Control': 'max-age=86400' } })));
  return new Response(html, { headers: HTML_HEADERS });
}

/** For a deleted veneer whose static page from the last deploy must no longer be served. */
function notFound({ categories }: Catalogue): Response {
  const seed: CatalogSeed = { categories, products: [], scope: 'none' };
  const page = buildPage(globalThis.__MBROS_BUILD__.template, {
    seo: getRouteSeo('/404', categories), business: localBusinessSchema(SITE_SETTINGS), body: renderRoute('/404', seed), seed,
  });
  return new Response(page, { status: 404, headers: HTML_HEADERS });
}

const retryLater = () => new Response('Please try again shortly.', { status: 503, headers: { ...HEADERS, 'Retry-After': '120' } });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

async function veneerResponse(request: Request, env: Env, ctx: Context, url: URL): Promise<Response> {
  const build = globalThis.__MBROS_BUILD__;
  const slug = url.pathname.slice('/veneer/'.length).replace(/\/+$/, '').toLowerCase();
  const path = `/veneer/${slug}`;
  if (url.pathname !== path) return Response.redirect(`${url.origin}${path}${url.search}`, 301);

  const built = veneerSeed(build.products, slug, build.categories);
  let live = await liveCatalogue(ctx, built ? QUICK_WAIT_MS : API_TIMEOUT_MS);
  let seed = live && veneerSeed(live.products, slug, live.categories);
  if (!seed && !built) {
    // Perhaps uploaded in the last minute: look past the cached copy.
    live = (await fetchCatalogue()) ?? live;
    seed = live && veneerSeed(live.products, slug, live.categories);
  }
  if (!live && built) return env.ASSETS.fetch(request);
  if (live && !seed) {
    const past = [...build.products, ...build.history];
    const lotIds = new Set(groupVeneers(past).find((p) => p.slug === slug)?.lots.map((lot) => lot.lotId));
    // Renamed in inventory: follow the lot to its new address.
    const renamed = groupVeneers(live.products.filter((lot) => lotIds.has(lot.lotId)))[0];
    if (renamed) return Response.redirect(`${url.origin}${renamed.path}`, 301);
    // Gone from the live list: say it is sold and keep the page, unless it was deleted.
    const deleted = lotIds.size ? await deletedLots(ctx, slug, [...lotIds]) : new Set<string>();
    seed = veneerSeed(live.products, slug, live.categories, past.filter((lot) => !deleted.has(lot.lotId)));
    if (!seed && deleted.size) return notFound(live);
  }
  if (!seed) return live ? env.ASSETS.fetch(request) /* 404.html */ : retryLater();
  if (same(seed, built)) return env.ASSETS.fetch(request);
  const page = groupVeneers(seed.products).find((p) => p.slug === slug)!;
  return rendered(ctx, path, veneerSeo(page, seed.soldOut === true), seed);
}

/** The catalogue, collection and wood-type pages. */
async function listingResponse(request: Request, env: Env, ctx: Context, path: string): Promise<Response> {
  const build = globalThis.__MBROS_BUILD__;
  const known = publicRoutes(build.categories).includes(path);
  let live = await liveCatalogue(ctx, known ? QUICK_WAIT_MS : API_TIMEOUT_MS);
  if (!known && !(live && publicRoutes(live.categories).includes(path))) {
    live = (await fetchCatalogue()) ?? live; // perhaps a brand-new category
    if (!live) return retryLater();
  }
  if (!live || !publicRoutes(live.categories).includes(path)) return env.ASSETS.fetch(request);
  const seed = routeSeed(path, live.categories, live.products);
  if (known && same(seed, routeSeed(path, build.categories, build.products))) return env.ASSETS.fetch(request);
  return rendered(ctx, path, getRouteSeo(path, live.categories), seed);
}

async function sitemapResponse(ctx: Context): Promise<Response> {
  const { categories, products } = (await liveCatalogue(ctx, API_TIMEOUT_MS)) ?? globalThis.__MBROS_BUILD__;
  return new Response(sitemapXml(publicRoutes(categories), groupVeneers(products)), {
    headers: { ...HEADERS, 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);
    try {
      if (url.pathname === '/sitemap.xml') return await sitemapResponse(ctx);
      if (url.pathname.startsWith('/veneer/')) return await veneerResponse(request, env, ctx, url);
      if (url.pathname === '/catalogue' || /^\/veneers\/[a-z0-9-]+$/.test(url.pathname)) {
        return await listingResponse(request, env, ctx, url.pathname);
      }
      if (url.pathname.startsWith('/catalogue/')) {
        // The API publishes /catalogue/<lot slug> links; send them to the veneer's page.
        const lotSlug = url.pathname.slice('/catalogue/'.length).replace(/\/+$/, '');
        const { products } = (await liveCatalogue(ctx, API_TIMEOUT_MS)) ?? globalThis.__MBROS_BUILD__;
        const lot = products.find((p) => p.slug === lotSlug);
        if (lot) return Response.redirect(`${url.origin}${veneerPath(lot)}`, 301);
      }
    } catch (error) {
      console.error('[worker]', error);
    }
    return env.ASSETS.fetch(request);
  },
};
