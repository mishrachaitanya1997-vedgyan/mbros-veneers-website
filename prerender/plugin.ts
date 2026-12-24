// Writes one static HTML file per public route after `vite build`, so search
// engines and AI crawlers get each page's own title, canonical and content
// without running JavaScript. Also emits 404.html, the /shared/* shell and
// sitemap.xml. Any failure fails the build: public/_redirects has no
// catch-all, so a half-finished build must never be deployed.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { build, type Plugin, type ResolvedConfig } from 'vite';
import type { CatalogCategory, CatalogProduct } from '../src/catalog/api';
import type { CatalogSeed } from '../src/catalog/seed';
import type { RouteSeo } from '../src/content/routeSeo';

type ServerEntry = typeof import('./entry-server');

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// `<` must not appear raw inside a <script> body.
const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

async function fetchJson<T>(url: string): Promise<T> {
  // The API scales to zero, so the first call may be a slow cold start.
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

function headTags(seo: RouteSeo, business: unknown): string {
  const e = escapeHtml;
  const lines = [
    `<title>${e(seo.title)}</title>`,
    `<meta name="description" content="${e(seo.description)}" />`,
    `<meta name="robots" content="${seo.robots}" />`,
    `<meta property="og:title" content="${e(seo.title)}" />`,
    `<meta property="og:description" content="${e(seo.description)}" />`,
    `<meta name="twitter:title" content="${e(seo.title)}" />`,
    `<meta name="twitter:description" content="${e(seo.description)}" />`,
    `<script type="application/ld+json">${scriptJson(business)}</script>`,
  ];
  if (seo.canonical) {
    lines.push(
      `<link rel="canonical" href="${e(seo.canonical)}" />`,
      `<meta property="og:url" content="${e(seo.canonical)}" />`,
      `<meta name="twitter:url" content="${e(seo.canonical)}" />`
    );
  }
  for (const [id, data] of Object.entries(seo.jsonLd)) {
    lines.push(`<script type="application/ld+json" data-route-ld="${id}">${scriptJson(data)}</script>`);
  }
  return lines.join('\n  ');
}

const SEO_BLOCK = /<!-- route-seo:start[\s\S]*?route-seo:end -->/;
const HERO_PRELOAD = /<!-- hero-preload:start[\s\S]*?hero-preload:end -->/;
const ROOT = '<div id="root"></div>';

export function prerender({ apiUrl }: { apiUrl: string }): Plugin {
  let config: ResolvedConfig;
  let bundled = false;
  return {
    name: 'mbros-prerender',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    writeBundle() {
      bundled = true;
    },
    async closeBundle() {
      if (!bundled) return; // the main build failed; let its own error surface
      const { root, logger, mode } = config;
      const outDir = path.resolve(root, config.build.outDir);
      const serverDir = path.resolve(root, 'node_modules/.cache/mbros-prerender');

      await build({
        configFile: false,
        root,
        mode,
        logLevel: 'warn',
        plugins: [react()],
        resolve: { alias: { '@': root } },
        build: {
          ssr: path.resolve(root, 'prerender/entry-server.tsx'),
          outDir: serverDir,
          emptyOutDir: true,
          copyPublicDir: false,
          // Image URLs in the HTML must match the client build's asset folder.
          rollupOptions: {
            output: { entryFileNames: 'entry-server.mjs', assetFileNames: 'assets/v2/[name]-[hash][extname]' },
          },
        },
      });
      const server = (await import(
        `${pathToFileURL(path.join(serverDir, 'entry-server.mjs')).href}?t=${Date.now()}`
      )) as ServerEntry;

      let categories: CatalogCategory[] = server.DEFAULT_CATALOG_CATEGORIES;
      let products: CatalogProduct[] | null = null;
      if (apiUrl) {
        const base = apiUrl.replace(/\/$/, '');
        try {
          const [cats, prods] = await Promise.all([
            fetchJson<{ categories?: CatalogCategory[] }>(`${base}/public/catalog/categories`),
            fetchJson<{ products?: CatalogProduct[] }>(`${base}/public/catalog/products`),
          ]);
          if (cats.categories?.length) {
            categories = cats.categories.map((c) => ({ ...c, image: server.resolveCategoryImage(c.id, c.image) }));
          }
          products = prods.products ?? null;
        } catch (error) {
          logger.warn(`[prerender] catalogue API unavailable, using bundled categories: ${String(error)}`);
        }
      }
      // Slugs become file names, so accept nothing but plain slugs.
      categories = categories.filter((c) => /^[a-z0-9-]+$/.test(c.id));

      const template = await readFile(path.join(outDir, 'index.html'), 'utf8');
      if (!SEO_BLOCK.test(template) || !HERO_PRELOAD.test(template) || !template.includes(ROOT)) {
        throw new Error('[prerender] index.html is missing its route-seo, hero-preload or #root markers');
      }
      const business = server.localBusinessSchema(server.SITE_SETTINGS);

      const writePage = async (file: string, seo: RouteSeo, body: string, seed?: CatalogSeed) => {
        let html = template
          .replace(SEO_BLOCK, () => headTags(seo, business))
          .replace(
            ROOT,
            () =>
              `<div id="root">${body}</div>` +
              (seed ? `\n  <script>window.__MBROS_CATALOG_SEED__=${scriptJson(seed)}</script>` : '')
          );
        if (file !== 'index.html') html = html.replace(HERO_PRELOAD, '');
        const target = path.join(outDir, file);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, html);
      };

      const routes = [
        '/',
        '/catalogue',
        ...Object.keys(server.GUIDES),
        ...categories.map((c) => `/veneers/${c.id}`).filter((r) => !(r in server.GUIDES)),
        ...Object.keys(server.LEGAL_ROUTES),
      ];
      for (const route of routes) {
        const guide = server.GUIDES[route];
        const slug = !guide && route.startsWith('/veneers/') ? route.slice('/veneers/'.length) : null;
        let seed: CatalogSeed = { categories, products: [], scope: 'none' };
        if (products && (route === '/catalogue' || guide?.stock || guide?.priceTable)) seed = { categories, products, scope: 'all' };
        if (products && slug) {
          seed = {
            categories,
            products: products.filter((p) => p.catalogueCategoryId === slug),
            scope: { category: slug },
          };
        }
        // Flat files: the host serves veneers/x.html at /veneers/x with no
        // trailing-slash redirect, which matches the canonicals.
        const file = route === '/' ? 'index.html' : `${route.slice(1)}.html`;
        await writePage(file, server.getRouteSeo(route, categories), server.renderRoute(route, seed), seed);
      }

      const missing = server.getRouteSeo('/404', categories);
      await writePage('404.html', missing, server.renderRoute('/404', { categories, products: [], scope: 'none' }));
      // Empty shell for /shared/<token> boards; the content is private and live.
      await writePage('shared-project.html', { ...missing, title: 'Your curated selection | M Bros Veneers', description: 'A curated veneer selection from M Bros Veneers.' }, '');

      const urls = routes.map((r) => `  <url><loc>${server.SITE_ORIGIN}${r}</loc></url>`).join('\n');
      await writeFile(
        path.join(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      );
      await rm(serverDir, { recursive: true, force: true });
      logger.info(`[prerender] ${routes.length} pages, ${products?.length ?? 0} products`);
    },
  };
}
