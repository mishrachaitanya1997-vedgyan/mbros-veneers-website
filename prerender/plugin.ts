// Writes one static HTML file per public route after `vite build`, so search
// engines and AI crawlers get each page's own title, canonical and content
// without running JavaScript. Also emits 404.html, the /shared/* shell,
// sitemap.xml and the worker that keeps veneer pages live between deploys. Any failure fails the build: public/_redirects has no
// catch-all, so a half-finished build must never be deployed.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { build, type Plugin, type ResolvedConfig } from 'vite';
import type { CatalogCategory, CatalogProduct } from '../src/catalog/api';
import type { CatalogSeed } from '../src/catalog/seed';
import type { RouteSeo } from '../src/content/routeSeo';
import { assertTemplate, buildPage, sitemapXml } from './html';
import type { BuildData } from './worker';

type ServerEntry = typeof import('./entry-server');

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

const HISTORY_FILE = 'veneer-history.json';
const MAX_HISTORY_LOTS = 500;

/** Every lot the live site knows about, current and past; empty before the first deploy that wrote the file. */
async function previousLots(origin: string, logger: ResolvedConfig['logger']): Promise<CatalogProduct[]> {
  try {
    const res = await fetch(`${origin}/${HISTORY_FILE}`, { signal: AbortSignal.timeout(20_000) });
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as CatalogProduct[];
  } catch (error) {
    // On Cloudflare, deploying without it would drop every sold-out page for good.
    if (process.env.CF_PAGES) throw new Error(`[prerender] could not read ${HISTORY_FILE}: ${String(error)}`);
    logger.warn(`[prerender] ${HISTORY_FILE} unavailable: ${String(error)}`);
    return [];
  }
}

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
      const workerDir = `${serverDir}-worker`;

      const nodeBuild = build({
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
      // The same renderer bundled for Cloudflare, with every dependency inlined.
      const workerBuild = build({
        configFile: false,
        root,
        mode,
        logLevel: 'warn',
        plugins: [react()],
        resolve: { alias: { '@': root } },
        ssr: { target: 'webworker', noExternal: true, resolve: { conditions: ['workerd', 'worker', 'module', 'browser', 'production'] } },
        build: {
          ssr: path.resolve(root, 'prerender/worker.ts'),
          outDir: workerDir,
          emptyOutDir: true,
          copyPublicDir: false,
          minify: true,
          rollupOptions: {
            output: { entryFileNames: 'worker.mjs', assetFileNames: 'assets/v2/[name]-[hash][extname]', inlineDynamicImports: true },
          },
        },
      });
      await Promise.all([nodeBuild, workerBuild]);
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
            categories = cats.categories;
          }
          products = prods.products ?? null;
        } catch (error) {
          logger.warn(`[prerender] catalogue API unavailable, using bundled categories: ${String(error)}`);
        }
      }
      // Slugs become file names, so accept nothing but plain slugs.
      categories = server.cleanCategories(categories);

      const template = await readFile(path.join(outDir, 'index.html'), 'utf8');
      assertTemplate(template);
      const business = server.localBusinessSchema(server.SITE_SETTINGS);

      const writePage = async (file: string, seo: RouteSeo, body: string, seed?: CatalogSeed) => {
        const html = buildPage(template, { seo, business, body, seed, isHome: file === 'index.html' });
        const target = path.join(outDir, file);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, html);
      };

      const routes = server.publicRoutes(categories);
      const veneers = server.groupVeneers(products ?? []);
      for (const route of routes) {
        const seed = server.routeSeed(route, categories, products);
        // Flat files: the host serves veneers/x.html at /veneers/x with no
        // trailing-slash redirect, which matches the canonicals.
        const file = route === '/' ? 'index.html' : `${route.slice(1)}.html`;
        await writePage(file, server.getRouteSeo(route, categories), server.renderRoute(route, seed), seed);
      }

      // Static copies double as the fallback if the worker cannot run.
      for (const veneer of veneers) {
        const seed = server.veneerSeed(products ?? [], veneer.slug, categories)!;
        await writePage(`veneer/${veneer.slug}.html`, server.veneerSeo(veneer, false), server.renderRoute(veneer.path, seed), seed);
      }

      // Lots published by the previous deploy whose address is no longer live.
      // Carrying them forward keeps sold-out pages and rename redirects working.
      const liveSlugs = new Set(veneers.map((v) => v.slug));
      const history = server
        .groupVeneers(await previousLots(server.SITE_ORIGIN, logger))
        .filter((v) => !liveSlugs.has(v.slug))
        .flatMap((v) => v.lots)
        .slice(0, MAX_HISTORY_LOTS);
      await writeFile(path.join(outDir, HISTORY_FILE), JSON.stringify([...(products ?? []), ...history]));

      const missing = server.getRouteSeo('/404', categories);
      await writePage('404.html', missing, server.renderRoute('/404', { categories, products: [], scope: 'none' }));
      // Empty shell for /shared/<token> boards; the content is private and live.
      await writePage('shared-project.html', { ...missing, title: 'Your curated selection | M Bros Veneers', description: 'A curated veneer selection from M Bros Veneers.' }, '');

      await writeFile(
        path.join(outDir, 'sitemap.xml'),
        sitemapXml(routes, veneers)
      );

      if (apiUrl) {
        const workerCode = await readFile(path.join(workerDir, 'worker.mjs'), 'utf8');
        const data: BuildData = {
          buildId: String(Date.now()), apiUrl: apiUrl.replace(/\/$/, ''), template, categories, products: products ?? [], history,
        };
        await writeFile(path.join(outDir, '_worker.js'), `globalThis.__MBROS_BUILD__ = ${JSON.stringify(data)};\n${workerCode}`);
        await writeFile(
          path.join(outDir, '_routes.json'),
          JSON.stringify({ version: 1, include: ['/veneer/*', '/veneers/*', '/catalogue', '/catalogue/*', '/sitemap.xml'], exclude: [] })
        );
      }
      await Promise.all([serverDir, workerDir].map((dir) => rm(dir, { recursive: true, force: true })));
      logger.info(`[prerender] ${routes.length + veneers.length} pages, ${products?.length ?? 0} products`);
    },
  };
}
