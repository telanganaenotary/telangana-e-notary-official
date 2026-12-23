import Link from "next/link";
import { ItemRow } from "@/components/catalogue/item-row";
import { KIND_ICON } from "@/components/catalogue/kind-switcher";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { CHIP, CHIP_NAVY, EYEBROW } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { Alert } from "@/components/ui/alert";
import { ALL_CATALOGUE_ITEMS } from "@/data/catalogue";
import { CATALOGUE_CATEGORIES } from "@/data/catalogue/categories";
import type { CatalogueCategory, CatalogueItem } from "@/data/catalogue/types";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { documentCategoryPath, documentKindPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /documents/[kind]/[category] (docs/06 §1, PAGE_PLAN-10 §3): the category intro and title
// count in the hero, then an 8/4 split. Left: the verify note and every title as an ItemRow card. Each
// <li> has id = item.id, so a link to `#<id>` lands on the title. Right (sticky from lg; after the
// list on phones): the other categories of the same kind, the current one marked. There is one hub
// per category rather than one URL per title (docs/06 §1: avoids ~470 thin pages).

export function renderDocumentsCategory({ lang, category, items }: { lang: Locale; category: CatalogueCategory; items: readonly CatalogueItem[] }) {
  const { common, documents } = getDictionary(lang);
  const dict = documents.category;
  const kindCopy = documents.kinds[category.kind];
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: documents.hub.title, href: STATIC_PATHS.documents },
    { label: kindCopy.tabLabel, href: documentKindPath(category.kind) },
    { label: category.title, href: documentCategoryPath(category.kind, category.slug) },
  ];
  const siblings = CATALOGUE_CATEGORIES.filter((c) => c.kind === category.kind).toSorted((a, b) => a.order - b.order);
  const counts = new Map<string, number>();
  for (const item of ALL_CATALOGUE_ITEMS) if (item.kind === category.kind) counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero breadcrumbLabel={common.breadcrumbs.label} crumbs={crumbs} kicker={kindCopy.tabLabel} title={category.title} lead={category.intro}>
        <p className={`${CHIP} ${CHIP_NAVY} py-1`}>
          <HomeIcon name={KIND_ICON[category.kind]} className="-ml-1 size-6" />
          {fillTemplate(dict.itemCountTemplate, { count: items.length })}
        </p>
      </PageHero>

      <Container className="py-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
          <section aria-labelledby="category-items" className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <SectionHeading id="category-items" title={dict.itemsHeading} size="panel" />
            <Alert tone="info" className="rounded-r-2xl">
              <p>{dict.verifyNote}</p>
            </Alert>
            <ul className="flex flex-col gap-3">
              {items.map((item) => (
                <ItemRow key={item.id} item={item} dict={dict} />
              ))}
            </ul>
          </section>

          {siblings.length > 1 ? (
            <nav aria-labelledby="category-siblings" className="lg:col-span-4">
              <div className="rounded-2xl border border-navy-900/10 bg-surface-alt p-5 lg:sticky lg:top-24">
                <p id="category-siblings" className={`${EYEBROW} text-text-muted`}>
                  {kindCopy.categoriesHeading}
                </p>
                <ul className="mt-3 flex flex-col">
                  {siblings.map((c) => {
                    const current = c.id === category.id;
                    return (
                      <li key={c.id} className="border-b border-border-subtle last:border-b-0">
                        <Link
                          href={documentCategoryPath(c.kind, c.slug)}
                          aria-current={current ? "page" : undefined}
                          className={[
                            "-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-2 text-small no-underline transition-colors",
                            current ? "bg-white font-semibold text-navy-900 shadow-sm" : "text-text-secondary hover:bg-white hover:text-navy-900",
                          ].join(" ")}
                        >
                          <span className="min-w-0">{c.title}</span>
                          <span aria-hidden="true" className="shrink-0 tabular-nums text-text-muted">
                            {counts.get(c.id) ?? 0}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </nav>
          ) : null}
        </div>
      </Container>
    </>
  );
}
