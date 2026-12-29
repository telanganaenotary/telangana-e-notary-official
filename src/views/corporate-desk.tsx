import Link from "next/link";
import { CorporateEnquiryLoader } from "@/components/forms/corporate-enquiry-loader";
import { Container } from "@/components/layout/container";
import { ARROW_NUDGE, CARD, CHIP, CHIP_NAVY, CHIP_TEAL, CTA_ON_DARK, SECTION_Y } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { ArrowRightIcon } from "@/components/ui/icons";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd, buildServiceJsonLd } from "@/lib/seo/jsonld";
import { CORPORATE_DESK_PATH, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /corporate-desk. A Server Component except for the enquiry island (CorporateEnquiryLoader),
// which loads its form chunk only when #corporate-enquiry is near. Reuses PageHero, SectionHeading, the
// white CARD and the existing CTA classes. Every string comes from src/content/en/corporate-desk.ts.

const GHOST_ON_DARK =
  "inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-6 font-semibold text-ink-on-dark no-underline transition-colors hover:bg-white/10";

const TABLE_CELL = "border-b border-border-subtle px-4 py-3 align-top text-text-secondary";

export function renderCorporateDesk({ lang }: { lang: Locale }) {
  const { common, corporateDesk: desk, forms, errors } = getDictionary(lang);
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: desk.title, href: CORPORATE_DESK_PATH },
  ];

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <JsonLd data={buildServiceJsonLd({ name: desk.jsonLd.name, description: desk.jsonLd.description, path: CORPORATE_DESK_PATH })} />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        kicker={desk.kicker}
        title={desk.title}
        lead={desk.lead}
        aside={
          <figure className="relative isolate m-0 aspect-[16/10] overflow-hidden rounded-2xl border border-white/12 bg-navy-900 shadow-card">
            {/* Plain img on purpose: unoptimized static file, next/image is banned (tech.md A8). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={desk.teaser.image.src}
              width={desk.teaser.image.width}
              height={desk.teaser.image.height}
              alt={desk.teaser.image.alt}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="absolute inset-0 size-full object-cover object-[34%_62%]"
            />
          </figure>
        }
      >
        <p data-surface="dark" className="flex flex-wrap gap-4">
          <a href={desk.hero.primary.href} className={`${CTA_ON_DARK} group`}>
            {desk.hero.primary.label}
            <ArrowRightIcon className={ARROW_NUDGE} />
          </a>
          <Link href={desk.hero.secondary.href} className={GHOST_ON_DARK}>
            {desk.hero.secondary.label}
          </Link>
        </p>
      </PageHero>

      <section aria-labelledby="corporate-boundary" className={SECTION_Y}>
        <Container>
          <SectionHeading id="corporate-boundary" title={desk.boundary.heading} intro={desk.boundary.intro} />
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className={`${CARD} p-6`}>
              <span className={`${CHIP} ${CHIP_NAVY}`}>{desk.boundary.internalHeading}</span>
              <ul className="mt-4 ml-5 flex list-disc flex-col gap-2 text-text-secondary">
                {desk.boundary.internalItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className={`${CARD} p-6`}>
              <span className={`${CHIP} ${CHIP_TEAL}`}>{desk.boundary.externalHeading}</span>
              <ul className="mt-4 ml-5 flex list-disc flex-col gap-2 text-text-secondary">
                {desk.boundary.externalItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="corporate-pillars" className={`${SECTION_Y} border-t border-navy-900/8 bg-surface-alt`}>
        <Container>
          <SectionHeading id="corporate-pillars" title={desk.pillars.heading} intro={desk.pillars.intro} />
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {desk.pillars.items.map((pillar) => (
              <li key={pillar.title} className={`${CARD} flex flex-col gap-3 p-6`}>
                <h3 className="font-display text-xl font-semibold text-navy-900">{pillar.title}</h3>
                <p className="text-text-secondary">{pillar.body}</p>
                <p className="mt-auto border-t border-border-subtle pt-3 text-small text-text-muted">{pillar.examples}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {desk.groups.map((group, index) => (
        <section key={group.id} aria-labelledby={group.id} className={`${SECTION_Y} border-t border-navy-900/8 ${index % 2 === 0 ? "" : "bg-surface-alt"}`}>
          <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <SectionHeading id={group.id} title={group.heading} intro={group.intro} size="panel" />
            </div>
            <dl className={`${CARD} overflow-hidden lg:col-span-8`}>
              {group.items.map((item) => (
                <div key={item.label} className="grid gap-1 border-b border-border-subtle px-5 py-4 last:border-b-0 sm:grid-cols-[minmax(0,16rem)_1fr] sm:gap-4 sm:px-6">
                  <dt className="font-semibold text-navy-900">{item.label}</dt>
                  <dd className="text-text-secondary">{item.value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>
      ))}

      <section aria-labelledby="corporate-hr" className={`${SECTION_Y} border-t border-navy-900/8 ${desk.groups.length % 2 === 0 ? "" : "bg-surface-alt"}`}>
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="corporate-hr" title={desk.hrExceptions.heading} intro={desk.hrExceptions.intro} size="panel" />
          </div>
          <dl className={`${CARD} overflow-hidden lg:col-span-8`}>
            {desk.hrExceptions.items.map((item) => (
              <div key={item.label} className="grid gap-1 border-b border-border-subtle px-5 py-4 last:border-b-0 sm:grid-cols-[minmax(0,16rem)_1fr] sm:gap-4 sm:px-6">
                <dt className="font-semibold text-navy-900">{item.label}</dt>
                <dd className="text-text-secondary">{item.value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section aria-labelledby="corporate-matrix" className={`${SECTION_Y} border-t border-navy-900/8 bg-surface-alt`}>
        <Container>
          <SectionHeading id="corporate-matrix" title={desk.matrix.heading} intro={desk.matrix.intro} />
          <div className={`${CARD} mt-8 overflow-x-auto`}>
            <table className="w-full min-w-[56rem] border-collapse text-left">
              <caption className="sr-only">{desk.matrix.caption}</caption>
              <thead>
                <tr className="bg-navy-50 text-navy-900">
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {desk.matrix.columns.department}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {desk.matrix.columns.internal}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {desk.matrix.columns.external}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {desk.matrix.columns.documents}
                  </th>
                </tr>
              </thead>
              <tbody>
                {desk.matrix.rows.map((row) => (
                  <tr key={row.department}>
                    <th scope="row" className={`${TABLE_CELL} font-semibold text-navy-900`}>
                      {row.department}
                    </th>
                    <td className={TABLE_CELL}>{row.internal}</td>
                    <td className={TABLE_CELL}>{row.external}</td>
                    <td className={TABLE_CELL}>{row.documents}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>

      <section aria-labelledby="corporate-how" className={`${SECTION_Y} border-t border-navy-900/8`}>
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="corporate-how" title={desk.how.heading} size="panel" />
          </div>
          <div className="flex max-w-prose flex-col gap-4 text-body-lg text-text-secondary lg:col-span-8">
            {desk.how.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="corporate-faq" className={`${SECTION_Y} border-t border-navy-900/8 bg-surface-alt`}>
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="corporate-faq" title={desk.faq.heading} size="panel" />
          </div>
          <div className="flex flex-col gap-6 lg:col-span-8">
            <dl className={`${CARD} overflow-hidden`}>
              {desk.faq.items.map((item) => (
                <div key={item.question} className="border-b border-border-subtle px-5 py-4 last:border-b-0 sm:px-6">
                  <dt className="font-semibold text-navy-900">{item.question}</dt>
                  <dd className="mt-1 text-text-secondary">{item.answer}</dd>
                </div>
              ))}
            </dl>
            <aside aria-label={desk.notices.heading} className={`${CARD} p-5`}>
              <p className="font-semibold text-navy-900">{desk.notices.heading}</p>
              <ul className="mt-2 ml-5 flex list-disc flex-col gap-1.5 text-text-secondary">
                {desk.notices.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </aside>
          </div>
        </Container>
      </section>

      <section id="corporate-enquiry" aria-labelledby="corporate-enquiry-heading" className={`${SECTION_Y} scroll-mt-24 border-t border-navy-900/8`}>
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="corporate-enquiry-heading" title={desk.enquiry.heading} intro={desk.enquiry.intro} size="panel" />
          </div>
          <div className="min-w-0 lg:col-span-8">
            <CorporateEnquiryLoader forms={forms} errors={errors} copy={desk.enquiry} />
          </div>
        </Container>
      </section>
    </>
  );
}
