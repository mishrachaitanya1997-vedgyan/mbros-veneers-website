// Turns the built index.html into a finished page. Shared by the build
// (plugin.ts) and by the worker that renders newly uploaded veneers (worker.ts).
import type { CatalogSeed } from '../src/catalog/seed';
import { SITE_ORIGIN } from '../src/content/origin';
import type { RouteSeo } from '../src/content/routeSeo';

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// `<` must not appear raw inside a <script> body.
const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

const SEO_BLOCK = /<!-- route-seo:start[\s\S]*?route-seo:end -->/;
const HERO_PRELOAD = /<!-- hero-preload:start[\s\S]*?hero-preload:end -->/;
const SOCIAL_IMAGE = /\s*<meta (?:property="og:image(?::\w+)?"|name="twitter:image") content="[^"]*" \/>/g;
const ROOT = '<div id="root"></div>';

export function assertTemplate(template: string): void {
  if (!SEO_BLOCK.test(template) || !HERO_PRELOAD.test(template) || !template.includes(ROOT)) {
    throw new Error('[prerender] index.html is missing its route-seo, hero-preload or #root markers');
  }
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
  if (seo.image) {
    lines.push(
      `<meta property="og:image" content="${e(seo.image)}" />`,
      `<meta name="twitter:image" content="${e(seo.image)}" />`,
      `<link rel="preload" as="image" href="${e(seo.image)}" fetchpriority="high" referrerpolicy="no-referrer" />`
    );
  }
  for (const [id, data] of Object.entries(seo.jsonLd)) {
    lines.push(`<script type="application/ld+json" data-route-ld="${id}">${scriptJson(data)}</script>`);
  }
  return lines.join('\n  ');
}

export function buildPage(
  template: string,
  { seo, business, body, seed, isHome = false }: { seo: RouteSeo; business: unknown; body: string; seed?: CatalogSeed; isHome?: boolean }
): string {
  let html = seo.image ? template.replace(SOCIAL_IMAGE, '') : template;
  html = html
    .replace(SEO_BLOCK, () => headTags(seo, business))
    .replace(
      ROOT,
      () =>
        `<div id="root">${body}</div>` +
        (seed ? `\n  <script>window.__MBROS_CATALOG_SEED__=${scriptJson(seed)}</script>` : '')
    );
  return isHome ? html : html.replace(HERO_PRELOAD, '');
}

export function sitemapXml(routes: string[], veneers: { path: string; images: string[] }[]): string {
  const entries = [...routes.map((path) => ({ path, images: [] as string[] })), ...veneers];
  const urls = entries.map(({ path, images }) => {
    const pictures = images.map((url) => `<image:image><image:loc>${escapeHtml(url)}</image:loc></image:image>`).join('');
    return `  <url><loc>${escapeHtml(SITE_ORIGIN + path)}</loc>${pictures}</url>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    `${urls.join('\n')}\n</urlset>\n`
  );
}
