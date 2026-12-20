import Link from "next/link";
import { CatalogueSearch } from "@/components/catalogue/catalogue-search";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ALL_CATALOGUE_ITEMS } from "@/data/catalogue";
import { CATALOGUE_KINDS } from "@/data/catalogue/categories";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { documentKindPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /documents (docs/02 4.4): the search box (its data loads on first focus) and a link per
// catalogue kind with its title count. `?q=` is read in the browser only, so the page stays static.

export function renderDocumentsHub({ lang }: { lang: Locale }) {
  const { common, documents } = getDictionary(lang);
  const { hub, kinds, category } = documents;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: hub.title, href: STATIC_PATHS.documents },
  ];
  const counts = new Map<string, number>();
  for (const item of ALL_CATALOGUE_ITEMS) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{hub.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{hub.lead}</p>
        </header>

        <CatalogueSearch hub={hub} category={category} />

        <section aria-labelledby="documents-kinds" className="flex flex-col gap-4">
          <h2 id="documents-kinds" className="text-h2 font-semibold text-text">
            {hub.kindsHeading}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATALOGUE_KINDS.map((kind) => (
              <li
                key={kind}
                className="relative flex flex-col gap-2 rounded-card border border-border-subtle bg-white p-5 shadow-card focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus hover:border-border-control"
              >
                <h3 className="text-h3 font-semibold text-text">
                  <Link href={documentKindPath(kind)} className="no-underline after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none">
                    {kinds[kind].tabLabel}
                  </Link>
                </h3>
                <p className="text-small font-semibold text-text-muted">{fillTemplate(category.itemCountTemplate, { count: counts.get(kind) ?? 0 })}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Container>
  );
}