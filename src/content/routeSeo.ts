// Single source of truth for each route's title, description, canonical,
// robots and structured data. Used twice: at build time to write static HTML
// (prerender/plugin.ts) and in the browser on SPA navigation (seo.ts).
import type { CatalogCategory } from '../catalog/api';
import { titleCase } from '../catalog/lotName';
import { CATEGORY_GUIDES, GUIDES, guideTrail, type Faq } from './guides';
import { SITE_ORIGIN } from './origin';
import { NAGPUR_DISTRICT_TOWNS, NEARBY_DISTRICTS } from './serviceAreas';
import { SITE_SETTINGS, type SiteSettings } from './siteSettings';

export { SITE_ORIGIN };

export type RouteSeo = {
  title: string;
  description: string;
  canonical: string | null;
  robots: string;
  jsonLd: Record<string, unknown>;
  /** Social preview image, when the page has its own. */
  image?: string;
};

export const LEGAL_ROUTES: Record<string, { title: string; description: string }> = {
  '/privacy': {
    title: 'Privacy Policy | M Bros Veneers',
    description: 'How M Bros Veneers, Nagpur collects, uses and protects information on this website and in the Showroom app.',
  },
  '/account-deletion': {
    title: 'Privacy Choices & Account Deletion | M Bros Veneers',
    description: 'How to delete your M Bros Veneers Showroom app account and manage your personal data.',
  },
  '/terms': {
    title: 'Terms of Use | M Bros Veneers',
    description: 'Terms of use for the M Bros Veneers website and Showroom app.',
  },
  '/support': {
    title: 'Support | M Bros Veneers',
    description: 'Get help with the M Bros Veneers Showroom app or contact our showroom in Lakadganj, Nagpur.',
  },
};

export const INDEXABLE = 'index, follow, max-image-preview:large';
const NOT_INDEXABLE = 'noindex, nofollow';

export function localBusinessSchema(s: SiteSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HomeGoodsStore',
    '@id': `${SITE_ORIGIN}/#business`,
    name: s.legalName,
    alternateName: s.businessName,
    url: `${SITE_ORIGIN}/`,
    image: `${SITE_ORIGIN}/images/hero-walnut-burl.webp`,
    telephone: s.phone,
    email: s.email,
    priceRange: s.priceRange,
    address: {
      '@type': 'PostalAddress',
      streetAddress: s.address.street,
      addressLocality: s.address.locality,
      addressRegion: s.address.region,
      postalCode: s.address.postalCode,
      addressCountry: s.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: s.geo.latitude, longitude: s.geo.longitude },
    hasMap: s.mapUrl,
    openingHoursSpecification: s.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
      ...(h.note ? { description: h.note } : {}),
    })),
    areaServed: [
      { '@type': 'City', name: 'Nagpur' },
      ...NAGPUR_DISTRICT_TOWNS.map((name) => ({ '@type': 'City', name: `${name}, Nagpur district` })),
      ...NEARBY_DISTRICTS.map((d) => ({ '@type': 'AdministrativeArea', name: `${d.name}, ${d.state}` })),
    ],
    sameAs: s.instagramUrl ? [s.instagramUrl] : [],
  };
}

function collectionsSchema(categories: CatalogCategory[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Wood veneer collections at M Bros Veneers, Nagpur',
    itemListElement: categories.map((category, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: category.title,
      url: `${SITE_ORIGIN}/veneers/${category.id}`,
    })),
  };
}

export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      item: `${SITE_ORIGIN}${entry.path}`,
    })),
  };
}

export function faqSchema(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export function categoryHeading(category: CatalogCategory): string {
  const title = category.title.trim();
  // Staff sometimes type category names in capitals.
  return CATEGORY_GUIDES[category.id]?.heading ?? (title === title.toUpperCase() ? titleCase(title) : title);
}

export function categoryDescription(category: CatalogCategory): string {
  return category.description.trim() || `${categoryHeading(category)} at the M Bros Veneers showroom.`;
}

export function notFoundSeo(): RouteSeo {
  return {
    title: 'Page Not Found | M Bros Veneers',
    description: 'This page is not available. Browse the M Bros Veneers catalogue instead.',
    canonical: null,
    robots: NOT_INDEXABLE,
    jsonLd: {},
  };
}

export function categorySeo(category: CatalogCategory): RouteSeo {
  const path = `/veneers/${category.id}`;
  const guide = CATEGORY_GUIDES[category.id];
  return {
    title: guide?.seoTitle ?? `${categoryHeading(category)} in Nagpur | M Bros Veneers`,
    description: `${categoryDescription(category)} See them in person at our showroom in Lakadganj, Nagpur. Call ${SITE_SETTINGS.phoneDisplay}.`,
    canonical: `${SITE_ORIGIN}${path}`,
    robots: INDEXABLE,
    jsonLd: {
      breadcrumbs: breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Catalogue', path: '/catalogue' },
        { name: categoryHeading(category), path },
      ]),
      ...(guide?.faqs.length ? { faq: faqSchema(guide.faqs) } : {}),
    },
  };
}

/** SEO for every route except /shared/<token>, which manages its own head. */
export function getRouteSeo(path: string, categories: CatalogCategory[]): RouteSeo {
  if (path === '/') {
    return {
      title: 'Veneer in Nagpur: Wood Veneer Sheets & Ply | M Bros Veneers',
      description:
        'Veneer shop and plywood dealer in Lakadganj, Nagpur. See teak, oak, walnut, burl and fluted veneer sheets, plywood and laminates. Open Mon to Sat, 10:30 to 8.',
      canonical: `${SITE_ORIGIN}/`,
      robots: INDEXABLE,
      jsonLd: { collections: collectionsSchema(categories) },
    };
  }
  if (path === '/catalogue' || path.startsWith('/catalogue/')) {
    return {
      title: 'Veneer Catalogue Nagpur: Natural & Engineered | M Bros',
      description:
        'Browse natural, fumed, dyed, engineered and textured wood veneer sheets in stock at M Bros Veneers, Lakadganj, Nagpur. See photos, lots and prices.',
      canonical: `${SITE_ORIGIN}/catalogue`,
      robots: INDEXABLE,
      jsonLd: {
        collections: collectionsSchema(categories),
        breadcrumbs: breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Catalogue', path: '/catalogue' },
        ]),
      },
    };
  }
  const guide = GUIDES[path];
  if (guide) {
    return {
      title: guide.title,
      description: guide.description,
      canonical: `${SITE_ORIGIN}${path}`,
      robots: INDEXABLE,
      jsonLd: {
        breadcrumbs: breadcrumbSchema(guideTrail(path)),
        ...(guide.faqs.length ? { faq: faqSchema(guide.faqs) } : {}),
      },
    };
  }
  if (path.startsWith('/veneers/')) {
    const slug = path.slice('/veneers/'.length).replace(/\/$/, '');
    const category = categories.find((entry) => entry.id === slug);
    return category ? categorySeo(category) : notFoundSeo();
  }
  const legal = LEGAL_ROUTES[path];
  if (legal) {
    return { ...legal, canonical: `${SITE_ORIGIN}${path}`, robots: INDEXABLE, jsonLd: {} };
  }
  return notFoundSeo();
}
