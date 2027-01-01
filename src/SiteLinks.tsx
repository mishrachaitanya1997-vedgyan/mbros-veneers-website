import { useEffect, useRef, useState } from 'react';
import { fetchCatalogProducts } from './catalog/api';
import { getVeneerLinks } from './catalog/seed';
import { groupVeneers } from './catalog/veneerPages';
import { GUIDES } from './content/guides';
import { SITE_SETTINGS } from './content/siteSettings';
import { spaClick } from './navigate';

const guideLinks = (boards: boolean) =>
  Object.entries(GUIDES)
    .filter(([, guide]) => (guide.topic === 'boards') === boards)
    .map(([path, guide]) => ({ path, name: guide.name }));

/** Guide links by topic, used on the homepage and in the footer below. */
export const GUIDE_GROUPS = [
  { heading: 'Wood veneer', links: guideLinks(false) },
  { heading: 'Plywood, laminates and panels', links: guideLinks(true) },
];

/**
 * Veneers in stock. The list inside a static page dates from the last deploy, so
 * it is refreshed once the element given `ref` is close to being seen.
 */
export function useVeneerLinks<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [links, setLinks] = useState(getVeneerLinks);
  useEffect(() => {
    if (!ref.current) return;
    let cancelled = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      fetchCatalogProducts()
        .then((products) => {
          if (cancelled || products.length === 0) return;
          setLinks(groupVeneers(products).map(({ path, heading }) => ({ path, name: heading })));
        })
        .catch(() => { /* Keep the list embedded in the page. */ });
    }, { rootMargin: '600px' });
    observer.observe(ref.current);
    return () => { cancelled = true; observer.disconnect(); };
  }, []);
  return { ref, links };
}

/** Footer for the catalogue, collection and guide pages, which have no main menu. */
export function SiteLinks({ currentPath }: { currentPath: string }) {
  const { ref, links: veneers } = useVeneerLinks<HTMLElement>();
  return (
    <footer ref={ref} className="bg-wood-dark text-wood-cream border-t border-wood-light/20 py-16">
      <div className="container mx-auto px-6 grid md:grid-cols-4 gap-12">
        <div>
          <p className="font-serif text-xl text-white mb-4">{SITE_SETTINGS.legalName}</p>
          <address className="not-italic text-sm leading-relaxed text-wood-cream/80">
            {SITE_SETTINGS.address.full}<br />
            <a href={`tel:${SITE_SETTINGS.phone}`} className="inline-block py-1 hover:text-gold">{SITE_SETTINGS.phoneDisplay}</a><br />
            Mon to Sat, 10:30 am to 8 pm. Closed on Sunday.
          </address>
          <ul className="mt-4 text-sm text-wood-cream/80">
            <li><a href="/" onClick={spaClick('/')} className="inline-block py-1 hover:text-gold">Home</a></li>
            <li><a href="/catalogue" onClick={spaClick('/catalogue')} className="inline-block py-1 hover:text-gold">Veneer catalogue</a></li>
          </ul>
        </div>
        {GUIDE_GROUPS.map((group, index) => (
          <nav key={group.heading} aria-label={group.heading} className={index === 0 ? 'md:col-span-2' : undefined}>
            <h2 className="font-serif text-xl text-white mb-4">{group.heading}</h2>
            <ul className={`text-sm text-wood-cream/80 ${index === 0 ? 'sm:columns-2 gap-8' : ''}`}>
              {group.links.map(({ path, name }) => (
                <li key={path} className="break-inside-avoid">
                  <a href={path} onClick={spaClick(path)} aria-current={path === currentPath ? 'page' : undefined}
                    className="inline-block py-1 hover:text-gold aria-[current=page]:text-gold">{name}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        {veneers.length > 0 && (
          <nav aria-label="Veneers in stock" className="md:col-span-4">
            <h2 className="font-serif text-xl text-white mb-4">Veneers in stock in Nagpur</h2>
            <ul className="text-sm text-wood-cream/80 sm:columns-2 lg:columns-4 gap-8">
              {veneers.map(({ path, name }) => (
                <li key={path} className="break-inside-avoid">
                  <a href={path} onClick={spaClick(path)} aria-current={path === currentPath ? 'page' : undefined}
                    className="inline-block py-1 hover:text-gold aria-[current=page]:text-gold">{name}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </footer>
  );
}
