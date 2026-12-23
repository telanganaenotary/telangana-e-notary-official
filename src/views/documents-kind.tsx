import { CatalogueSearch } from "@/components/catalogue/catalogue-search";
import { CategoryList } from "@/components/catalogue/category-list";
import { KindSwitcher } from "@/components/catalogue/kind-switcher";
import { Container } from "@/components/layout/container";
import { CARD } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import type { CatalogueKind } from "@/data/catalogue/types";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { documentKindPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /documents/[kind] (docs/02 §4.4, PAGE_PLAN-10 §3): the kind switcher and a search over
// this kind's titles in the hero (the same CatalogueSearch island as the hub, scoped with `kind`), then
// the kind's categories as numbered cards with their title counts.

export function renderDocumentsKind({ lang, kind }: { lang: Locale; kind: CatalogueKind }) {
  const { common, documents } = getDictionary(lang);
  const copy = documents.kinds[kind];
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: documents.hub.title, href: STATIC_PATHS.documents },
    { label: copy.tabLabel, href: documentKindPath(kind) },
  ];

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        title={copy.title}
        lead={copy.lead}
        aside={
          <div className={`${CARD} p-4 sm:p-6`}>
            <CatalogueSearch kind={kind} hub={documents.hub} category={documents.category} variant="command" />
          </div>
        }
      >
        <KindSwitcher current={kind} kinds={documents.kinds} label={documents.hub.kindsHeading} />
      </PageHero>

      <section aria-labelledby="kind-categories" className="py-12 md:py-16">
        <Container>
          <SectionHeading id="kind-categories" title={copy.categoriesHeading} />
          <CategoryList kind={kind} dict={documents.category} className="mt-8" />
        </Container>
      </section>
    </>
  );
}
