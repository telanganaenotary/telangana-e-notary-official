import Link from "next/link";
import { ARROW_NUDGE } from "@/components/home/classes";
import { DocumentFinder } from "@/components/home/document-finder";
import { AudienceShowcase } from "@/components/home/audience-showcase";
import { CorporateDeskTeaser } from "@/components/home/corporate-desk-teaser";
import { HomeHero } from "@/components/home/hero";
import { HomeFaq } from "@/components/home/home-faq";
import { HomeIcon } from "@/components/home/home-icons";
import { LibraryHub, type LibraryKindLink } from "@/components/home/library-hub";
import { ProcessFlow } from "@/components/home/process-flow";
import { ServiceStrip } from "@/components/home/service-strip";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ServiceCard } from "@/components/services/service-card";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { SectionTransition } from "@/components/ui/section-transition";
import { CATALOGUE_KIND_SEGMENTS } from "@/data/catalogue/categories";
import { HOME_FEATURED_SERVICES } from "@/data/service-media";
import { SITE } from "@/data/site";
import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import { fillTemplate } from "@/lib/i18n/fill-template";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { buildProfessionalServiceJsonLd, buildWebSiteJsonLd } from "@/lib/seo/jsonld";
import { serviceCardContent } from "./service-card-content";

// Home page body (docs/11 Amendment A2): an editorial legal portal in six sections.
//   1 Hero: editorial split with the request-lifecycle diagram (src/components/home/hero.tsx)
//   2 Services: document finder beside the 4 featured glass service cards and a link to all 9
//   3 How it works: "The file moves", a pinned desk where one paper lands per step (docs/11 A8)
//   4 Two audience worlds: Telangana professionals and NRIs abroad
//   4b All 9 services: a compact dark band of gliding glass capsules (service-strip.tsx)
//   5 Document library and MeeSeva checklists
//   6 FAQ split
// All copy comes from the dictionary; the cards show the CMS title and the static statutory
// sub-label. Server Components only: the page adds no client JS of its own beyond the islands
// inside its sections (the strip's Pause/Play toggle is one). The trust facts live
// on /about and the full disclaimer on /legal/disclaimer (linked from the footer), so the home page
// carries no legal business name or street address (docs/11 positioning note).
//
// Seams (src/components/ui/section-transition.tsx, permanent rule): the Light -> Dark reeded veil
// sits above every dark (#081422) section that follows a light (#F4F6FA) one. On the home page that
// is twice: Services -> "How it works", and Who we work with -> the All 9 services capsule strip.
// Every other seam is a clean, direct edge with balanced section padding: Hero -> Services, How it
// works -> Who we work with, the strip's quiet 1 px bottom hairline into the library, and
// FAQ -> Footer. Never add a transition above the footer or on a Dark -> Light exit.

/** Stagger for the 4 featured service cards (ms), in card order. */
const CARD_REVEAL_DELAYS_MS = [80, 140, 200, 260] as const;

export function renderHome({ lang, services }: { lang: Locale; services: readonly CoreServiceContent[] }) {
  const { home, servicesStatic, meeseva, common, corporateDesk } = getDictionary(lang);
  const byKey = new Map(services.map((service) => [service.key, service]));
  const featured = HOME_FEATURED_SERVICES.flatMap((key) => {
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

      {/* Services handled end-to-end (Stitch project "Hero Services Section Redesign", 2026-12):
          a cool canvas with a 1 px architectural grid, a 5-column left rail (eyebrow, heading,
          intro, document finder) and a 7-column stage (the 4 featured glass cards in a 2 x 2 grid
          over the ambient teal/crimson glow, then a summary bar linking to all 9 on /services).
          Stacks to one column below lg; the cards pair up from md. Server Components only. */}
      <section aria-labelledby="home-services" className="relative isolate overflow-x-clip bg-canvas-light py-20 sm:py-24 lg:py-28">
        {/* The 48 px architectural grid on its own layer, faded in from the top (seam-fade-t), so its
            lines emerge from the canvas instead of starting on a hard row under the hero. */}
        <div aria-hidden="true" className="seam-fade-y pointer-events-none absolute inset-0 -z-10 bg-grid-architectural" />
        {/* Teal (top right) and crimson (bottom right) washes behind the card stage. Full-bleed, so the
            gradients never end on a visible box edge. They fade out at both edges (seam-fade-y), so the
            hero above and the veil below meet a plain canvas. */}
        <div aria-hidden="true" className="seam-fade-y pointer-events-none absolute inset-0 -z-10 bg-glow-ambient" />
        <Container className="grid items-start gap-12 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-12">
          <ScrollReveal className="flex flex-col gap-10 lg:col-span-5 lg:gap-12">
            <div className="flex flex-col items-start gap-5">
              <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-brand-navy uppercase">
                <span aria-hidden="true" className="block h-3.5 w-0.5 bg-brand-crimson" />
                {home.services.eyebrow}
              </p>
              <h2 id="home-services" className="text-h2 font-semibold text-brand-navy">
                {home.services.heading} <em className="text-brand-crimson italic">{home.services.headingHighlight}</em>
              </h2>
              <p className="max-w-[54ch] leading-relaxed text-pretty text-brand-navy-muted">{home.services.intro}</p>
            </div>
            <DocumentFinder finder={home.finder} />
          </ScrollReveal>

          <div className="relative flex flex-col gap-6 lg:col-span-7 lg:gap-8">
            <ul className="grid gap-6 md:grid-cols-2 lg:gap-8">
              {featured.map(({ key, service }, index) => (
                <li key={key} className="flex">
                  {/* Forward-only stagger: 80, 140, 200 and 260 ms. */}
                  <ScrollReveal delayMs={CARD_REVEAL_DELAYS_MS[index] ?? 0} className="flex w-full">
                    <ServiceCard
                      serviceKey={key}
                      title={service.title}
                      subLabel={servicesStatic.services[key].subLabel}
                      isActive={service.isActive}
                      pausedLabel={servicesStatic.ui.card.pausedBadge}
                      ctaLabel={home.services.ctas[key]}
                      featured={index === 0}
                      className="w-full"
                      {...serviceCardContent(key, lang)}
                    />
                  </ScrollReveal>
                </li>
              ))}
            </ul>

            <ScrollReveal delayMs={160}>
              <div className="glass-card-light flex flex-wrap items-center justify-between gap-4 rounded-card px-6 py-5 lg:px-7">
                <p className="flex min-w-0 flex-1 basis-64 items-center gap-3 text-small text-brand-navy-muted tabular-nums">
                  <span aria-hidden="true" className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-navy-900/10 bg-white/90 text-brand-navy">
                    <HomeIcon name="delivery" className="size-5" />
                  </span>
                  <span>{fillTemplate(home.services.summary, { shown: featured.length, total: SERVICE_KEYS.length })}</span>
                </p>
                <Link
                  href={home.services.viewAll.href}
                  className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-navy px-5 text-small font-semibold text-white no-underline shadow-md shadow-navy-900/15 transition-colors hover:bg-brand-navy-slate active:bg-brand-navy-dark max-sm:w-full"
                >
                  {home.services.viewAll.label}
                  <ArrowRightIcon className={ARROW_NUDGE} />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </Container>
      </section>

      <CorporateDeskTeaser teaser={corporateDesk.teaser} />

      <SectionTransition />

      <ProcessFlow how={home.howItWorks} />

      <AudienceShowcase audiences={home.audiences} motion={home.hero.lifecycle.motion} />

      <SectionTransition />

      <ServiceStrip strip={home.serviceStrip} services={services} />

      <LibraryHub library={home.library} kinds={kinds} meesevaHub={home.meesevaHub} checklist={meeseva.checklist} />

      <HomeFaq faq={home.faq} hours={{ label: common.footer.hoursLabel, value: common.footer.hoursValue }} email={SITE.email.support} />
    </>
  );
}
