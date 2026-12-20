import Link from "next/link";
import { StatutoryNote } from "@/components/compliance/statutory-note";
import { ItemRow } from "@/components/catalogue/item-row";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { ALL_CATALOGUE_ITEMS } from "@/data/catalogue";
import { CATALOGUE_CATEGORIES, CATALOGUE_KINDS } from "@/data/catalogue/categories";
import type { CatalogueItem } from "@/data/catalogue/types";
import { serviceHref, type ServiceKey } from "@/lib/domain/services/keys";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /nri-services (docs/05 5, docs/06 1): guidance for people abroad, the services that
// apply to them, and every NRI-relevant catalogue title as an ItemRow.

/** The services an NRI most often needs. Labels come from the static dictionary. */
const NRI_SERVICES: readonly ServiceKey[] = ["document-drafting", "affidavit", "notarise-now", "e-bond-paper"];

/** NRI-relevant titles in catalogue order: kind order, then category order, then source order. */
export function nriRelevantItems(): CatalogueItem[] {
  const categoryOrder = new Map(CATALOGUE_CATEGORIES.map((c) => [c.id, c.order]));
  const kindOrder = new Map(CATALOGUE_KINDS.map((kind, index) => [kind, index]));
  return ALL_CATALOGUE_ITEMS.map((item, index) => ({ item, index }))
    .filter(({ item }) => item.nriRelevant)
    .toSorted(
      (a, b) =>
        (kindOrder.get(a.item.kind) ?? 0) - (kindOrder.get(b.item.kind) ?? 0) ||
        (categoryOrder.get(a.item.categoryId) ?? 0) - (categoryOrder.get(b.item.categoryId) ?? 0) ||
        a.index - b.index,
    )
    .map(({ item }) => item);
}

export function renderNri({ lang }: { lang: Locale }) {
  const { common, nri, documents } = getDictionary(lang);
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: nri.title, href: STATIC_PATHS.nriServices },
  ];
  const items = nriRelevantItems();

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-10">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{nri.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{nri.lead}</p>
          <div>
            <ButtonLink href={nri.cta.href}>{nri.cta.label}</ButtonLink>
          </div>
        </header>

        <section aria-labelledby="nri-documents" className="flex flex-col gap-3">
          <h2 id="nri-documents" className="text-h2 font-semibold text-text">
            {nri.documents.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{nri.documents.intro}</p>
          <ul className="ml-5 flex max-w-prose list-disc flex-col gap-1.5 text-text-secondary">
            {nri.documents.items.map((entry) => (
              <li key={entry}>{entry}</li>
            ))}
          </ul>
          <p>
            <Link href={nri.documents.cta.href} className="inline-flex min-h-11 items-center font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800">
              {nri.documents.cta.label}
            </Link>
          </p>
        </section>

        <section aria-labelledby="nri-execution" className="flex flex-col gap-3">
          <h2 id="nri-execution" className="text-h2 font-semibold text-text">
            {nri.execution.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{nri.execution.intro}</p>
          <ul className="grid gap-4 md:grid-cols-3">
            {nri.execution.options.map((option) => (
              <li key={option.title} className="flex flex-col gap-2 rounded-card border border-border-subtle bg-white p-5">
                <h3 className="text-h3 font-semibold text-text">{option.title}</h3>
                <p className="text-text-secondary">{option.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {[nri.stamping, nri.courier].map((block) => (
          <section key={block.heading} aria-label={block.heading} className="flex flex-col gap-3">
            <h2 className="text-h2 font-semibold text-text">{block.heading}</h2>
            {block.paragraphs.map((paragraph) => (
              <p key={paragraph} className="max-w-prose text-text-secondary">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <section aria-labelledby="nri-callback" className="flex flex-col gap-3">
          <h2 id="nri-callback" className="text-h2 font-semibold text-text">
            {nri.callback.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{nri.callback.body}</p>
          <ul className="flex flex-wrap gap-2">
            {nri.callback.windows.map((window) => (
              <li key={window.value} className="rounded-full border border-navy-900 bg-navy-50 px-3 py-1 text-small font-semibold text-navy-900">
                {window.label}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="nri-services" className="flex flex-col gap-3">
          <h2 id="nri-services" className="text-h2 font-semibold text-text">
            {nri.servicesHeading}
          </h2>
          <ul className="flex flex-col gap-1">
            {NRI_SERVICES.map((key) => (
              <li key={key}>
                <Link href={serviceHref(key)} className="inline-flex min-h-11 items-center font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800">
                  {common.serviceLabels[key]}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <StatutoryNote>{nri.caution}</StatutoryNote>

        <section aria-labelledby="nri-catalogue" className="flex flex-col gap-3">
          <h2 id="nri-catalogue" className="text-h2 font-semibold text-text">
            {nri.catalogue.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{nri.catalogue.intro}</p>
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} dict={documents.category} />
            ))}
          </ul>
        </section>
      </div>
    </Container>
  );
}