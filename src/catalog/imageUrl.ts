// Derives the small-thumbnail sibling URL for an image uploaded through the
// MONE API, mirroring its `buildVariantKey` naming convention (insert
// `-thumb` before the extension). Every image uploaded via /inventory/images
// or /website/media has a `-thumb.webp` sibling stored alongside the
// full-quality one. Pure string transform — no network call.
//
// Only use this for genuinely small (thumbnail-scale) image slots. The main
// product card grids and hero images should keep the full-quality URL the
// API already returns (capped at 2000px / WebP quality 88 server-side).
export function thumbnailUrlFor(url: string): string {
  if (!/^https:\/\/assets\.mbrosveneers\.com\//i.test(url) || url.includes('-thumb.')) {
    return url;
  }
  const lastDot = url.lastIndexOf('.');
  const lastSlash = url.lastIndexOf('/');
  if (lastDot === -1 || lastDot < lastSlash) return url;
  return `${url.slice(0, lastDot)}-thumb${url.slice(lastDot)}`;
}

// Derives the after-polish sibling URL (insert `-polished-v1` before the
// extension), mirroring the MONE API's polished-variant naming. Returns null
// when the image has no polished sibling: not an assets-host URL, already a
// polished/thumbnail variant, or not a polishable sheet photo (a `lot-source`
// upload, or a `lot-render` ending `-clean.webp`). Pure string transform.
export function polishedUrlFor(url: string): string | null {
  if (!/^https:\/\/assets\.mbrosveneers\.com\//i.test(url)) return null;
  if (url.includes('-polished-') || url.includes('-thumb.')) return null;
  const polishable =
    url.includes('/lot-source/') || (url.includes('/lot-render/') && url.endsWith('-clean.webp'));
  if (!polishable) return null;
  const lastDot = url.lastIndexOf('.');
  const lastSlash = url.lastIndexOf('/');
  if (lastDot === -1 || lastDot < lastSlash) return null;
  return `${url.slice(0, lastDot)}-polished-v1${url.slice(lastDot)}`;
}

/** After-polish sibling of `url`, only for items whose category has polish preview on. */
export function polishedUrlForItem(item: { polishPreview?: boolean }, url: string): string | null {
  return item.polishPreview ? polishedUrlFor(url) : null;
}

// True for a generated room render that is already shown after polish
// (`...-p1.webp` under `lot-render`); the lightbox tags these.
export function isPolishedRender(url: string): boolean {
  return url.includes('/lot-render/') && url.endsWith('-p1.webp');
}
