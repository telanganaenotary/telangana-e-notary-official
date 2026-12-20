import { StatutoryNote } from "@/components/compliance/statutory-note";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import type { MeeSevaDepartment } from "@/data/meeseva/types";
import { serviceHref } from "@/lib/domain/services/keys";
import { fillTemplate } from "@/lib/forms/helpers";
import { formatIsoDate } from "@/lib/i18n/format-date";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { meesevaDepartmentPath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /meeseva-checklist/[department] (docs/02 4.5): each service with its static document
// checklist, the identity-document reminder and the review date. Answering "I have it" or "Need
// help" happens inside the MeeSeva request form, so this page ships no client JavaScript.

export function renderMeeSevaDepartment({ lang, department }: { lang: Locale; department: MeeSevaDepartment }) {
  const { common, meeseva, servicesStatic } = getDictionary(lang);
  const { checklist } = meeseva;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: meeseva.department.breadcrumbLabel, href: STATIC_PATHS.meesevaChecklist },
    { label: department.title, href: meesevaDepartmentPath(department.id) },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{department.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{department.intro}</p>
          <p className="text-small text-text-muted">{fillTemplate(meeseva.reviewedLabel, { date: formatIsoDate(meeseva.reviewedOn, lang) })}</p>
        </header>
        <StatutoryNote>{meeseva.staticNote}</StatutoryNote>

        <section aria-labelledby="department-services" className="flex flex-col gap-6">
          <h2 id="department-services" className="text-h2 font-semibold text-text">
            {meeseva.department.servicesHeading}
          </h2>
          {department.services.map((service) => (
            <article key={service.id} aria-labelledby={`svc-${service.id}`} className="flex flex-col gap-3 rounded-card border border-border-subtle bg-white p-5">
              <h3 id={`svc-${service.id}`} className="scroll-mt-24 text-h3 font-semibold text-text">
                {service.title}
              </h3>
              <p className="font-semibold text-text-secondary">{checklist.heading}</p>
              <ul className="flex flex-col gap-3">
                {service.checklist.map((item) => (
                  <li key={item.id} className="border-b border-border-subtle pb-3 last:border-b-0 last:pb-0">
                    <p className="font-semibold text-text">{item.label}</p>
                    <p className="text-small text-text-muted">
                      {item.necessity === "usually" ? checklist.usually : checklist.ifApplicable}
                      {item.bringOriginal ? `. ${checklist.bringOriginal}` : ""}
                    </p>
                    {item.identityDocument ? <p className="mt-1 text-small font-semibold text-text-secondary">{checklist.identityReminder}</p> : null}
                  </li>
                ))}
              </ul>
              {service.notes && service.notes.length > 0 ? (
                <ul className="ml-5 list-disc text-small text-text-secondary">
                  {service.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </section>

        <p className="max-w-prose text-text-secondary">{servicesStatic.proofsReminder}</p>
        <div>
          <ButtonLink href={`${serviceHref("meeseva-application")}#request`}>{checklist.continueCta}</ButtonLink>
        </div>
      </div>
    </Container>
  );
}