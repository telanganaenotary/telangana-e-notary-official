import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { CHIP } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { DepartmentGrid } from "@/components/meeseva/department-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { InfoIcon } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/forms/helpers";
import { formatIsoDate } from "@/lib/i18n/format-date";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /meeseva-checklist (docs/02 §4.5, PAGE_PLAN-10 §3): the hero carries the lead, the review
// date and the static MeeSeva note beside it; then the 9 department cards.

export function renderMeeSevaIndex({ lang }: { lang: Locale }) {
  const { common, meeseva } = getDictionary(lang);
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: meeseva.title, href: STATIC_PATHS.meesevaChecklist },
  ];

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        title={meeseva.title}
        lead={meeseva.lead}
        aside={
          <aside data-surface="dark" className="glass-card-dark relative flex gap-3 overflow-hidden rounded-3xl p-5 sm:p-6">
            <span aria-hidden="true" className="absolute top-0 left-8 h-0.5 w-10 bg-teal-on-dark" />
            <InfoIcon className="mt-0.5 size-5 shrink-0 text-teal-on-dark" />
            <p className="min-w-0 text-ink-on-dark">{meeseva.staticNote}</p>
          </aside>
        }
      >
        <p data-surface="dark" className={`${CHIP} glass-card-dark duo-on-dark py-1 text-ink-on-dark`}>
          <HomeIcon name="clock" className="-ml-1 size-6" />
          {fillTemplate(meeseva.reviewedLabel, { date: formatIsoDate(meeseva.reviewedOn, lang) })}
        </p>
      </PageHero>

      <section aria-labelledby="meeseva-departments" className="py-12 md:py-16">
        <Container>
          <SectionHeading id="meeseva-departments" title={meeseva.index.departmentsHeading} />
          <DepartmentGrid dict={meeseva.index} className="mt-8" />
        </Container>
      </section>
    </>
  );
}
