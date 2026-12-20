import { StatutoryNote } from "@/components/compliance/statutory-note";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { DepartmentGrid } from "@/components/meeseva/department-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { fillTemplate } from "@/lib/forms/helpers";
import { formatIsoDate } from "@/lib/i18n/format-date";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /meeseva-checklist (docs/02 4.5): the 9 departments and the static MeeSeva note.

export function renderMeeSevaIndex({ lang }: { lang: Locale }) {
  const { common, meeseva } = getDictionary(lang);
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: meeseva.title, href: STATIC_PATHS.meesevaChecklist },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{meeseva.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{meeseva.lead}</p>
          <p className="text-small text-text-muted">{fillTemplate(meeseva.reviewedLabel, { date: formatIsoDate(meeseva.reviewedOn, lang) })}</p>
        </header>
        <StatutoryNote>{meeseva.staticNote}</StatutoryNote>
        <section aria-labelledby="meeseva-departments" className="flex flex-col gap-4">
          <h2 id="meeseva-departments" className="text-h2 font-semibold text-text">
            {meeseva.index.departmentsHeading}
          </h2>
          <DepartmentGrid dict={meeseva.index} />
        </section>
      </div>
    </Container>
  );
}