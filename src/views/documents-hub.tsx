import Link from "next/link";
import { CatalogueSearch } from "@/components/catalogue/catalogue-search";
import { KIND_ICON } from "@/components/catalogue/kind-switcher";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { ARROW_NUDGE, CARD, EYEBROW, ICON_TILE } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { ArrowRightIcon } from "@/components/ui/icons";
import { staggerIndex } from "@/components/ui/reveal";
import { ALL_CATALOGUE_ITEMS } from "@/data/catalogue";
import { CATALOGUE_CATEGORIES, CATALOGUE_KINDS } from "@/data/catalogue/categories";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { documentCategoryPath, documentKindPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /documents (docs/02 §4.4, PAGE_PLAN-10 §3): the search as a command-bar card in the hero
// (its data loads on first focus; `?q=` is read in the browser only, so the page stays static), then
// one panel per catalogue kind with its title count, the home library's short description and every
// category of the kind as a direct link.

export function renderDocumentsHub({ lang }: { lang: Locale }) {
  const { common, documents, home } = getDictionary(lang);
  const { hub, kinds, category } = documents;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: hub.title, href: STATIC_PATHS.documents },
  ];
  const counts = new Map<string, number>();
  for (const item of ALL_CATALOGUE_ITEMS) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
  const details = new Map(home.library.kinds.map((k) => [k.kind, k.detail]));

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        title={hub.title}
        lead={hub.lead}
        aside={
          <nav aria-labelledby="documents-shortcuts" className={`${CARD} p-5 sm:p-6`}>
            <p id="documents-shortcuts" className={`${EYEBROW} text-text-muted`}>
              {home.finder.shortcutsLabel}
            </p>
            <ul className="mt-3 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {home.finder.shortcuts.map((item) => (
                <li key={item.href} className="flex">
                  <Link
                    href={item.href}
                    className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-navy-900/10 bg-surface-alt px-3 py-2 text-small leading-tight font-semibold text-navy-900 no-underline transition-colors hover:border-teal-700/40 hover:bg-teal-50"
                  >
                    <HomeIcon name={item.icon} className="size-6" />
                    <span className="min-w-0 text-balance">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        }
      >
        <div className={`${CARD} p-4 sm:p-6`}>
          <CatalogueSearch hub={hub} category={category} variant="command" />
        </div>
      </PageHero>

      <section aria-labelledby="documents-kinds" className="py-12 md:py-16">
        <Container>
          <SectionHeading id="documents-kinds" title={hub.kindsHeading} />
          <ul className="reveal-stagger mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CATALOGUE_KINDS.map((kind, index) => {
              const categories = CATALOGUE_CATEGORIES.filter((c) => c.kind === kind).toSorted((a, b) => a.order - b.order);
              // Bento: the largest kind (affidavits, 14 categories) spans the row, its links in columns.
              const wide = index === 0;
              return (
                <li key={kind} className={`flex flex-col ${CARD} p-5 sm:p-7 ${wide ? "md:col-span-2 lg:col-span-3" : ""}`} style={staggerIndex(wide ? 0 : index - 1)}>
                  <div className="flex items-start gap-4">
                    <span className={`${ICON_TILE} size-14`}>
                      <HomeIcon name={KIND_ICON[kind]} className="size-8" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-2xl leading-tight font-semibold text-navy-900">
                        <Link href={documentKindPath(kind)} className="group inline-flex items-center gap-2 no-underline hover:text-teal-800">
                          {kinds[kind].tabLabel}
                          <ArrowRightIcon className={`${ARROW_NUDGE} text-teal-700`} />
                        </Link>
                      </h3>
                      <p className="mt-1 text-small font-semibold text-text-muted">{fillTemplate(category.itemCountTemplate, { count: counts.get(kind) ?? 0 })}</p>
                      {details.get(kind) ? <p className="mt-2 text-text-secondary">{details.get(kind)}</p> : null}
                    </div>
                  </div>
                  <ul aria-label={kinds[kind].categoriesHeading} className={`mt-5 grid border-t border-border-subtle pt-2 ${wide ? "md:grid-cols-2 md:gap-x-8 lg:grid-cols-3" : ""}`}>
                    {categories.map((c) => (
                      <li key={c.id} className="border-b border-border-subtle">
                        <Link
                          href={documentCategoryPath(kind, c.slug)}
                          className="group flex min-h-12 items-center justify-between gap-3 py-2.5 text-text-secondary no-underline hover:text-navy-900"
                        >
                          <span className="min-w-0">{c.title}</span>
                          <ArrowRightIcon className={`${ARROW_NUDGE} text-teal-700`} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>
    </>
  );
}
