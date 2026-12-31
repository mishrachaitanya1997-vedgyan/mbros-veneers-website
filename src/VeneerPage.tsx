import { useEffect, useState } from 'react';
import { MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DownloadImageDialog } from '@/components/DownloadImageDialog';
import { EnquiryDialog } from '@/components/EnquiryDialog';
import { PolishCompare } from '@/components/PolishCompare';
import { fetchCatalogProducts } from './catalog/api';
import { polishedUrlForItem, thumbnailUrlFor } from './catalog/imageUrl';
import { sheetSize } from './catalog/lotName';
import { getSeedVeneer } from './catalog/seed';
import { groupVeneers, relatedVeneers, veneerPrice, veneerSizes, type VeneerPageData } from './catalog/veneerPages';
import { formatSellingPrice } from './Catalogue';
import { CATEGORY_GUIDES } from './content/guides';
import { notFoundSeo } from './content/routeSeo';
import { applyRouteSeo } from './content/seo';
import { NAGPUR_AREAS } from './content/serviceAreas';
import { SITE_SETTINGS } from './content/siteSettings';
import { veneerFaqs, veneerSeo, veneerSummary } from './content/veneerCopy';
import { GuideContent } from './GuideContent';
import { spaClick } from './navigate';

type View = { page: VeneerPageData; related: VeneerPageData[]; soldOut: boolean };

function Gallery({ page }: { page: VeneerPageData }) {
  const [active, setActive] = useState(0);
  const url = page.images[active] ?? page.images[0];
  const polishPreview = page.lots.some((lot) => lot.polishPreview);
  const polishedUrl = polishedUrlForItem({ polishPreview }, url);
  const alt = `${page.heading} sheet in Nagpur${active > 0 ? `, view ${active + 1}` : ''}`;
  const imageClass = 'w-full max-h-[50vh] lg:max-h-[75vh] object-contain bg-black';
  return (
    <div>
      {polishedUrl ? (
        <PolishCompare key={url} rawSrc={url} polishedSrc={polishedUrl} alt={alt} imgClassName={imageClass} />
      ) : (
        <img src={url} alt={alt} className={imageClass} fetchPriority="high" decoding="async" referrerPolicy="no-referrer" />
      )}
      {page.images.length > 1 && (
        <ul className="mt-4 flex flex-wrap gap-3">
          {page.images.map((image, i) => (
            <li key={image}>
              <button type="button" onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === active}
                className={`block h-20 w-20 overflow-hidden border ${i === active ? 'border-gold' : 'border-white/20'}`}>
                <img src={thumbnailUrlFor(image)} alt={`${page.shortName} photo ${i + 1}`} className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <DownloadImageDialog imageUrl={url} productTitle={page.heading}>
        <button type="button" className="mt-4 py-1 text-sm text-gold hover:text-white underline underline-offset-4">Download this photo</button>
      </DownloadImageDialog>
    </div>
  );
}

function NotFound() {
  return (
    <main className="min-h-[70vh] container mx-auto px-6 py-32 text-center">
      <h1 className="text-4xl md:text-6xl font-serif text-white mb-6">This veneer is not in the catalogue</h1>
      <p className="mb-10 text-lg">It may have sold out. Call {SITE_SETTINGS.phoneDisplay} and we will suggest a close match.</p>
      <a href="/catalogue" onClick={spaClick('/catalogue')} className="text-gold underline underline-offset-4">Browse the full catalogue</a>
    </main>
  );
}

/** Page for one veneer design, e.g. /veneer/sanddune-engineered-veneer. */
export default function VeneerPage({ slug }: { slug: string; key?: string }) {
  const [view, setView] = useState<View | null>(() => getSeedVeneer(slug));
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    fetchCatalogProducts()
      .then((products) => {
        if (cancelled || products.length === 0) return;
        const pages = groupVeneers(products);
        const page = pages.find((p) => p.slug === slug);
        setView((current) =>
          page ? { page, related: relatedVeneers(pages, page), soldOut: false } : current && { ...current, soldOut: true }
        );
      })
      .catch(() => { /* Keep the snapshot embedded in the page, if any. */ })
      .finally(() => { if (!cancelled) setSettled(true); });
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    if (view) applyRouteSeo(veneerSeo(view.page, view.soldOut));
    else if (settled) applyRouteSeo(notFoundSeo());
  }, [view, settled]);

  if (!view) {
    return (
      <div className="min-h-screen bg-wood-dark text-wood-cream font-sans">
        {settled ? <NotFound /> : <p role="status" className="container mx-auto px-6 py-32 text-lg">Loading this veneer…</p>}
      </div>
    );
  }

  const { page, related, soldOut } = view;
  const price = veneerPrice(page);
  const sizes = veneerSizes(page);
  const guide = page.categoryId ? CATEGORY_GUIDES[page.categoryId] : undefined;
  const categoryPath = page.categoryId ? `/veneers/${page.categoryId}` : '/catalogue';
  const facts: [string, string][] = [
    ['Type', page.typeAlso ? `${page.typeLabel} (${page.typeAlso})` : page.typeLabel],
    ...(sizes.length ? [['Sheet size', sizes.join(', ')] as [string, string]] : []),
    ['Price', price ? `${price.perSqFt} (${price.perSqM})` : 'On request'],
    ...(price?.sheet ? [['Per sheet', price.sheet] as [string, string]] : []),
    ['Availability', soldOut ? 'Sold out at the moment' : 'In stock at our Nagpur showroom'],
    ...(page.aliases.length ? [['Also written as', page.aliases.join(', ')] as [string, string]] : []),
  ];

  return (
    <div className="min-h-screen bg-wood-dark text-wood-cream font-sans">
      <main className="container mx-auto px-6 py-10 md:py-14">
        <nav aria-label="Breadcrumb" className="mb-10 text-sm text-wood-cream/70">
          <ol className="flex flex-wrap items-center gap-2">
            <li><a href="/" onClick={spaClick('/')} className="hover:text-gold">Home</a></li>
            <li aria-hidden="true">/</li>
            <li><a href="/catalogue" onClick={spaClick('/catalogue')} className="hover:text-gold">Catalogue</a></li>
            {guide && (
              <>
                <li aria-hidden="true">/</li>
                <li><a href={categoryPath} onClick={spaClick(categoryPath)} className="hover:text-gold">{guide.heading}</a></li>
              </>
            )}
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-gold">{page.shortName}</li>
          </ol>
        </nav>

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 mb-20">
          <Gallery page={page} />
          <div>
            <h1 className="text-4xl md:text-6xl font-serif text-white leading-tight mb-6">{page.heading} in Nagpur</h1>
            <p className="text-lg leading-relaxed text-wood-cream/85 mb-8">{veneerSummary(page, soldOut)}</p>
            <dl className="mb-8 border-t border-wood-light/20">
              {facts.map(([term, value]) => (
                <div key={term} className="grid grid-cols-[8rem_1fr] gap-4 py-3 border-b border-wood-light/20">
                  <dt className="text-wood-cream/70">{term}</dt>
                  <dd className="text-white">{value}</dd>
                </div>
              ))}
            </dl>
            {price && <p className="mb-8 text-sm text-wood-cream/70">Prices are before GST and transport. Please confirm the final rate on your quotation.</p>}
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <EnquiryDialog defaultMessage={`Hi, I would like to know more about ${page.heading}${page.lots[0].lotNo ? ` (lot ${page.lots[0].lotNo})` : ''}. `}>
                <Button className="bg-gold text-wood-dark hover:bg-white rounded-none px-10 py-6 font-bold">
                  {soldOut ? 'Ask about the next lot' : 'Ask about this veneer'}
                </Button>
              </EnquiryDialog>
              <a href={`tel:${SITE_SETTINGS.phone}`} className="inline-flex items-center gap-3 hover:text-gold"><Phone size={18} className="text-gold" aria-hidden="true" />{SITE_SETTINGS.phoneDisplay}</a>
              <a href={SITE_SETTINGS.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 hover:text-gold"><MapPin size={18} className="text-gold" aria-hidden="true" />Get directions</a>
            </div>
          </div>
        </div>

        {page.lots.length > 1 && (
          <section aria-labelledby="lots-heading" className="mb-20 max-w-3xl">
            <h2 id="lots-heading" className="text-3xl md:text-4xl font-serif text-white mb-6">{page.shortName} lots</h2>
            <ul className="space-y-3">
              {page.lots.map((lot) => (
                <li key={lot.lotId}>{[lot.lotNo && `Lot ${lot.lotNo}`, sheetSize(lot), formatSellingPrice(lot.sellingPricePerSqM) ?? 'Price on request'].filter(Boolean).join(' · ')}</li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mb-20">
            <h2 id="related-heading" className="text-3xl md:text-4xl font-serif text-white mb-8">Similar veneers in Nagpur</h2>
            <ul className="grid grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((other) => (
                <li key={other.slug}>
                  <a href={other.path} onClick={spaClick(other.path)} className="group block">
                    <img src={other.images[0]} alt={`${other.heading} at M Bros Veneers Nagpur`} className="w-full aspect-[4/3] object-cover mb-3 bg-black" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                    <span className="text-lg font-serif text-white group-hover:text-gold">{other.heading}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <GuideContent
          sections={[
            ...(guide?.sections ?? []),
            {
              heading: `See ${page.shortName} at our Nagpur showroom`,
              paragraphs: [
                `Our showroom is at ${SITE_SETTINGS.address.full}. It is open Monday to Saturday, 10:30 am to 8 pm. We serve homes, offices, architects and carpenters across Nagpur, including ${NAGPUR_AREAS.slice(1).join(', ')}.`,
              ],
            },
          ]}
          faqs={veneerFaqs(page, soldOut)}
          related={[...(guide ? [categoryPath] : []), '/veneer-price-nagpur', '/veneer-polish-guide', '/visit-from-outside-nagpur', '/catalogue']}
        />
      </main>
    </div>
  );
}
