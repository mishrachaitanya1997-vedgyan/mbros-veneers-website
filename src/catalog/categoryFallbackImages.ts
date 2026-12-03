/**
 * Bundled fallback thumbnails for catalogue categories whose `image` field is
 * empty in the public CMS API. Keyed by category slug (`<id>.webp`).
 */
const bundledModules = import.meta.glob<string>('../assets/categories/*.webp', {
  eager: true,
  import: 'default',
});

const FALLBACK_IMAGES: Record<string, string> = {};
for (const [path, url] of Object.entries(bundledModules)) {
  const match = path.match(/\/([^/]+)\.webp$/);
  if (match) {
    FALLBACK_IMAGES[match[1]] = url;
  }
}

/** Returns the API image when present, otherwise a bundled category fallback. */
export function resolveCategoryImage(categoryId: string, apiImage?: string | null): string {
  const trimmed = apiImage?.trim();
  if (trimmed) return trimmed;
  return FALLBACK_IMAGES[categoryId] ?? '';
}
