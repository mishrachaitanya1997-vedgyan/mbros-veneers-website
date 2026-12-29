import type { CatalogProduct } from './api';
import { sheetSize } from './lotName';

export const SQ_FT_PER_SQ_M = 10.7639;

const rupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;
const range = (min: number, max: number) =>
  Math.round(min) === Math.round(max) ? rupees(min) : `${rupees(min)} to ${rupees(max)}`;

const searchText = (p: CatalogProduct) => `${p.variantName ?? ''} ${p.title ?? ''} ${p.tag ?? ''} ${p.description ?? ''}`.toLowerCase();
// Titles of dyed lots name one shared product, so only the lot's own name says which wood it is.
const ownName = (p: CatalogProduct) => `${p.variantName ?? ''} ${p.tag ?? ''}`.toLowerCase();
// Lots recorded in inventory with Mikasa / Greenlam as the supplier (checked 29 Dec 2026).
// The public API does not expose suppliers. Sold-out lots drop off by themselves; add new ones here.
const MIKASA_LOTS = new Set(['AMC-162', 'AMC 158', '55', 'TEMP-01', '0105', '0130', '0188/29']);
const isNatural = (p: CatalogProduct) => p.catalogueCategoryId === 'natural-veneer';

export type StockFilter = 'teak' | 'oak' | 'walnut' | 'burl' | 'sucupira' | 'mikasa' | 'tenByFour';

/** Lots for a wood-species page. Teak and walnut mean the natural species, not lookalikes. */
export const STOCK_FILTERS: Record<StockFilter, (p: CatalogProduct) => boolean> = {
  teak: (p) => isNatural(p) && /\bteak\b/.test(searchText(p)),
  walnut: (p) => isNatural(p) && /\bwalnut\b/.test(searchText(p)),
  oak: (p) => /\boak\b/.test(searchText(p)),
  burl: (p) => /\b(burl|radica)\b/.test(searchText(p)),
  sucupira: (p) => /\bsucupira\b/.test(ownName(p)),
  mikasa: (p) => MIKASA_LOTS.has(p.lotNo ?? ''),
  tenByFour: (p) => sheetSize(p) === '10x4 ft',
};

const GROUPS: { label: string; href: string; match: (p: CatalogProduct) => boolean }[] = [
  { label: 'Teak', href: '/veneers/teak', match: STOCK_FILTERS.teak },
  { label: 'American walnut', href: '/veneers/walnut', match: STOCK_FILTERS.walnut },
  { label: 'Oak (natural)', href: '/veneers/oak', match: (p) => isNatural(p) && STOCK_FILTERS.oak(p) },
  { label: 'Smoked and fumed', href: '/veneers/fumed-veneer', match: (p) => p.catalogueCategoryId === 'fumed-veneer' },
  { label: 'Dyed', href: '/veneers/dyed-veneer', match: (p) => p.catalogueCategoryId === 'dyed-veneer' },
  { label: 'Engineered (recon)', href: '/veneers/recon-veneer', match: (p) => p.catalogueCategoryId === 'recon-veneer' },
  { label: 'Textured', href: '/veneers/textured-veneer', match: (p) => p.catalogueCategoryId === 'textured-veneer' },
];

export type PriceRow = { label: string; href: string; perSqFt: string | null; sheet8x4: string | null; sheet10x4: string | null };

function ratesPerSqFt(products: CatalogProduct[]): number[] {
  return products
    .map((p) => p.sellingPricePerSqM)
    .filter((rate): rate is number => typeof rate === 'number' && Number.isFinite(rate) && rate > 0)
    .map((rate) => rate / SQ_FT_PER_SQ_M);
}

/** Published price ranges per veneer type; null means no lot of that type has a public price. */
export function priceRows(products: CatalogProduct[]): PriceRow[] {
  return GROUPS.map(({ label, href, match }) => {
    const rates = ratesPerSqFt(products.filter(match));
    if (rates.length === 0) return { label, href, perSqFt: null, sheet8x4: null, sheet10x4: null };
    const min = Math.min(...rates);
    const max = Math.max(...rates);
    return { label, href, perSqFt: range(min, max), sheet8x4: range(min * 32, max * 32), sheet10x4: range(min * 40, max * 40) };
  });
}

/** Overall published range per sq ft, e.g. "₹158 to ₹352"; null when nothing is priced. */
export function overallPriceRange(products: CatalogProduct[]): string | null {
  const rates = ratesPerSqFt(products);
  return rates.length === 0 ? null : range(Math.min(...rates), Math.max(...rates));
}
