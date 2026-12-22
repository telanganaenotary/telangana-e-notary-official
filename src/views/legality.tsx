import Link from "next/link";
import { StatutoryNote } from "@/components/compliance/statutory-note";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { CheckIcon, InfoIcon } from "@/components/ui/icons";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { LegalityLaw, NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /legality: the laws behind each service and how the business follows them. Static
// Server Component, all copy from src/content/en/legality.ts. The "On this page" list uses plain
// in-page anchors, so it needs no client JavaScript.

const LINK = "inline-flex min-h-11 items-center font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800";

function LawCard({ law, labels }: { law: LegalityLaw; labels: { appliesTo: string; says: string; weFollow: string } }) {
  const headingId = `law-${law.id}`;
  return (
    <li id={law.id} className="scroll-mt-24">
      <article aria-labelledby={headingId} className="flex h-full flex-col gap-4 rounded-card border border-border-subtle bg-white p-5 md:p-6">
        <header className="flex flex-col gap-1">
          <h3 id={headingId} className="text-h3 font-semibold text-text">
            {law.title}
          </h3>
          <p className="text-small text-text-secondary">
            <span className="font-semibold text-text">{labels.appliesTo}: </span>
            {law.appliesTo}
          </p>
        </header>
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          <div className="flex flex-col gap-2">
            <h4 className="font-semibold text-navy-900">{labels.says}</h4>
            <ul className="flex flex-col gap-2 text-text-secondary">
              {law.says.map((line) => (
                <li key={line} className="flex gap-2">
                  <InfoIcon className="mt-0.5 size-5 shrink-0 text-navy-900" />
                  <span className="min-w-0">{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2 rounded-control bg-teal-50 p-4">
            <h4 className="font-semibold text-teal-800">{labels.weFollow}</h4>
            <ul className="flex flex-col gap-2 text-text">
              {law.weFollow.map((line) => (
                <li key={line} className="flex gap-2">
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
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-12">
        <header className="flex flex-col gap-4">
          <h1 className="flex flex-col gap-1 text-h1 font-semibold text-text">
            <span>{legality.title}</span>
            <span className="text-h3 font-semibold text-teal-700">{legality.subtitle}</span>
          </h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{legality.lead}</p>
        </header>

        <nav aria-labelledby="legality-toc" className="rounded-card border border-border-subtle bg-surface-alt p-5">
          <h2 id="legality-toc" className="font-semibold text-text">
            {legality.tocLabel}
          </h2>
          <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {toc.map((item) => (
              <li key={item.href}>
                <a href={item.href} className={LINK}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section id={modes.id} aria-labelledby={`${modes.id}-heading`} className="flex scroll-mt-24 flex-col gap-4">
          <h2 id={`${modes.id}-heading`} className="text-h2 font-semibold text-text">
            {modes.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{modes.intro}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {[modes.online, modes.inPerson].map((group) => (
              <div key={group.title} className="flex flex-col gap-3 rounded-card border border-border-subtle bg-white p-5">
                <h3 className="text-h3 font-semibold text-text">{group.title}</h3>
                <ul className="flex flex-col gap-2 text-text-secondary">
                  {group.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <CheckIcon className="mt-0.5 size-5 shrink-0 text-teal-700" />
                      <span className="min-w-0">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id={laws.id} aria-labelledby={`${laws.id}-heading`} className="flex scroll-mt-24 flex-col gap-4">
          <h2 id={`${laws.id}-heading`} className="text-h2 font-semibold text-text">
            {laws.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{laws.intro}</p>
          <ul className="flex flex-col gap-5">
            {laws.items.map((law) => (
              <LawCard key={law.id} law={law} labels={{ appliesTo: laws.appliesToLabel, says: laws.saysLabel, weFollow: laws.weFollowLabel }} />
            ))}
          </ul>
        </section>

        <section id={remote.id} aria-labelledby={`${remote.id}-heading`} className="flex scroll-mt-24 flex-col gap-4">
          <h2 id={`${remote.id}-heading`} className="text-h2 font-semibold text-text">
            {remote.heading}
          </h2>
          {remote.paragraphs.map((paragraph) => (
            <p key={paragraph} className="max-w-prose text-text-secondary">
              {paragraph}
            </p>
          ))}
        </section>

        <StatutoryNote>{legality.caution}</StatutoryNote>

        <section aria-labelledby={`${related.id}-heading`} className="flex flex-col gap-3">
          <h2 id={`${related.id}-heading`} className="text-h2 font-semibold text-text">
            {related.heading}
          </h2>
          <ul className="flex flex-wrap gap-x-6">
            {related.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={LINK}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <ButtonLink href={legality.cta.href}>{legality.cta.label}</ButtonLink>
          <ButtonLink href={legality.secondaryCta.href} variant="secondary">
            {legality.secondaryCta.label}
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
