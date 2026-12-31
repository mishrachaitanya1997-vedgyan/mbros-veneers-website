import * as React from 'react';
import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowLeft, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EnquiryDialog } from '@/components/EnquiryDialog';
import { DownloadImageDialog } from '@/components/DownloadImageDialog';
import { PolishCompare, PolishHoverImage, usePolishHover } from '@/components/PolishCompare';
import {
  fetchCatalogCategories,
  fetchCatalogProducts,
  getInitialCatalogCategories,
  type CatalogCategory,
  type CatalogProduct,
} from './catalog/api';
import { lotName } from './catalog/lotName';
import { getSeedProducts } from './catalog/seed';
import { veneerPath } from './catalog/veneerPages';
import { spaClick } from './navigate';
import { SQ_FT_PER_SQ_M } from './catalog/pricing';
import { isPolishedRender, polishedUrlForItem, thumbnailUrlFor } from './catalog/imageUrl';

// Shared SPA navigate helper (mirrors App.tsx)
const navigate = (path: string) => {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

type CatalogueItem = {
  id: string;
  /** The veneer's own page. */
  path: string;
  title: string;
  tag: string;
  image: string;
  imageUrls: string[];
  description: string;
  lotNo?: string;
  catalogueCategoryId?: string | null;
  priceLabel?: string;
  stockLabel?: string;
  polishPreview?: boolean;
};

const FALLBACK_DESCRIPTION =
  'Part of our exclusive showroom collection, renowned for depth of texture and presence in luxury architectural spaces. Hand-selected for grain quality and aesthetic clarity.';

/** Selling price per sq ft (how buyers compare) with the sq m rate, or undefined when absent or 0. */
export function formatSellingPrice(value?: number | null): string | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined;
  const formatted = value.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const perSqFt = Math.round(value / SQ_FT_PER_SQ_M).toLocaleString('en-IN');
  return `₹${perSqFt} / sq ft (₹${formatted} / sq m)`;
}

/** Map an API product to the card shape this page renders. */
export function toCatalogueItem(product: CatalogProduct, index: number): CatalogueItem | null {
  const images = [
    product.primaryImageUrl ?? '',
    ...(Array.isArray(product.imageUrls) ? product.imageUrls : []),
  ].filter((url, imageIndex, list) => url && list.indexOf(url) === imageIndex);
  if (images.length === 0) return null;
  return {
    id: product.lotId,
    path: veneerPath(product),
    title: lotName(product) || `Veneer Lot ${index + 1}`,
    tag: product.tag || 'In Stock',
    image: images[0],
    imageUrls: images,
    description: product.description || FALLBACK_DESCRIPTION,
    lotNo: product.lotNo,
    catalogueCategoryId: product.catalogueCategoryId ?? null,
    priceLabel: formatSellingPrice(product.sellingPricePerSqM),
    stockLabel: typeof product.availableQuantity === 'number'
      ? `${Math.round(product.availableQuantity)} sheets available`
      : undefined,
    polishPreview: product.polishPreview === true,
  };
}

/** Name plus lot number, so staff can find the exact lot from an enquiry. */
const withLot = (item: CatalogueItem) => (item.lotNo ? `${item.title} (lot ${item.lotNo})` : item.title);

const SPLIT_THUMB_HAIRLINE = 'absolute inset-y-0 left-1/2 w-px bg-white/80';

/** Thumbnail for a compare photo: left half raw, right half polished. */
function SplitThumb({ url, polishedUrl }: { url: string; polishedUrl: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <img src={thumbnailUrlFor(url)} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
      {!failed && (
        <>
          <img
            src={thumbnailUrlFor(polishedUrl)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover [clip-path:inset(0_0_0_50%)]"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
          />
          <span className={SPLIT_THUMB_HAIRLINE} aria-hidden="true" />
        </>
      )}
    </>
  );
}

/** Category title for an item's `catalogueCategoryId`, e.g. "Recon Veneer". */
function categoryTitleFor(categories: CatalogCategory[], id?: string | null): string | undefined {
  if (!id) return undefined;
  return categories.find((c) => c.id === id)?.title;
}

function CatalogueCard({
  item,
  index,
  categoryLabel,
  onSelect,
}: {
  key?: React.Key;
  item: CatalogueItem;
  index: number;
  categoryLabel?: string;
  onSelect: () => void;
}) {
  const polishedUrl = polishedUrlForItem(item, item.image);
  const hover = usePolishHover(polishedUrl);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.06, 0.3), ease: 'easeOut' }}
      viewport={{ once: true, margin: '-30px' }}
      className="group cursor-pointer flex flex-col"
      onClick={onSelect}
      onPointerEnter={hover.onPointerEnter}
    >
      <div className="relative w-full aspect-[4/3] md:aspect-square overflow-hidden mb-6 bg-black">
        <motion.img
          layoutId={`catalogue-img-${item.id}`}
          src={item.image}
          alt={`${item.title} — ${item.tag} wood veneer from M Bros Veneers Nagpur`}
          className="w-full h-full object-cover transition-transform duration-[1.5s] ease-out group-hover:scale-110 opacity-90 group-hover:opacity-100"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
        {polishedUrl && hover.armed && (
          <PolishHoverImage
            src={polishedUrl}
            className="absolute inset-0 w-full h-full object-cover transition-[transform,opacity] duration-[1.5s,900ms] ease-out delay-[0ms,250ms]"
            hoverClassName="group-hover:scale-110 group-hover:opacity-100"
          />
        )}

        {/* Overlay grading */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Maximize icon */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 scale-90 group-hover:scale-100">
          <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/10 text-white">
            <Maximize2 className="w-6 h-6" aria-hidden="true" />
          </div>
        </div>

        {/* Subtle category label overlaid on the image (falls back to the tag). */}
        <div className="absolute bottom-4 left-4 text-white/70 text-[9px] uppercase tracking-[0.3em] font-light drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
          <span className={polishedUrl ? 'transition-opacity duration-500 group-hover:opacity-0' : undefined}>
            {categoryLabel ?? item.tag}
          </span>
          {polishedUrl && (
            <span className="absolute left-0 top-0 whitespace-nowrap text-gold opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-200">
              After polish
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col">
        <span className="text-wood-light text-xs font-serif italic mb-2">No. {String(index + 1).padStart(2, '0')}</span>
        <h3 className="text-2xl font-serif text-white tracking-wide group-hover:text-gold transition-colors duration-300">
          <a href={item.path} onClick={(e) => { e.stopPropagation(); spaClick(item.path)(e); }}>{item.title}</a>
        </h3>
        {(item.priceLabel || item.stockLabel) && (
          <p className="mt-2 text-xs uppercase tracking-[0.18em] text-wood-medium">
            {[item.priceLabel, item.stockLabel].filter(Boolean).join(' | ')}
          </p>
        )}
      </div>
    </motion.div>
  );
}

export default function Catalogue() {
  const [inventoryItems, setInventoryItems] = useState<CatalogueItem[]>(() =>
    (getSeedProducts() ?? []).map(toCatalogueItem).filter((item): item is CatalogueItem => item !== null)
  );
  const [isLoading, setIsLoading] = useState(() => getSeedProducts() === null);
  const [categories, setCategories] = useState<CatalogCategory[]>(() => getInitialCatalogCategories());
  const [selectedItem, setSelectedItem] = useState<CatalogueItem | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  // Veneer-type filter, shareable via /catalogue?type=teak
  const [activeType, setActiveType] = useState<string | null>(
    () => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('type'))
  );

  const filteredInventory = activeType
    ? inventoryItems.filter((item) => item.catalogueCategoryId === activeType)
    : inventoryItems;

  // "All" view: group live inventory into its catalogue categories (Fluted
  // Veneer, Recon Veneer, ...) instead of one mixed grid. A specific filter
  // still renders as a single flat grid.
  const groupedByCategory = useMemo(() => {
    if (activeType !== null || inventoryItems.length === 0) return null;
    const byCategory = new Map<string, CatalogueItem[]>();
    const uncategorised: CatalogueItem[] = [];
    for (const item of inventoryItems) {
      if (!item.catalogueCategoryId) {
        uncategorised.push(item);
        continue;
      }
      const bucket = byCategory.get(item.catalogueCategoryId) ?? [];
      bucket.push(item);
      byCategory.set(item.catalogueCategoryId, bucket);
    }
    const groups = categories
      .map((category) => ({ id: category.id, title: category.title, items: byCategory.get(category.id) ?? [] }))
      .filter((group) => group.items.length > 0);
    if (uncategorised.length > 0) {
      groups.push({ id: '__other__', title: 'More from the Showroom', items: uncategorised });
    }
    return groups;
  }, [activeType, inventoryItems, categories]);

  const selectType = (type: string | null) => {
    setActiveType(type);
    const url = type ? `/catalogue?type=${encodeURIComponent(type)}` : '/catalogue';
    window.history.replaceState({}, '', url);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Fetch everything once and filter client-side — the list is capped at 100.
    fetchCatalogProducts()
      .then((products) => {
        if (cancelled) return;
        setInventoryItems(
          products
            .map(toCatalogueItem)
            .filter((item): item is CatalogueItem => item !== null)
        );
      })
      .catch(() => {
        // Keep the build-time snapshot, if this page has one.
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    fetchCatalogCategories()
      .then((list) => {
        if (!cancelled && list.length > 0) setCategories(list);
      })
      .catch(() => {
        // Keep seeded/cached categories if the API fails.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedItem) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [selectedItem]);

  // Lightbox stage: the compare slider for a polishable sheet photo; otherwise
  // the plain image (with a note on already-polished room renders). The
  // layoutId sits on a wrapper so the card-to-lightbox transition still works.
  let stage: React.ReactNode = null;
  let showPolishNote = false;
  if (selectedItem) {
    const currentImage = activeImage ?? selectedItem.image;
    const polishedCurrent = polishedUrlForItem(selectedItem, currentImage);
    const layoutId = `catalogue-img-${selectedItem.id}`;
    showPolishNote =
      selectedItem.imageUrls.some((url) => polishedUrlForItem(selectedItem, url) !== null) ||
      (selectedItem.polishPreview === true && selectedItem.imageUrls.some(isPolishedRender));
    if (polishedCurrent) {
      stage = (
        <motion.div layoutId={layoutId} className="max-w-full max-h-full flex items-center justify-center">
          <PolishCompare
            key={polishedCurrent}
            rawSrc={currentImage}
            polishedSrc={polishedCurrent}
            alt={selectedItem.title}
            imgClassName="max-h-[calc(64vh-11rem)] md:max-h-[calc(85vh-10rem)] w-auto max-w-full shadow-2xl"
          />
        </motion.div>
      );
    } else if (isPolishedRender(currentImage)) {
      stage = (
        <motion.div layoutId={layoutId} className="relative max-w-full max-h-full flex items-center justify-center">
          <img
            src={currentImage}
            alt={selectedItem.title}
            className="max-w-full max-h-full object-contain shadow-2xl"
            referrerPolicy="no-referrer"
          />
          <span className="absolute bottom-3 left-3 text-[9px] uppercase tracking-[0.3em] text-white/80 bg-black/40 backdrop-blur-md border border-white/10 px-2.5 py-1.5">
            Room view · shown after polish
          </span>
        </motion.div>
      );
    } else {
      stage = (
        <motion.img
          layoutId={layoutId}
          src={currentImage}
          alt={selectedItem.title}
          className="max-w-full max-h-full object-contain shadow-2xl"
          referrerPolicy="no-referrer"
        />
      );
    }
  }

  return (
    <div className="min-h-screen bg-wood-dark text-wood-cream selection:bg-gold selection:text-wood-dark font-sans relative overflow-hidden pt-24 pb-32">
      {/* Subtle Background Texture */}
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-[url('https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/fluted%20dark%20colored%20veneer%20in%20the%20background%20with%20light%20colored%20veneer%20in%20the%20rest%20of%20the%20area.jpeg')] bg-cover mix-blend-overlay" />
      
      <div className="container mx-auto px-6 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8">
          <div className="max-w-3xl">
            <div className="mb-10">
              <a href="/" aria-label="M Bros Veneers — Back to Homepage" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
                <img 
                  src="https://pub-7357fd3d80834c06ae56c110336d6783.r2.dev/logo/M%20BROS%20VENEERS%20%26%20PLY%20LOGO.PNG" 
                  alt="M Bros Veneers Logo" 
                  width="160"
                  height="64"
                  className="h-16 object-contain"
                  loading="eager"
                  decoding="async"
                />
              </a>
            </div>
            <a href="/" className="inline-flex items-center gap-2 text-wood-medium hover:text-gold transition-colors text-sm uppercase tracking-widest font-medium mb-8 group" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Home
            </a>
            <span className="text-gold uppercase tracking-[0.4em] text-xs font-bold mb-4 block">Natural Veneer Sheets — 200+ Varieties</span>
            <h1 className="text-5xl md:text-7xl font-serif text-white mb-6 leading-tight">
              Premium <span className="italic text-wood-light">Veneer Sheets</span> in Nagpur
            </h1>
            <p className="text-wood-light text-lg md:text-xl font-light leading-relaxed max-w-2xl">
              India's most comprehensive decorative veneer catalogue — teak veneer sheets, oak veneer sheets, walnut veneer sheets, burl veneers, and exotic fluted panels. Available for furniture makers, interior designers, architects, and commercial bulk orders from our Nagpur showroom.
            </p>
          </div>
        </div>

        {/* Veneer-type filter — live categories managed from the showroom app */}
        {inventoryItems.length > 0 && categories.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-16" role="group" aria-label="Filter by veneer type">
            <button
              type="button"
              onClick={() => selectType(null)}
              className={`px-5 py-2.5 text-[11px] uppercase tracking-[0.25em] font-bold border transition-all duration-300 ${
                activeType === null
                  ? 'bg-gold text-wood-dark border-gold'
                  : 'bg-transparent text-wood-light border-white/20 hover:border-gold hover:text-gold'
              }`}
            >
              All ({inventoryItems.length})
            </button>
            {categories.map((category) => {
              const count = inventoryItems.filter((item) => item.catalogueCategoryId === category.id).length;
              if (count === 0) return null;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => selectType(category.id)}
                  className={`px-5 py-2.5 text-[11px] uppercase tracking-[0.25em] font-bold border transition-all duration-300 ${
                    activeType === category.id
                      ? 'bg-gold text-wood-dark border-gold'
                      : 'bg-transparent text-wood-light border-white/20 hover:border-gold hover:text-gold'
                  }`}
                >
                  {category.title} ({count})
                </button>
              );
            })}
          </div>
        )}

        {!isLoading && filteredInventory.length === 0 && (
          <p className="text-wood-light text-lg font-light py-16">
            {inventoryItems.length === 0 ? (
              'Our online catalogue is being updated. Visit our Nagpur showroom to see the current collection.'
            ) : (
              <>
                Nothing is published in this collection right now — new lots arrive weekly.{' '}
                <button type="button" onClick={() => selectType(null)} className="text-gold hover:underline">
                  View everything in stock →
                </button>
              </>
            )}
          </p>
        )}

        {/* Masonry/Grid Layout — grouped by category in the "All" view, flat otherwise */}
        {groupedByCategory ? (
          <div className="space-y-20">
            {groupedByCategory.map((group) => (
              <section key={group.id} aria-labelledby={`cat-heading-${group.id}`}>
                <div className="flex items-baseline justify-between mb-8 gap-4">
                  <h2 id={`cat-heading-${group.id}`} className="text-2xl md:text-3xl font-serif text-white">
                    {group.title} <span className="text-wood-medium text-sm font-sans">({group.items.length})</span>
                  </h2>
                  {group.id !== '__other__' && (
                    <button
                      type="button"
                      onClick={() => selectType(group.id)}
                      className="text-gold text-[11px] uppercase tracking-[0.2em] font-bold hover:underline shrink-0"
                    >
                      View all →
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 gap-y-16">
                  {group.items.map((item, index) => (
                    <CatalogueCard
                      key={item.id}
                      item={item}
                      index={index}
                      categoryLabel={group.id !== '__other__' ? group.title : undefined}
                      onSelect={() => {
                        setSelectedItem(item);
                        setActiveImage(item.image);
                      }}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 gap-y-16">
            {filteredInventory.map((item, index) => (
              <CatalogueCard
                key={item.id}
                item={item}
                index={index}
                categoryLabel={categoryTitleFor(categories, item.catalogueCategoryId)}
                onSelect={() => {
                  setSelectedItem(item);
                  setActiveImage(item.image);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Lightbox / Expanded View */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8"
          >
            <div 
              className="absolute inset-0 bg-black/95 backdrop-blur-3xl cursor-zoom-out" 
              onClick={() => setSelectedItem(null)} 
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-6xl flex flex-col md:flex-row bg-[#0A0A0A] border border-white/10 shadow-2xl overflow-y-auto md:overflow-hidden z-10 max-h-[92vh] [scrollbar-width:thin] [scrollbar-color:#5d4037_transparent]"
            >
              <button 
                onClick={() => setSelectedItem(null)}
                className="absolute top-4 right-4 z-20 w-12 h-12 bg-black/40 hover:bg-black/60 backdrop-blur-md flex items-center justify-center text-white transition-all rounded-full group outline-none border border-white/10"
              >
                <X className="w-6 h-6 group-hover:rotate-90 transition-transform duration-500" />
              </button>

              <div className="w-full md:w-[65%] h-[64vh] md:h-[85vh] relative flex items-center justify-center px-4 pt-20 pb-24 md:p-8 md:pb-28 bg-black">
                {stage}
                {selectedItem.imageUrls.length > 1 && (
                  <div className="absolute left-4 right-4 bottom-4 flex gap-3 overflow-x-auto py-2">
                    {selectedItem.imageUrls.map((url) => {
                      const polishedThumb = polishedUrlForItem(selectedItem, url);
                      return (
                        <button
                          key={url}
                          type="button"
                          onClick={() => setActiveImage(url)}
                          className={`relative h-16 w-16 shrink-0 overflow-hidden border ${url === (activeImage ?? selectedItem.image) ? 'border-gold' : 'border-white/20'} bg-black`}
                        >
                          {polishedThumb ? (
                            <SplitThumb url={url} polishedUrl={polishedThumb} />
                          ) : (
                            <img src={thumbnailUrlFor(url)} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              
              <div className="w-full md:w-[35%] p-8 md:p-12 flex flex-col justify-center bg-[#0A0A0A] relative h-full shrink-0">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-gold/40 to-transparent" />
                
                <span className="text-gold uppercase tracking-[0.4em] text-[10px] font-bold mb-4 block">
                  {selectedItem.tag}
                </span>
                
                <h3 className="text-3xl md:text-5xl font-serif text-white mb-6 tracking-tight leading-tight">
                  {selectedItem.title}
                </h3>
                
                <div className="w-12 h-[1px] bg-white/20 mb-8" />
                
                <p className="text-wood-light text-sm md:text-base font-light leading-relaxed mb-10">
                  {selectedItem.description}
                </p>
                <a href={selectedItem.path} onClick={spaClick(selectedItem.path)} className="inline-block mb-8 text-gold hover:text-white underline underline-offset-4">
                  See full details
                </a>
                {(selectedItem.priceLabel || selectedItem.stockLabel || selectedItem.lotNo) && (
                  <div className="space-y-2 text-sm text-wood-medium mb-8">
                    {selectedItem.lotNo && <div>Lot {selectedItem.lotNo}</div>}
                    {selectedItem.priceLabel && <div>{selectedItem.priceLabel}</div>}
                    {selectedItem.stockLabel && <div>{selectedItem.stockLabel}</div>}
                  </div>
                )}

                <EnquiryDialog defaultMessage={`Hi, I would like to request pricing for the ${withLot(selectedItem)} veneer. Please let me know the details.`}>
                  <Button
                      className="w-full bg-gold text-wood-dark hover:bg-white transition-all duration-300 rounded-none py-6 uppercase tracking-[0.2em] font-bold"
                    >
                      Request Pricing
                  </Button>
                </EnquiryDialog>
                <DownloadImageDialog imageUrl={activeImage ?? selectedItem.image} productTitle={withLot(selectedItem)}>
                  <Button
                    variant="outline"
                    className="w-full mt-3 bg-transparent border-white/30 text-white hover:bg-white/10 hover:text-white rounded-none py-6 uppercase tracking-[0.2em] font-bold"
                  >
                    Download Image
                  </Button>
                </DownloadImageDialog>
                {showPolishNote && (
                  <p className="mt-5 text-[11px] leading-relaxed text-wood-light/60">
                    After-polish view is a guide. The final shade depends on the polish and finish used.
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
