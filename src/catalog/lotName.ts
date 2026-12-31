import type { CatalogProduct } from './api';

const KEEP_UPPER = new Set(['AAA', 'HDBX']);
/** Words in inventory names that are lot-code prefixes, not wood names. */
const CODE_WORDS = new Set(['MB', 'SG', 'CL', 'LOT', 'TEMP', 'QC', 'TEST', 'DEMO', 'SAMPLE']);

/** Singular, buyer-facing type per catalogue category, plus the other names people search for. */
const CATEGORY_LABELS: Record<string, { label: string; also?: string }> = {
  'natural-veneer': { label: 'Natural Veneer', also: 'natural wood veneer' },
  'fumed-veneer': { label: 'Fumed Veneer', also: 'smoked veneer' },
  'dyed-veneer': { label: 'Dyed Veneer', also: 'coloured veneer' },
  'recon-veneer': { label: 'Engineered Veneer', also: 'hybrid veneer, recon veneer or reconstituted veneer' },
  'solidwood-fluted-veneer': { label: 'Fluted Veneer', also: 'fluted panel' },
  'textured-veneer': { label: 'Textured Veneer', also: 'embossed or etched veneer' },
  'marquetry-veneer': { label: 'Marquetry Veneer', also: 'inlay veneer' },
  'prefinished-veneer': { label: 'Prefinished Veneer', also: 'precoloured veneer' },
  'metallic-veneer': { label: 'Metallic Veneer' },
  'designer-veneer': { label: 'Designer Veneer', also: 'decorative veneer' },
  planks: { label: 'Wood Plank' },
  louvre: { label: 'Louvre Panel', also: 'louver panel' },
  'exterior-wall-cladding': { label: 'Exterior Wall Cladding' },
  'wpc-cladding': { label: 'WPC Cladding' },
  'ombr-veneer-gradient-veneer': { label: 'Ombré Veneer', also: 'gradient veneer' },
};

export function categoryLabel(categoryId?: string | null): { label: string; also?: string } {
  if (!categoryId) return { label: 'Veneer' };
  // A category added later is named after its id: "stone-veneers" becomes "Stone Veneer".
  return CATEGORY_LABELS[categoryId] ?? { label: titleCase(categoryId.replace(/-+/g, ' ').replace(/\bveneers$/, 'veneer').trim()) };
}

export const titleCase = (text: string): string =>
  text.replace(/\p{L}+/gu, (word) => (KEEP_UPPER.has(word) ? word : word[0].toUpperCase() + word.slice(1).toLowerCase()));

/** The words of an inventory name that describe the wood; '' when it is only a code. */
function woodWords(raw?: string | null): string {
  const words = (raw ?? '')
    .replace(/\bQTR\b(\s+CUT\b)?/i, 'Quarter Cut')
    .replace(/\//g, ' / ')
    .split(/\s+/)
    .filter((word) => word === '/' || (/\p{L}/u.test(word) && !/\d/.test(word) && !CODE_WORDS.has(word.toUpperCase())));
  // "SANDDUNE VENEER" and "SANDDUNE" are the same design.
  const text = words.join(' ').replace(/(^|\s)veneers?$/i, '').replace(/^[\s/-]+|[\s/-]+$/g, '');
  if (!/\p{L}{3,}/u.test(text)) return '';
  return titleCase(text);
}

/** Wood or design name, e.g. "Sanddune" or "White Oak Crown HDBX"; null when the lot only has a code. */
export function woodName(product: CatalogProduct): string | null {
  const own = woodWords(product.variantName);
  if (own) return own;
  const tag = woodWords(product.tag);
  return tag && !/^in stock$/i.test(tag) ? tag : null;
}

/**
 * Buyer-facing name for a lot, e.g. "American Walnut Quarter Cut". Lots that
 * only have a code are named by type and code: "Natural Veneer MB 168/22".
 */
export function lotName(product: CatalogProduct): string {
  const wood = woodName(product);
  if (wood) return wood;
  const code = product.variantName?.trim() || product.lotNo?.trim() || '';
  return `${categoryLabel(product.catalogueCategoryId).label} ${code}`.trim();
}

/** Sheet size in feet, e.g. "10x4 ft". */
export function sheetSize(product: CatalogProduct): string | undefined {
  const feet = sheetFeet(product);
  return feet && `${feet.length}x${feet.width} ft`;
}

export function sheetFeet(product: CatalogProduct): { length: number; width: number } | undefined {
  if (!product.lengthM || !product.widthM) return undefined;
  const feet = (metres: number) => Math.round(metres * 3.28084);
  return { length: feet(product.lengthM), width: feet(product.widthM) };
}
