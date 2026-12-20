import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { fillTemplate } from "@/lib/forms/helpers";
import { formatIsoDate } from "@/lib/i18n/format-date";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { LegalDocument, LegalSection, NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of every /legal/* page (docs/05, docs/06 1): breadcrumbs, H1, version line and every
// section of the document. The page file passes the dictionary document and its own path.

function SectionTable({ table }: { table: NonNullable<LegalSection["table"]> }) {
  return (
    // A scrollable region must be keyboard-reachable (WCAG 2.1.1) and named.
    <div role="region" aria-label={table.caption} tabIndex={0} className="mt-4 overflow-x-auto rounded-control border border-border-subtle">
      <table className="w-full min-w-[40rem] border-collapse text-left text-small">
        <caption className="sr-only">{table.caption}</caption>
        <thead className="bg-surface-alt">
          <tr>
            {table.head.map((cell) => (
              <th key={cell} scope="col" className="border-b border-border-subtle px-3 py-2 font-semibold text-text">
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
                  <th key={cellIndex} scope="row" className="border-b border-border-subtle px-3 py-2 font-semibold text-text">
                    {cell}
                  </th>
                ) : (
                  <td key={cellIndex} className="border-b border-border-subtle px-3 py-2 text-text-secondary">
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

function Section({ section }: { section: LegalSection }) {
  return (
    <section aria-labelledby={`${section.id}-heading`} className="flex flex-col gap-3">
      <h2 id={`${section.id}-heading`} className="scroll-mt-24 text-h2 font-semibold text-text">
        {section.heading}
      </h2>
      {section.paragraphs.map((paragraph, index) => (
        <p key={`${section.id}-p${index}`} className="max-w-prose text-text-secondary">
          {paragraph}
        </p>
      ))}
      {section.bullets ? (
        <ul className="ml-5 flex max-w-prose list-disc flex-col gap-1.5 text-text-secondary">
          {section.bullets.map((bullet, index) => (
            <li key={`${section.id}-b${index}`}>{bullet}</li>
          ))}
        </ul>
      ) : null}
      {section.table ? <SectionTable table={section.table} /> : null}
    </section>
  );
}

export function renderLegalPage({ lang, doc, path }: { lang: Locale; doc: LegalDocument; path: string }) {
  const { common } = getDictionary(lang);
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: doc.title, href: path },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <article className="mt-6 flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{doc.title}</h1>
          <p className="text-small text-text-muted">
            {fillTemplate(common.legalVersionTemplate, { version: doc.version, date: formatIsoDate(doc.updatedOn, lang) })}
          </p>
        </header>
        {doc.sections.map((section) => (
          <Section key={section.id} section={section} />
        ))}
      </article>
    </Container>
  );
}
