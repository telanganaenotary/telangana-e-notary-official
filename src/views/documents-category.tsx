import { ItemRow } from "@/components/catalogue/item-row";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { Alert } from "@/components/ui/alert";
import type { CatalogueCategory, CatalogueItem } from "@/data/catalogue/types";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { documentCategoryPath, documentKindPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /documents/[kind]/[category] (docs/06 1): the category intro and every title as an
// ItemRow. Each <li> has id = item.id, so a link to `#<id>` lands on the title. There is one hub
// per category rather than one URL per title (docs/06 1: avoids ~470 thin pages).

export function renderDocumentsCategory({ lang, category, items }: { lang: Locale; category: CatalogueCategory; items: readonly CatalogueItem[] }) {
  const { common, documents } = getDictionary(lang);
  const dict = documents.category;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: documents.hub.title, href: STATIC_PATHS.documents },
    { label: documents.kinds[category.kind].tabLabel, href: documentKindPath(category.kind) },
    { label: category.title, href: documentCategoryPath(category.kind, category.slug) },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{category.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{category.intro}</p>
        </header>
        <Alert tone="info">
          <p>{dict.verifyNote}</p>
        </Alert>
        <section aria-labelledby="category-items" className="flex flex-col gap-4">
          <h2 id="category-items" className="text-h2 font-semibold text-text">
            {dict.itemsHeading}
          </h2>
          <p className="text-small font-semibold text-text-muted">{fillTemplate(dict.itemCountTemplate, { count: items.length })}</p>
          <ul className="flex flex-col gap-3">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} dict={dict} />
            ))}
          </ul>
        </section>
      </div>
    </Container>
  );
}