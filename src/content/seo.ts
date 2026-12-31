import type { RouteSeo } from './routeSeo';

// Browser-side head updates for SPA navigation. The first page load already
// has the right tags in its prerendered HTML (see prerender/plugin.ts).

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string | null): void {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

export function applyRouteSeo(seo: RouteSeo): void {
  document.title = seo.title;
  setCanonical(seo.canonical);
  setMeta('name', 'description', seo.description);
  setMeta('name', 'robots', seo.robots);
  setMeta('property', 'og:title', seo.title);
  setMeta('property', 'og:description', seo.description);
  setMeta('name', 'twitter:title', seo.title);
  setMeta('name', 'twitter:description', seo.description);
  if (seo.canonical) {
    setMeta('property', 'og:url', seo.canonical);
    setMeta('name', 'twitter:url', seo.canonical);
  }

  if (seo.image) {
    setMeta('property', 'og:image', seo.image);
    setMeta('name', 'twitter:image', seo.image);
  }

  document.querySelectorAll('script[data-route-ld]').forEach((el) => el.remove());
  for (const [id, data] of Object.entries(seo.jsonLd)) {
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-route-ld', id);
    el.textContent = JSON.stringify(data);
    document.head.appendChild(el);
  }
}
