import { Container } from "@/components/layout/container";
import { OnThisPage } from "@/components/layout/on-this-page";
import { CHIP, SERIAL } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { HomeIcon } from "@/components/home/home-icons";
import { JsonLd } from "@/components/seo/json-ld";
import { fillTemplate } from "@/lib/forms/helpers";
import { formatIsoDate } from "@/lib/i18n/format-date";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { LegalDocument, LegalSection, NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of every /legal/* page (docs/05, docs/06 §1, PAGE_PLAN-10 §3). Calm by design: a quiet hero
// with the version line, then a 3/9 split from lg. Left: the sticky "On this page" rail with every
// section, numbered (below lg, a disclosure under the hero). Right: the document in a reading column
// (at most 46 rem), each section with its SD-8 serial and a hairline between sections. A reading
// progress bar follows the scroll where supported. No scroll reveals: legal text is never faded in.

function SectionTable({ table }: { table: NonNullable<LegalSection["table"]> }) {
  return (
    // A scrollable region must be keyboard-reachable (WCAG 2.1.1) and named.
    <div role="region" aria-label={table.caption} tabIndex={0} className="mt-2 overflow-x-auto glass-card-light rounded-2xl">
      <table className="w-full min-w-[40rem] border-collapse text-left text-small">
        <caption className="sr-only">{table.caption}</caption>
        <thead className="bg-surface-alt">
          <tr>
            {table.head.map((cell) => (
              <th key={cell} scope="col" className="border-b border-border-subtle px-4 py-3 font-semibold text-navy-900">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={`${rowIndex}-${row[0] ?? ""}`} className="align-top">
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th key={cellIndex} scope="row" className="border-b border-border-subtle px-4 py-3 font-semibold text-navy-900">
                    {cell}
                  </th>
                ) : (
                  <td key={cellIndex} className="border-b border-border-subtle px-4 py-3 text-text-secondary">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ section, index }: { section: LegalSection; index: number }) {
  return (
    <section aria-labelledby={`${section.id}-heading`} className="flex flex-col gap-4 border-b border-border-subtle py-10 first:pt-0 last:border-b-0">
      <div className="flex items-baseline gap-4">
        <span aria-hidden="true" className={`${SERIAL} w-7 shrink-0 text-base`}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <h2 id={`${section.id}-heading`} className="scroll-mt-24 font-display text-[clamp(1.375rem,1.15rem+0.8vw,1.75rem)] leading-tight font-semibold text-navy-900">
          {section.heading}
        </h2>
      </div>
      <div className="flex flex-col gap-4 sm:pl-11">
        {section.paragraphs.map((paragraph, i) => (
          <p key={`${section.id}-p${i}`} className="text-text-secondary">
            {paragraph}
          </p>
        ))}
        {section.bullets ? (
          <ul className="flex flex-col gap-2 text-text-secondary">
            {section.bullets.map((bullet, i) => (
              <li key={`${section.id}-b${i}`} className="flex gap-3">
                <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-teal-700" />
                <span className="min-w-0">{bullet}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {section.table ? <SectionTable table={section.table} /> : null}
      </div>
    </section>
  );
}

export function renderLegalPage({ lang, doc, path }: { lang: Locale; doc: LegalDocument; path: string }) {
  const { common } = getDictionary(lang);
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: doc.title, href: path },
  ];
  const toc: NavLink[] = doc.sections.map((section) => ({ label: section.heading, href: `#${section.id}-heading` }));

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <ScrollProgress />
      <PageHero breadcrumbLabel={common.breadcrumbs.label} crumbs={crumbs} title={doc.title}>
        <p data-surface="dark" className={`${CHIP} glass-card-dark duo-on-dark py-1 text-ink-on-dark`}>
          <HomeIcon name="clock" className="-ml-1 size-6" />
          {fillTemplate(common.legalVersionTemplate, { version: doc.version, date: formatIsoDate(doc.updatedOn, lang) })}
        </p>
      </PageHero>

      <Container className="py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-3">
            <OnThisPage label={common.onThisPage} items={toc} idBase="legal" railClassName="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto overscroll-contain pr-2" />
          </div>
          <article aria-label={doc.title} className="min-w-0 max-w-[46rem] lg:col-span-9">
            {doc.sections.map((section, index) => (
              <Section key={section.id} section={section} index={index} />
            ))}
          </article>
        </div>
      </Container>
    </>
  );
}
