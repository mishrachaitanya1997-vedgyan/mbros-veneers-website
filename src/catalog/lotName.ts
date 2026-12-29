import type { CatalogProduct } from './api';

const KEEP_UPPER = new Set(['AAA', 'HDBX']);

/**
 * Buyer-facing wood name for a lot, e.g. "American Walnut Quarter Cut". The
 * API title often holds only a lot code ("NATURAL VENEER - MB 168/22"), so use
 * the variant name unless that is itself a code.
 */
export function lotName(product: CatalogProduct): string {
  const name = product.variantName?.trim();
  if (!name || /\d/.test(name)) return product.title?.trim() || `Veneer Lot ${product.lotNo ?? ''}`.trim();
  return name
    .replace(/\bQTR\b(\s+CUT\b)?/i, 'Quarter Cut')
    .replace(/\s*\/\s*/g, ' / ')
    .replace(/\p{L}+/gu, (word) => (KEEP_UPPER.has(word) ? word : word[0].toUpperCase() + word.slice(1).toLowerCase()));
}

/** Sheet size in feet, e.g. "10x4 ft". */
export function sheetSize(product: CatalogProduct): string | undefined {
  if (!product.lengthM || !product.widthM) return undefined;
  const feet = (metres: number) => Math.round(metres * 3.28084);
  return `${feet(product.lengthM)}x${feet(product.widthM)} ft`;
}
