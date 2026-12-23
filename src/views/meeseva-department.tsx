import Link from "next/link";
import { StatutoryNote } from "@/components/compliance/statutory-note";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { OnThisPage } from "@/components/layout/on-this-page";
import { ARROW_NUDGE, CHIP, CHIP_NAVY, CHIP_QUIET, CTA_PRIMARY, EYEBROW, ICON_TILE, SERIAL } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { DepartmentIcon } from "@/components/meeseva/department-icon";
import { JsonLd } from "@/components/seo/json-ld";
import { ArrowRightIcon, InfoIcon } from "@/components/ui/icons";
import { MEESEVA_DEPARTMENTS } from "@/data/meeseva/departments";
import type { MeeSevaDepartment } from "@/data/meeseva/types";
import { serviceHref } from "@/lib/domain/services/keys";
import { fillTemplate } from "@/lib/forms/helpers";
import { formatIsoDate } from "@/lib/i18n/format-date";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { meesevaDepartmentPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /meeseva-checklist/[department] (docs/02 §4.5, PAGE_PLAN-10 §3). Hero: title, intro, the
// review date and service count, and the static MeeSeva note. Body: a 4/8 split. Left (sticky from
// lg): "On this page" with every service, and the continue card (the documents reminder and the CTA
// to the MeeSeva request form). Right: one card per service with its static document checklist in
// two columns from md. Below lg the services list is a disclosure above the cards and the continue
// card follows them. The page ends with links to the other departments. Answering "I have it" or
// "Need help" happens inside the MeeSeva request form, so this page ships no client JavaScript.

export function renderMeeSevaDepartment({ lang, department }: { lang: Locale; department: MeeSevaDepartment }) {
  const { common, meeseva, servicesStatic } = getDictionary(lang);
  const { checklist } = meeseva;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: meeseva.department.breadcrumbLabel, href: STATIC_PATHS.meesevaChecklist },
    { label: department.title, href: meesevaDepartmentPath(department.id) },
  ];
  const toc: NavLink[] = department.services.map((service) => ({ label: service.title, href: `#svc-${service.id}` }));
  const others = MEESEVA_DEPARTMENTS.filter((d) => d.id !== department.id).toSorted((a, b) => a.order - b.order);
  const continueHref = `${serviceHref("meeseva-application")}#request`;

  const continueCard = (className: string) => (
    <div className={`rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card ${className}`}>
      <p className="text-small text-text-secondary">{servicesStatic.proofsReminder}</p>
      <Link href={continueHref} className={`${CTA_PRIMARY} group mt-4 w-full`}>
        {checklist.continueCta}
        <ArrowRightIcon className={ARROW_NUDGE} />
      </Link>
    </div>
  );

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        kicker={meeseva.department.breadcrumbLabel}
        title={department.title}
        lead={department.intro}
        aside={<StatutoryNote className="shadow-card">{meeseva.staticNote}</StatutoryNote>}
      >
        <div className="flex flex-wrap gap-2">
          <p className={`${CHIP} ${CHIP_NAVY} py-1`}>
            <DepartmentIcon id={department.id} className="-ml-1 size-6" />
            {fillTemplate(meeseva.index.serviceCountTemplate, { count: department.services.length })}
          </p>
          <p className={`${CHIP} ${CHIP_QUIET} py-1`}>
            <HomeIcon name="clock" className="-ml-1 size-6" />
            {fillTemplate(meeseva.reviewedLabel, { date: formatIsoDate(meeseva.reviewedOn, lang) })}
          </p>
        </div>
      </PageHero>

      <Container className="py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 flex max-h-[calc(100svh-7rem)] flex-col gap-6">
              <OnThisPage label={common.onThisPage} items={toc} idBase="dept" only="rail" railClassName="min-h-0 overflow-y-auto overscroll-contain pr-2" />
              {continueCard("shrink-0")}
            </div>
          </aside>

          <section aria-labelledby="department-services" className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <SectionHeading id="department-services" title={meeseva.department.servicesHeading} size="panel" />
            <OnThisPage label={common.onThisPage} items={toc} idBase="dept" only="disclosure" />

            {department.services.map((service, index) => (
              <article key={service.id} aria-labelledby={`svc-${service.id}`} className="reveal overflow-hidden rounded-3xl border border-navy-900/10 bg-white shadow-sm">
                <header className="flex items-start gap-4 border-b border-border-subtle bg-surface-alt px-5 py-4 sm:px-6">
                  <span aria-hidden="true" className={`${SERIAL} pt-1`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 id={`svc-${service.id}`} className="scroll-mt-24 font-display text-xl leading-snug font-semibold text-navy-900">
                    {service.title}
                  </h3>
                </header>
                <div className="px-5 pt-4 pb-5 sm:px-6">
                  <p className={`${EYEBROW} text-text-muted`}>{checklist.heading}</p>
                  <ul className="mt-2 grid md:grid-cols-2 md:gap-x-8">
                    {service.checklist.map((item) => (
                      <li key={item.id} className="flex gap-3 border-b border-border-subtle py-3">
                        {/* An empty tick box: the checklist is answered in the request form. */}
                        <span aria-hidden="true" className="mt-0.5 size-5 shrink-0 rounded-md bg-white ring-2 ring-navy-900/25 ring-inset" />
                        <div className="min-w-0">
                          <p className="font-semibold text-navy-900">{item.label}</p>
                          <p className="mt-0.5 text-small text-text-muted">
                            <span className={item.necessity === "usually" ? "font-semibold text-teal-800" : undefined}>
                              {item.necessity === "usually" ? checklist.usually : checklist.ifApplicable}
                            </span>
                            {item.bringOriginal ? `. ${checklist.bringOriginal}` : ""}
                          </p>
                          {item.identityDocument ? <p className="mt-1 text-small font-semibold text-text-secondary">{checklist.identityReminder}</p> : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {service.notes && service.notes.length > 0 ? (
                    <ul className="mt-4 flex flex-col gap-2 rounded-2xl bg-navy-50 p-4 text-small text-navy-900">
                      {service.notes.map((note) => (
                        <li key={note} className="flex gap-2.5">
                          <InfoIcon className="mt-0.5 size-4 shrink-0" />
                          <span className="min-w-0">{note}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </article>
            ))}

            {continueCard("lg:hidden")}
          </section>
        </div>
      </Container>

      <nav aria-labelledby="other-departments" className="border-t border-navy-900/8 bg-surface-alt py-12 md:py-16">
        <Container>
          <SectionHeading id="other-departments" title={meeseva.index.departmentsHeading} size="panel" />
          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((d) => (
              <li key={d.id} className="flex">
                <Link
                  href={meesevaDepartmentPath(d.id)}
                  className="group flex min-h-14 w-full items-center gap-3 rounded-xl border border-navy-900/10 bg-white px-3 py-2.5 text-small leading-tight font-semibold text-navy-900 no-underline transition-[border-color,box-shadow,translate] duration-200 hover:border-teal-700/40 hover:shadow-card motion-safe:hover:-translate-y-0.5"
                >
                  <span className={`${ICON_TILE} size-10 rounded-lg`}>
                    <DepartmentIcon id={d.id} className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">{d.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </nav>
    </>
  );
}
