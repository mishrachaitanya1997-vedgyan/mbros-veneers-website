// Cloudflare Pages worker (built into dist/_worker.js by plugin.ts). It only
// runs for the paths in dist/_routes.json; everything else stays static.
//
// Why it exists: static pages are frozen at deploy time, so a veneer uploaded
// today would have no page or sitemap entry until the next deploy. This reads
// the live catalogue instead, so a new lot is ready for Google within a minute.
import type { CatalogCategory, CatalogProduct } from '../src/catalog/api';
import {
  groupVeneers, localBusinessSchema, renderRoute, SITE_ORIGIN, SITE_SETTINGS, veneerPath, veneerSeed, veneerSeo,
} from './entry-server';
import { buildPage, sitemapXml } from './html';

export type BuildData = {
  apiUrl: string;
  template: string;
  /** Every static route in the sitemap; veneer pages are added live. */
  routes: string[];
  categories: CatalogCategory[];
  products: CatalogProduct[];
};

declare global {
  // eslint-disable-next-line no-var
  var __MBROS_BUILD__: BuildData;
}

type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const API_TIMEOUT_MS = 8_000;
const HEADERS = {
  // public/_headers does not apply to responses made here.
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
};

/** Live lots, or null when the API is down (or oddly empty) and the build snapshot should be used. */
async function liveProducts(): Promise<CatalogProduct[] | null> {
  try {
    const res = await fetch(`${globalThis.__MBROS_BUILD__.apiUrl}/public/catalog/products`, {
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const { products } = (await res.json()) as { products?: CatalogProduct[] };
    return products?.length ? products : null;
  } catch {
    return null;
  }
}

async function veneerResponse(request: Request, env: Env, url: URL): Promise<Response> {
  const { template, categories, products: snapshot } = globalThis.__MBROS_BUILD__;
  const slug = url.pathname.slice('/veneer/'.length).replace(/\/+$/, '').toLowerCase();
  if (url.pathname !== `/veneer/${slug}`) return Response.redirect(`${url.origin}/veneer/${slug}${url.search}`, 301);

  const live = await liveProducts();
  const built = veneerSeed(snapshot, slug, categories);
  const current = live && veneerSeed(live, slug, categories);
  if (live && built && !current) {
    // Renamed in inventory since the build: follow the lot to its new address.
    const lotIds = new Set(groupVeneers(snapshot).find((p) => p.slug === slug)?.lots.map((lot) => lot.lotId));
    const renamed = live.find((lot) => lotIds.has(lot.lotId));
    if (renamed && groupVeneers([renamed]).length > 0) return Response.redirect(`${url.origin}${veneerPath(renamed)}`, 301);
  }
  // Gone from the live list but known at build time: say it is sold, keep the page.
  const seed = current ?? (built && { ...built, soldOut: live !== null });
  if (!seed) {
    if (live) return env.ASSETS.fetch(request); // 404.html
    return new Response('Please try again shortly.', { status: 503, headers: { ...HEADERS, 'Retry-After': '120' } });
  }
  // Unchanged since the build: the static file is already right.
  if (built && JSON.stringify({ ...built, soldOut: false }) === JSON.stringify({ ...seed, soldOut: seed.soldOut === true })) {
    return env.ASSETS.fetch(request);
  }
  const page = groupVeneers(seed.products).find((p) => p.slug === slug)!;
  const html = buildPage(template, {
    seo: veneerSeo(page, seed.soldOut === true),
    business: localBusinessSchema(SITE_SETTINGS),
    body: renderRoute(url.pathname, seed),
    seed,
  });
  return new Response(html, {
    headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache, no-store, must-revalidate' },
  });
}

async function sitemapResponse(): Promise<Response> {
  const { routes, products: snapshot } = globalThis.__MBROS_BUILD__;
  const pages = groupVeneers((await liveProducts()) ?? snapshot);
  const xml = sitemapXml([
    ...routes.map((route) => ({ loc: `${SITE_ORIGIN}${route}` })),
    ...pages.map((page) => ({ loc: `${SITE_ORIGIN}${page.path}`, images: page.images })),
  ]);
  return new Response(xml, {
    headers: { ...HEADERS, 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);
    try {
      if (url.pathname === '/sitemap.xml') return await sitemapResponse();
      if (url.pathname.startsWith('/veneer/')) return await veneerResponse(request, env, url);
      if (url.pathname.startsWith('/catalogue/')) {
        // The API publishes /catalogue/<lot slug> links; send them to the veneer's page.
        const lotSlug = url.pathname.slice('/catalogue/'.length).replace(/\/+$/, '');
        const lots = (await liveProducts()) ?? globalThis.__MBROS_BUILD__.products;
        const lot = lots.find((p) => p.slug === lotSlug);
        if (lot) return Response.redirect(`${url.origin}${veneerPath(lot)}`, 301);
      }
    } catch (error) {
      console.error('[worker]', error);
    }
    return env.ASSETS.fetch(request);
  },
};
