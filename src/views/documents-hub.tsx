import Link from "next/link";
import { CatalogueSearch } from "@/components/catalogue/catalogue-search";
import { KIND_ICON } from "@/components/catalogue/kind-switcher";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { ARROW_NUDGE, EYEBROW } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { ArrowRightIcon } from "@/components/ui/icons";
import { staggerIndex } from "@/components/ui/reveal";
import { CATALOGUE_CATEGORIES, CATALOGUE_KINDS } from "@/data/catalogue/categories";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { documentCategoryPath, documentKindPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /documents (docs/02 §4.4, PAGE_PLAN-10 §3): the search as a command-bar card in the hero
// (its data loads on first focus; `?q=` is read in the browser only, so the page stays static), then
// one panel per catalogue kind with the home library's short description and every category of the
// kind as a direct link. No title counts are shown (owner decision 2026-12-23).

export function renderDocumentsHub({ lang }: { lang: Locale }) {
  const { common, documents, home } = getDictionary(lang);
  const { hub, kinds, category } = documents;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: hub.title, href: STATIC_PATHS.documents },
  ];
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
          <nav aria-labelledby="documents-shortcuts" data-surface="dark" className="glass-card-dark duo-on-dark rounded-3xl p-5 sm:p-6">
            <p id="documents-shortcuts" className={`${EYEBROW} text-slate-on-dark`}>
              {home.finder.shortcutsLabel}
            </p>
            <ul className="mt-3 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {home.finder.shortcuts.map((item) => (
                <li key={item.href} className="flex">
                  <Link
                    href={item.href}
                    className="glass-card-dark flex min-h-12 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-small leading-tight font-semibold text-ink-on-dark no-underline"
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
        <div className="glass-card-light rounded-2xl p-4 sm:p-6">
          <CatalogueSearch hub={hub} category={category} variant="command" />
        </div>
      </PageHero>

      <section aria-labelledby="documents-kinds" className="py-12 md:py-16">
        <Container>
          <SectionHeading id="documents-kinds" title={hub.kindsHeading} />
          <ul className="reveal-stagger mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CATALOGUE_KINDS.map((kind, index) => {
              const categories = CATALOGUE_CATEGORIES.filter((c) => c.kind === kind).toSorted((a, b) => a.order - b.order);
              // Bento: the largest kind (affidavits) spans the row, its links in columns.
              const wide = index === 0;
              return (
                <li key={kind} data-accent={wide ? "crimson" : "navy"} className={`glass-card-light flex flex-col rounded-2xl p-5 sm:p-7 ${wide ? "md:col-span-2 lg:col-span-3" : ""}`} style={staggerIndex(wide ? 0 : index - 1)}>
                  <div className="flex items-start gap-4">
                    <span className="page-icon size-14">
                      <HomeIcon name={KIND_ICON[kind]} className="size-8" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-2xl leading-tight font-semibold text-navy-900">
                        <Link href={documentKindPath(kind)} className="group inline-flex items-center gap-2 no-underline hover:text-teal-800">
                          {kinds[kind].tabLabel}
                          <ArrowRightIcon className={`${ARROW_NUDGE} text-teal-700`} />
                        </Link>
                      </h3>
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
