import { CategoryList } from "@/components/catalogue/category-list";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import type { CatalogueKind } from "@/data/catalogue/types";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { documentKindPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /documents/[kind]: the categories of one catalogue kind, each with its title count.

export function renderDocumentsKind({ lang, kind }: { lang: Locale; kind: CatalogueKind }) {
  const { common, documents } = getDictionary(lang);
  const copy = documents.kinds[kind];
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: documents.hub.title, href: STATIC_PATHS.documents },
    { label: copy.tabLabel, href: documentKindPath(kind) },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{copy.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{copy.lead}</p>
        </header>
        <section aria-labelledby="kind-categories" className="flex flex-col gap-4">
          <h2 id="kind-categories" className="text-h2 font-semibold text-text">
            {copy.categoriesHeading}
          </h2>
          <CategoryList kind={kind} dict={documents.category} />
        </section>
      </div>
    </Container>
  );
}