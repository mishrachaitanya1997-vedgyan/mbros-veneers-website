// Words and structured data for a single veneer page. Everything is derived
// from the lot itself, so a newly uploaded veneer needs no writing.
import { hasPrice, veneerPrice, veneerSizes, type VeneerPageData } from '../catalog/veneerPages';
import { CATEGORY_GUIDES, type Faq } from './guides';
import { breadcrumbSchema, faqSchema, INDEXABLE, SITE_ORIGIN, type RouteSeo } from './routeSeo';
import { DISTRICT_NAMES } from './serviceAreas';
import { SITE_SETTINGS } from './siteSettings';

const list = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items.join(''));
const alsoCalled = (page: VeneerPageData) => (page.typeAlso ? `, also called ${page.typeAlso}` : '');
const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

export function veneerSummary(page: VeneerPageData, soldOut: boolean): string {
  const type = page.typeLabel.toLowerCase();
  const sizes = veneerSizes(page);
  return [
    `${page.shortName} is ${article(type)} ${type}${alsoCalled(page)}.`,
    soldOut
      ? 'Our last lot has sold. Ask us when the next one is due, or for a close match.'
      : `See full sheets${sizes.length ? ` in ${list(sizes)}` : ''} at M Bros Veneers & Ply, Lakadganj, Nagpur.`,
  ].join(' ');
}

export function veneerFaqs(page: VeneerPageData, soldOut: boolean): Faq[] {
  const price = veneerPrice(page);
  const type = page.typeLabel.toLowerCase();
  const about = page.categoryId ? CATEGORY_GUIDES[page.categoryId]?.sections[0]?.paragraphs?.[0] : undefined;
  return [
    {
      question: `Where can I buy ${page.shortName} in Nagpur?`,
      answer: soldOut
        ? `M Bros Veneers & Ply in Lakadganj, Nagpur has stocked it, but the last lot has sold. Call ${SITE_SETTINGS.phoneDisplay} to ask about the next lot.`
        : `At M Bros Veneers & Ply, ${SITE_SETTINGS.address.full}. We are open Monday to Saturday, 10:30 am to 8 pm. Call ${SITE_SETTINGS.phoneDisplay} first and we will keep the sheets ready.`,
    },
    {
      question: `What is the price of ${page.shortName} in Nagpur?`,
      answer: price
        ? `${price.perSqFt} (${price.perSqM})${price.sheet ? `, ${price.sheet}` : ''}. GST and transport are extra. Rates change, so please confirm on your quotation.`
        : `The rate for this lot is given on request, because it depends on size and quantity. Call ${SITE_SETTINGS.phoneDisplay} for today's price.`,
    },
    {
      question: `What type of veneer is ${page.name}?`,
      answer: `It is ${article(type)} ${type}${alsoCalled(page)}.${about ? ` ${about}` : ''}`,
    },
    {
      question: `Can I order ${page.shortName} from outside Nagpur?`,
      answer: `Yes. If you are in ${DISTRICT_NAMES.join(', ')} or another nearby district, call us with your sizes. We will check stock and discuss transport and its cost before you pay.`,
    },
  ];
}

export function veneerSeo(page: VeneerPageData, soldOut: boolean): RouteSeo {
  const url = `${SITE_ORIGIN}${page.path}`;
  const price = veneerPrice(page);
  const sizes = veneerSizes(page);
  const guide = page.categoryId ? CATEGORY_GUIDES[page.categoryId] : undefined;
  const typeNote = page.categoryId === 'recon-veneer' ? 'Engineered / Hybrid Veneer' : page.typeLabel;
  const title =
    page.typeLabel.toLowerCase().split(' ').every((word) => page.shortName.toLowerCase().includes(word))
      ? `${page.shortName} in Nagpur: Price & Photos | M Bros`
      : `${page.shortName} in Nagpur: ${typeNote} | M Bros`;
  const facts = [sizes.length && `${list(sizes)} sheets`, price?.perSqFt].filter(Boolean).join(', ');
  const description = [
    `${page.shortName} in Nagpur: ${page.typeLabel.toLowerCase()}${page.typeAlso ? ` (${page.typeAlso.split(/, | or /)[0]})` : ''}${facts ? `, ${facts}` : ''}.`,
    `See it at M Bros Veneers, Lakadganj. Call ${SITE_SETTINGS.phoneDisplay}.`,
  ].join(' ');
  const pricedLots = page.lots.filter(hasPrice);

  return {
    title,
    description,
    canonical: url,
    robots: INDEXABLE,
    image: page.images[0],
    jsonLd: {
      breadcrumbs: breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Catalogue', path: '/catalogue' },
        ...(guide ? [{ name: guide.heading, path: `/veneers/${page.categoryId}` }] : []),
        { name: page.shortName, path: page.path },
      ]),
      faq: faqSchema(veneerFaqs(page, soldOut)),
      // Google rejects a Product without an offer, so lots priced on request describe the page instead.
      ...(pricedLots.length > 0
        ? {
            product: {
              '@context': 'https://schema.org',
              '@type': 'Product',
              '@id': `${url}#product`,
              name: page.heading,
              ...(page.aliases.length ? { alternateName: page.aliases } : {}),
              description,
              image: page.images,
              url,
              category: page.typeLabel,
              ...(pricedLots[0].lotNo ? { sku: pricedLots[0].lotNo } : {}),
              offers: pricedLots.map((lot) => ({
                '@type': 'Offer',
                url,
                price: lot.sellingPricePerSqM,
                priceCurrency: 'INR',
                priceSpecification: {
                  '@type': 'UnitPriceSpecification',
                  price: lot.sellingPricePerSqM,
                  priceCurrency: 'INR',
                  valueAddedTaxIncluded: false,
                  referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MTK' },
                },
                itemCondition: 'https://schema.org/NewCondition',
                availability: `https://schema.org/${soldOut || lot.stockStatus === 'out_of_stock' ? 'OutOfStock' : 'InStock'}`,
                seller: { '@id': `${SITE_ORIGIN}/#business` },
              })),
            },
          }
        : {
            page: {
              '@context': 'https://schema.org',
              '@type': 'ItemPage',
              name: `${page.heading} in Nagpur`,
              ...(page.aliases.length ? { alternateName: page.aliases } : {}),
              description,
              url,
              primaryImageOfPage: { '@type': 'ImageObject', contentUrl: page.images[0], name: page.heading },
              about: { '@type': 'Thing', name: page.heading },
              provider: { '@id': `${SITE_ORIGIN}/#business` },
            },
          }),
    },
  };
}
