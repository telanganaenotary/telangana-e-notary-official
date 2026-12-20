import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink, TextBlock } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /about (docs/05 7). All copy comes from the dictionary; the "Facts you can check" list
// (moved here from the home page) is built from SITE inside src/content/en/about.ts.

export function renderAbout({ lang }: { lang: Locale }) {
  const { common, about } = getDictionary(lang);
  const sections: readonly TextBlock[] = about.sections;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: about.title, href: STATIC_PATHS.about },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{about.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{about.lead}</p>
        </header>

        {sections.map((section, index) => (
          <section key={section.heading} aria-labelledby={`about-section-${index}`} className="flex flex-col gap-3">
            <h2 id={`about-section-${index}`} className="text-h2 font-semibold text-text">
              {section.heading}
            </h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="max-w-prose text-text-secondary">
                {paragraph}
              </p>
            ))}
            {section.bullets ? (
              <ul className="ml-5 flex max-w-prose list-disc flex-col gap-1.5 text-text-secondary">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <section aria-labelledby="about-facts" className="flex flex-col gap-3">
          <h2 id="about-facts" className="text-h2 font-semibold text-text">
            {about.facts.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{about.facts.intro}</p>
          <dl className="grid max-w-3xl gap-x-6 gap-y-3 rounded-card border border-border-subtle bg-surface-alt p-5 sm:grid-cols-[minmax(0,12rem)_1fr]">
            {about.facts.items.map((item) => (
              <div key={item.label} className="contents">
                <dt className="font-semibold text-text">{item.label}</dt>
                <dd className="text-text-secondary">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div>
          <ButtonLink href={about.cta.href}>{about.cta.label}</ButtonLink>
        </div>
      </div>
    </Container>
  );
}
