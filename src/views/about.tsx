import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ARROW_NUDGE, CTA_PRIMARY, SECTION_Y, SERIAL } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Seal } from "@/components/ui/seal";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink, TextBlock } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /about (docs/05 §7, PAGE_PLAN-10 §3). Calm and editorial: the hero, then each section as
// an SD-8 ledger row (serial and heading on the left, text on the right from lg), then "Facts you
// can check" as a ruled ledger card with the brand seal, and the contact CTA. All copy comes from
// the dictionary; the facts are built from SITE inside src/content/en/about.ts.

export function renderAbout({ lang }: { lang: Locale }) {
  const { common, about } = getDictionary(lang);
  const sections: readonly TextBlock[] = about.sections;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: about.title, href: STATIC_PATHS.about },
  ];

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero breadcrumbLabel={common.breadcrumbs.label} crumbs={crumbs} title={about.title} lead={about.lead} />

      <Container className="py-12 md:py-16">
        <ol className="flex flex-col">
          {sections.map((section, index) => (
            <li key={section.heading} className="reveal border-b border-border-subtle py-10 first:pt-0 last:border-b-0 md:py-12">
              <section aria-labelledby={`about-section-${index}`} className="grid gap-4 lg:grid-cols-12 lg:gap-12">
                <div className="flex items-baseline gap-4 lg:col-span-4 lg:flex-col lg:gap-3">
                  <span aria-hidden="true" className={`${SERIAL} text-base`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 id={`about-section-${index}`} className="font-display text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-tight font-semibold text-navy-900">
                    {section.heading}
                  </h2>
                </div>
                <div className="flex max-w-prose flex-col gap-4 text-body-lg text-text-secondary lg:col-span-8">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.bullets ? (
                    <ul className="ml-5 flex list-disc flex-col gap-1.5">
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </section>
            </li>
          ))}
        </ol>
      </Container>

      <section aria-labelledby="about-facts" className={`${SECTION_Y} border-t border-navy-900/8 bg-surface-alt`}>
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="about-facts" title={about.facts.heading} intro={about.facts.intro} />
            <Seal className="mt-8 hidden size-24 opacity-90 lg:block" />
          </div>
          <div className="reveal lg:col-span-8">
            <dl className="overflow-hidden rounded-3xl border border-navy-900/10 bg-white shadow-card">
              {about.facts.items.map((item, index) => (
                <div key={item.label} className="grid gap-1 border-b border-border-subtle px-5 py-4 last:border-b-0 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-4 sm:px-6">
                  <dt className="flex gap-3 font-semibold text-navy-900">
                    <span aria-hidden="true" className={`${SERIAL} hidden w-6 shrink-0 pt-0.5 sm:inline`}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">{item.label}</span>
                  </dt>
                  <dd className="text-text-secondary [overflow-wrap:anywhere]">{item.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8">
              <Link href={about.cta.href} className={`${CTA_PRIMARY} group`}>
                {about.cta.label}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
