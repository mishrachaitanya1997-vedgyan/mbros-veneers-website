import type * as React from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_GUIDES, GUIDES, type Faq, type GuideSection } from './content/guides';
import { spaClick } from './navigate';

export function linkName(path: string): string {
  if (path === '/catalogue') return 'Full catalogue';
  return GUIDES[path]?.name ?? CATEGORY_GUIDES[path.replace('/veneers/', '')]?.heading ?? path;
}

export function DataTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
      <table className="w-full min-w-[34rem] text-left text-wood-cream/85">
        <thead>
          <tr className="border-b border-gold/40">
            {head.map((cell, i) => <th key={i} scope="col" className="py-3 pr-6 text-sm font-semibold text-gold">{cell}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-wood-light/20 align-top">
              {row.map((cell, j) => j === 0
                ? <th key={j} scope="row" className="py-4 pr-6 font-medium text-white">{cell}</th>
                : <td key={j} className="py-4 pr-6">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GuideContent({ sections, faqs, related }: { sections: GuideSection[]; faqs: Faq[]; related: string[] }) {
  return (
    <>
      <div className="max-w-3xl space-y-14 text-lg leading-relaxed text-wood-cream/85">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-3xl md:text-4xl font-serif text-white mb-5">{section.heading}</h2>
            {section.paragraphs?.map((text) => <p key={text} className="mb-4">{text}</p>)}
            {section.bullets && (
              <ul className="list-disc pl-6 space-y-2 marker:text-gold">
                {section.bullets.map((text) => <li key={text}>{text}</li>)}
              </ul>
            )}
            {section.table && <DataTable {...section.table} />}
          </section>
        ))}
        {faqs.length > 0 && (
          <section>
            <h2 className="text-3xl md:text-4xl font-serif text-white mb-6">Common questions</h2>
            <dl className="space-y-7">
              {faqs.map((faq) => (
                <div key={faq.question}>
                  <dt className="text-xl font-serif text-white mb-2">{faq.question}</dt>
                  <dd>{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
      <nav aria-label="Related pages" className="my-20 border-t border-wood-light/20 pt-10">
        <h2 className="text-2xl font-serif text-white mb-6">Keep exploring</h2>
        <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-4 max-w-3xl">
          {related.map((path) => (
            <li key={path}>
              <a href={path} onClick={spaClick(path)} className="inline-flex items-center gap-2 text-gold hover:text-white transition-colors">
                {linkName(path)} <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
