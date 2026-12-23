import Link from "next/link";
import { ARROW_LINK, ARROW_NUDGE, H2 } from "@/components/home/classes";
import { DocumentFinder } from "@/components/home/document-finder";
import { AudienceShowcase } from "@/components/home/audience-showcase";
import { HomeHero } from "@/components/home/hero";
import { HomeFaq } from "@/components/home/home-faq";
import { LibraryHub, type LibraryKindLink } from "@/components/home/library-hub";
import { ProcessFlow } from "@/components/home/process-flow";
import { SealRule } from "@/components/home/seal-rule";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ServiceCard } from "@/components/services/service-card";
import { ArrowRightIcon } from "@/components/ui/icons";
import { staggerIndex } from "@/components/ui/reveal";
import { CATALOGUE_KIND_SEGMENTS } from "@/data/catalogue/categories";
import { SERVICE_ART } from "@/data/service-media";
import { SITE } from "@/data/site";
import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { buildProfessionalServiceJsonLd, buildWebSiteJsonLd } from "@/lib/seo/jsonld";

// Home page body (docs/11 Amendment A2): an editorial legal portal in six sections.
//   1 Hero: editorial split with the request-lifecycle diagram (src/components/home/hero.tsx)
//   2 Services: sticky document finder beside the 9 service cards in fixed order
//   3 How it works: "The file moves", a pinned desk where one paper lands per step (docs/11 A8)
//   4 Two audience worlds: Telangana professionals and NRIs abroad
//   5 Document library and MeeSeva checklists
//   6 FAQ split
// All copy comes from the dictionary; the cards show the CMS title and the static statutory
// sub-label. Server Components only: the page adds no client JS of its own. The trust facts live
// on /about and the full disclaimer on /legal/disclaimer (linked from the footer), so the home page
// carries no legal business name or street address (docs/11 positioning note).

export function renderHome({ lang, services }: { lang: Locale; services: readonly CoreServiceContent[] }) {
  const { home, servicesStatic, meeseva, common } = getDictionary(lang);
  const byKey = new Map(services.map((service) => [service.key, service]));
  const cards = SERVICE_KEYS.flatMap((key) => {
    const service = byKey.get(key);
    return service ? [{ key, service }] : [];
  });
  const kinds: LibraryKindLink[] = home.library.kinds.map((k) => ({
    href: `/documents/${CATALOGUE_KIND_SEGMENTS[k.kind]}`,
    icon: k.icon,
    label: k.label,
    detail: k.detail,
  }));

  return (
    <>
      <JsonLd data={[buildProfessionalServiceJsonLd(), buildWebSiteJsonLd()]} />

      <HomeHero hero={home.hero} />

      <section aria-labelledby="home-services" className="border-y border-border-subtle bg-surface-alt py-16 md:py-24">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            <div>
              <SealRule className="mb-3" />
              <h2 id="home-services" className={`${H2} text-navy-900`}>
                {home.services.heading}
              </h2>
              <p className="mt-3 max-w-prose text-text-secondary">{home.services.intro}</p>
            </div>
            <DocumentFinder finder={home.finder} />
            <p>
              <Link href={home.services.viewAll.href} className={ARROW_LINK}>
                {home.services.viewAll.label}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
            </p>
          </div>

          {/* One column below md (PAGE_PLAN-09 S1: two columns at 480–767 px crushed the text);
              the ninth card fills the last two-column row at 768–1023 px (D3). */}
          <ul className="reveal-stagger grid content-start gap-4 md:grid-cols-2 lg:col-span-8">
            {cards.map(({ key, service }, index) => {
              const last = index === cards.length - 1 && cards.length % 2 === 1;
              return (
                <li key={key} className={last ? "flex md:col-span-2 lg:col-span-1" : "flex"} style={staggerIndex(index % 2)}>
                  <ServiceCard
                    serviceKey={key}
                    title={service.title}
                    subLabel={servicesStatic.services[key].subLabel}
                    isActive={service.isActive}
                    pausedLabel={servicesStatic.ui.card.pausedBadge}
                    ctaLabel={home.services.ctas[key]}
                    art={SERVICE_ART[key]}
                    variant="paper"
                    wideAtMd={last}
                    className="w-full"
                  />
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <ProcessFlow how={home.howItWorks} />

      <AudienceShowcase audiences={home.audiences} motion={home.hero.lifecycle.motion} />

      <LibraryHub library={home.library} kinds={kinds} meesevaHub={home.meesevaHub} checklist={meeseva.checklist} />

      <HomeFaq faq={home.faq} hours={{ label: common.footer.hoursLabel, value: common.footer.hoursValue }} email={SITE.email.support} />
    </>
  );
}
