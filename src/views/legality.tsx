import Link from "next/link";
import { StatutoryNote } from "@/components/compliance/statutory-note";
import { Container } from "@/components/layout/container";
import { OnThisPage } from "@/components/layout/on-this-page";
import { ARROW_NUDGE, CTA_PRIMARY, CTA_SECONDARY, SERIAL, TILE_ARROW } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { ArrowRightIcon, CheckIcon, InfoIcon } from "@/components/ui/icons";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { LegalityLaw, NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /legality (PAGE_PLAN-10 §3): the laws behind each service and how the business follows
// them. Static Server Component, all copy from src/content/en/legality.ts. A 3/9 split from lg: the
// "On this page" rail (plain in-page anchors, sticky, no client JavaScript) beside the content; below
// lg the same list is a disclosure under the hero. Online and in-person work are two contrasting
// cards; each law is a numbered card with "What the law says" beside "How we follow it".

function LawCard({ law, index, labels }: { law: LegalityLaw; index: number; labels: { appliesTo: string; says: string; weFollow: string } }) {
  const headingId = `law-${law.id}`;
  return (
    <li id={law.id} className="reveal scroll-mt-24">
      <article aria-labelledby={headingId} className="flex h-full flex-col overflow-hidden rounded-3xl border border-navy-900/10 bg-white shadow-sm">
        <header className="flex gap-4 border-b border-border-subtle px-5 py-5 sm:px-7">
          <span aria-hidden="true" className={`${SERIAL} pt-1`}>
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <h3 id={headingId} className="font-display text-xl leading-snug font-semibold text-navy-900 sm:text-2xl">
              {law.title}
            </h3>
            <p className="mt-2.5 inline-block rounded-xl bg-navy-50 px-3 py-1.5 text-small text-navy-900 ring-1 ring-navy-900/10 ring-inset">
              <span className="font-semibold">{labels.appliesTo}: </span>
              {law.appliesTo}
            </p>
          </div>
        </header>
        <div className="grid gap-5 p-5 sm:p-7 md:grid-cols-2 md:gap-6">
          <div className="flex flex-col gap-3">
            <h4 className="font-semibold text-navy-900">{labels.says}</h4>
            <ul className="flex flex-col gap-2.5 text-text-secondary">
              {law.says.map((line) => (
                <li key={line} className="flex gap-2.5">
                  <InfoIcon className="mt-0.5 size-5 shrink-0 text-navy-900" />
                  <span className="min-w-0">{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-teal-50 p-4 ring-1 ring-teal-700/15 ring-inset sm:p-5">
            <h4 className="font-semibold text-teal-800">{labels.weFollow}</h4>
            <ul className="flex flex-col gap-2.5 text-text">
              {law.weFollow.map((line) => (
                <li key={line} className="flex gap-2.5">
                  <CheckIcon className="mt-0.5 size-5 shrink-0 text-teal-700" />
                  <span className="min-w-0">{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>
    </li>
  );
}

export function renderLegality({ lang }: { lang: Locale }) {
  const { common, legality } = getDictionary(lang);
  const { modes, laws, remote, related } = legality;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: legality.title, href: STATIC_PATHS.legality },
  ];
  const toc: NavLink[] = [
    { label: modes.heading, href: `#${modes.id}` },
    { label: laws.heading, href: `#${laws.id}` },
    ...laws.items.map((law) => ({ label: law.title, href: `#${law.id}` })),
    { label: remote.heading, href: `#${remote.id}` },
  ];

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <ScrollProgress />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        title={
          <span className="flex flex-col gap-2">
            <span>{legality.title}</span>
            <span className="font-display text-h3 font-semibold text-teal-700">{legality.subtitle}</span>
          </span>
        }
        lead={legality.lead}
      />

      <Container className="py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-3">
            <OnThisPage label={legality.tocLabel} items={toc} idBase="legality" railClassName="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto overscroll-contain pr-2" />
          </div>

          <div className="flex min-w-0 flex-col gap-16 lg:col-span-9">
            <section id={modes.id} aria-labelledby={`${modes.id}-heading`} className="flex scroll-mt-24 flex-col gap-6">
              <SectionHeading id={`${modes.id}-heading`} title={modes.heading} intro={modes.intro} />
              <div className="reveal-stagger grid gap-5 md:grid-cols-2">
                {[modes.online, modes.inPerson].map((group, index) => (
                  <div
                    key={group.title}
                    data-surface={index === 1 ? "dark" : undefined}
                    className={
                      index === 1
                        ? "flex flex-col gap-4 rounded-3xl bg-navy-900 p-6 text-white shadow-card sm:p-7"
                        : "flex flex-col gap-4 rounded-3xl border border-teal-700/20 bg-teal-50 p-6 sm:p-7"
                    }
                  >
                    <h3 className={`font-display text-2xl leading-tight font-semibold ${index === 1 ? "text-white" : "text-navy-900"}`}>{group.title}</h3>
                    <ul className={`flex flex-col gap-2.5 ${index === 1 ? "text-navy-100" : "text-text-secondary"}`}>
                      {group.items.map((item) => (
                        <li key={item} className="flex gap-2.5">
                          <CheckIcon className={`mt-0.5 size-5 shrink-0 ${index === 1 ? "text-teal-300" : "text-teal-700"}`} />
                          <span className="min-w-0">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section id={laws.id} aria-labelledby={`${laws.id}-heading`} className="flex scroll-mt-24 flex-col gap-6">
              <SectionHeading id={`${laws.id}-heading`} title={laws.heading} intro={laws.intro} />
              <ul className="flex flex-col gap-5">
                {laws.items.map((law, index) => (
                  <LawCard key={law.id} law={law} index={index} labels={{ appliesTo: laws.appliesToLabel, says: laws.saysLabel, weFollow: laws.weFollowLabel }} />
                ))}
              </ul>
            </section>

            <section id={remote.id} aria-labelledby={`${remote.id}-heading`} className="reveal flex scroll-mt-24 flex-col gap-4 rounded-3xl border border-navy-900/10 bg-navy-50 p-6 sm:p-8">
              <SectionHeading id={`${remote.id}-heading`} title={remote.heading} size="panel" />
              {remote.paragraphs.map((paragraph) => (
                <p key={paragraph} className="max-w-prose text-text-secondary">
                  {paragraph}
                </p>
              ))}
            </section>

            <StatutoryNote>{legality.caution}</StatutoryNote>

            <section aria-labelledby={`${related.id}-heading`} className="flex flex-col gap-5">
              <SectionHeading id={`${related.id}-heading`} title={related.heading} size="panel" />
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {related.links.map((link) => (
                  <li key={link.href} className="flex">
                    <Link
                      href={link.href}
                      className="group flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-navy-900/10 bg-white px-4 py-3 font-semibold text-navy-900 no-underline shadow-sm transition-[border-color,box-shadow,translate] duration-300 hover:border-teal-700/40 hover:shadow-md motion-safe:hover:-translate-y-0.5"
                    >
                      <span className="min-w-0">{link.label}</span>
                      <span aria-hidden="true" className={TILE_ARROW}>
                        <ArrowRightIcon className={ARROW_NUDGE} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={legality.cta.href} className={`${CTA_PRIMARY} group`}>
                {legality.cta.label}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
              <Link href={legality.secondaryCta.href} className={CTA_SECONDARY}>
                {legality.secondaryCta.label}
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}
