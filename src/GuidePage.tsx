import { Fragment, useEffect, useState } from 'react';
import { MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EnquiryDialog } from '@/components/EnquiryDialog';
import { fetchCatalogProducts, type CatalogProduct } from './catalog/api';
import { overallPriceRange, priceRows, STOCK_FILTERS } from './catalog/pricing';
import { getSeedProducts } from './catalog/seed';
import { formatSellingPrice } from './Catalogue';
import { GUIDES, guideTrail, type Guide } from './content/guides';
import { SITE_SETTINGS } from './content/siteSettings';
import { DataTable, GuideContent } from './GuideContent';
import { spaClick } from './navigate';

function PriceTable({ products }: { products: CatalogProduct[] }) {
  const overall = overallPriceRange(products);
  if (!overall) {
    return (
      <p className="mb-16 max-w-3xl text-lg text-wood-cream/85">
        Call {SITE_SETTINGS.phoneDisplay} for today's rates on the lots you like.
      </p>
    );
  }
  return (
    <section aria-labelledby="price-heading" className="mb-20 max-w-4xl">
      <h2 id="price-heading" className="text-3xl md:text-4xl font-serif text-white mb-5">Veneer sheet price list</h2>
      <p className="mb-6 max-w-3xl text-lg leading-relaxed text-wood-cream/85">
        Veneer sheets with a published price in our catalogue cost <strong className="text-white">{overall} per sq ft</strong>.
        Lots without a published price can be higher or lower.
      </p>
      <DataTable
        head={['Veneer', 'Per sq ft', '8x4 sheet (32 sq ft)', '10x4 sheet (40 sq ft)']}
        rows={priceRows(products).map((row) => [
          <a key="link" href={row.href} onClick={spaClick(row.href)} className="hover:text-gold underline underline-offset-4 decoration-gold/50">{row.label}</a>,
          row.perSqFt ?? 'Ask for price',
          row.sheet8x4 ?? '-',
          row.sheet10x4 ?? '-',
        ])}
      />
      <p className="mt-4 text-sm text-wood-cream/70">
        Sheet prices are worked out from the rate per sq ft, and not every lot comes in both sizes. Stock and rates change, so
        please confirm the final price on your quotation. GST and transport are extra.
      </p>
    </section>
  );
}

/** Natural lots carry their species in the tag; other collections carry a design name after the dash. */
function lotLabel(p: CatalogProduct): string {
  const hasTag = p.tag && p.tag.toLowerCase() !== 'veneer';
  if (p.catalogueCategoryId === 'natural-veneer' && hasTag) return p.tag!;
  return p.title?.split(' - ').slice(1).join(' - ') || p.title || 'Veneer';
}

function StockGrid({ name, products }: { name: string; products: CatalogProduct[] }) {
  return (
    <section aria-labelledby="stock-heading" className="mb-20">
      <h2 id="stock-heading" className="text-3xl md:text-4xl font-serif text-white mb-8">{name} in our catalogue</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {products.map((p) => {
          const label = lotLabel(p);
          return (
            <li key={p.lotId}>
              {p.primaryImageUrl && (
                <img src={p.primaryImageUrl} alt={`${label} veneer sheet, lot ${p.lotNo ?? ''}, at M Bros Veneers Nagpur`}
                  className="w-full aspect-[4/3] object-cover mb-4 bg-black" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              )}
              <h3 className="text-xl font-serif text-white capitalize">{label?.toLowerCase()}</h3>
              <p className="text-wood-cream/75">{formatSellingPrice(p.sellingPricePerSqM) ?? 'Ask for price'}</p>
              {p.lotNo && <p className="text-sm text-wood-cream/60">Lot {p.lotNo}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function GuidePage({ path }: { path: string; key?: string }) {
  const guide: Guide = GUIDES[path];
  const needsProducts = Boolean(guide.stock || guide.priceTable);
  const [products, setProducts] = useState<CatalogProduct[]>(() => getSeedProducts() ?? []);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!needsProducts) return;
    let cancelled = false;
    fetchCatalogProducts()
      .then((list) => { if (!cancelled) setProducts(list); })
      .catch(() => { /* Keep the build-time snapshot, if this page has one. */ });
    return () => { cancelled = true; };
  }, [needsProducts]);

  const stock = guide.stock ? products.filter(STOCK_FILTERS[guide.stock]) : [];

  return (
    <div className="min-h-screen bg-wood-dark text-wood-cream font-sans">
      <main className="container mx-auto px-6 py-10 md:py-14">
        <nav aria-label="Breadcrumb" className="mb-14 text-sm text-wood-cream/70">
          <ol className="flex flex-wrap items-center gap-2">
            {guideTrail(path).slice(0, -1).map((step) => (
              <Fragment key={step.path}>
                <li><a href={step.path} onClick={spaClick(step.path)} className="hover:text-gold">{step.name}</a></li>
                <li aria-hidden="true">/</li>
              </Fragment>
            ))}
            <li aria-current="page" className="text-gold">{guide.name}</li>
          </ol>
        </nav>
        <header className="max-w-3xl mb-16">
          <h1 className="text-5xl md:text-7xl font-serif text-white leading-tight mb-6">{guide.h1}</h1>
          <p className="text-xl leading-relaxed text-wood-cream/85">{guide.intro}</p>
        </header>

        {guide.priceTable && <PriceTable products={products} />}
        {stock.length > 0 && <StockGrid name={guide.name} products={stock} />}
        <GuideContent sections={guide.sections} faqs={guide.faqs} related={guide.related} />

        <section aria-labelledby="visit-heading" className="bg-wood-medium/20 border border-wood-light/10 p-8 md:p-14">
          <h2 id="visit-heading" className="text-3xl font-serif text-white mb-4">See the sheets in person</h2>
          <p className="max-w-xl mb-8 text-wood-cream/85">Tell us what you are making and we will keep suitable sheets ready at the Lakadganj showroom.</p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-8">
            <a href={`tel:${SITE_SETTINGS.phone}`} className="inline-flex items-center gap-3 hover:text-gold"><Phone size={18} className="text-gold" aria-hidden="true" />{SITE_SETTINGS.phoneDisplay}</a>
            <a href={SITE_SETTINGS.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 hover:text-gold"><MapPin size={18} className="text-gold" aria-hidden="true" />Get directions</a>
          </div>
          <EnquiryDialog defaultMessage={`I would like to know more about: ${guide.name}. `}>
            <Button className="bg-gold text-wood-dark hover:bg-white rounded-none px-10 py-6 font-bold">Send an enquiry</Button>
          </EnquiryDialog>
        </section>
      </main>
    </div>
  );
}
