// One public page per veneer design (/veneer/<slug>). Lots that share a name
// and type share a page, so its address survives when one lot replaces another.
import type { CatalogProduct } from './api';
import { categoryLabel, lotName, sheetFeet, sheetSize, woodName } from './lotName';
import { SQ_FT_PER_SQ_M } from './pricing';

export type VeneerPageData = {
  slug: string;
  path: string;
  /** "Sanddune" */
  name: string;
  /** "Sanddune Veneer" */
  shortName: string;
  /** "Sanddune Engineered Veneer" */
  heading: string;
  categoryId: string | null;
  /** "Engineered Veneer" */
  typeLabel: string;
  /** Other names for the type, e.g. "hybrid veneer, recon veneer or ..." */
  typeAlso?: string;
  /** Other spellings buyers use for this design. */
  aliases: string[];
  images: string[];
  lots: CatalogProduct[];
};

/** Common other spellings, keyed by lower-case design name. Add one when a name is often typed differently. */
const NAME_ALIASES: Record<string, string[]> = {
  sanddune: ['Sand Dune Veneer', 'Sandune Veneer'],
  'birds eye': ["Bird's Eye Veneer"],
};

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Adds the words of `suffix` that `name` does not already contain. */
function joinWords(name: string, suffix: string): string {
  const have = new Set(name.toLowerCase().split(/\s+/));
  return [name, ...suffix.split(' ').filter((word) => !have.has(word.toLowerCase()))].join(' ');
}

function headingFor(product: CatalogProduct): string {
  return joinWords(lotName(product), categoryLabel(product.catalogueCategoryId).label);
}

export function veneerPath(product: CatalogProduct): string {
  return `/veneer/${slugify(headingFor(product))}`;
}

const hasPhoto = (p: CatalogProduct) => Boolean(p.primaryImageUrl || p.imageUrls?.length);

export function groupVeneers(products: CatalogProduct[]): VeneerPageData[] {
  const pages = new Map<string, VeneerPageData>();
  for (const product of products) {
    // Same rule as the catalogue grid: a lot without a photo is not shown.
    if (!hasPhoto(product)) continue;
    const heading = headingFor(product);
    const slug = slugify(heading);
    if (!slug) continue;
    let page = pages.get(slug);
    if (!page) {
      const name = lotName(product);
      const type = categoryLabel(product.catalogueCategoryId);
      const isPanel = !/veneer/i.test(type.label);
      page = {
        slug,
        path: `/veneer/${slug}`,
        name,
        shortName: isPanel ? heading : woodName(product) ? joinWords(name, 'Veneer') : name,
        heading,
        categoryId: product.catalogueCategoryId ?? null,
        typeLabel: type.label,
        typeAlso: type.also,
        aliases: NAME_ALIASES[name.toLowerCase()] ?? [],
        images: [],
        lots: [],
      };
      pages.set(slug, page);
    }
    page.lots.push(product);
    for (const url of [product.primaryImageUrl, ...(product.imageUrls ?? [])]) {
      if (url && !page.images.includes(url)) page.images.push(url);
    }
  }
  return [...pages.values()];
}

/** Other veneers to link to: the same type first, then the rest. */
export function relatedVeneers(pages: VeneerPageData[], current: VeneerPageData, limit = 6): VeneerPageData[] {
  const others = pages.filter((p) => p.slug !== current.slug);
  return [
    ...others.filter((p) => p.categoryId === current.categoryId),
    ...others.filter((p) => p.categoryId !== current.categoryId),
  ].slice(0, limit);
}

const inr = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;
export const hasPrice = (p: CatalogProduct): p is CatalogProduct & { sellingPricePerSqM: number } =>
  typeof p.sellingPricePerSqM === 'number' && Number.isFinite(p.sellingPricePerSqM) && p.sellingPricePerSqM > 0;

/** Lowest published rate among the page's lots, in words; null when none has a price. */
export function veneerPrice(page: VeneerPageData): { perSqFt: string; perSqM: string; sheet?: string; lot: CatalogProduct } | null {
  const lot = page.lots.filter(hasPrice).sort((a, b) => a.sellingPricePerSqM - b.sellingPricePerSqM)[0];
  if (!lot) return null;
  const rate = lot.sellingPricePerSqM / SQ_FT_PER_SQ_M;
  const feet = sheetFeet(lot);
  return {
    lot,
    perSqFt: `${inr(rate)} per sq ft`,
    perSqM: `${inr(lot.sellingPricePerSqM)} per sq m`,
    sheet: feet && `about ${inr(rate * feet.length * feet.width)} for a ${sheetSize(lot)} sheet`,
  };
}

export const veneerSizes = (page: VeneerPageData): string[] =>
  [...new Set(page.lots.map(sheetSize).filter((size): size is string => Boolean(size)))];
