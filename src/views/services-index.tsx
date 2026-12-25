import Link from "next/link";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { ARROW_NUDGE, EYEBROW, H3, TILE_ARROW } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { ProcessSteps } from "@/components/services/process-steps";
import { ServiceCard } from "@/components/services/service-card";
import { ArrowRightIcon } from "@/components/ui/icons";
import { staggerIndex } from "@/components/ui/reveal";
import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { HomeIconName, NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";
import { serviceCardContent } from "./service-card-content";

// Body of /services (docs/02 §4.2, PAGE_PLAN-10 §3): a PageHero with the five-step flow (the home
// page's "How it works" copy), the 9 glass service cards with their photos in fixed order (3 / 2 / 1
// columns), then two cross-links to the document library and the MeeSeva checklists (home copy).
// /services uses the generic "Start request" cue; the home page has one cue per service.

function CrossLink({ icon, heading, body, link, accent }: { icon: HomeIconName; heading: string; body: string; link: NavLink; accent: "crimson" | "navy" }) {
  return (
    <li data-accent={accent} className="glass-card-light group relative flex gap-4 rounded-2xl p-5 transition-[translate] duration-300 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus sm:p-6 motion-safe:hover:-translate-y-0.5">
      <span className="page-icon size-12">
        <HomeIcon name={icon} className="size-7" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className={`${H3} text-navy-900`}>{heading}</h2>
        <p className="mt-1.5 text-text-secondary">{body}</p>
        <p className="mt-4 flex items-center justify-between gap-3">
          <Link href={link.href} className="font-semibold text-teal-700 no-underline after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none">
            {link.label}
          </Link>
          <span aria-hidden="true" className={TILE_ARROW}>
            <ArrowRightIcon className={ARROW_NUDGE} />
          </span>
        </p>
      </div>
    </li>
  );
}

export function renderServicesIndex({ lang, services }: { lang: Locale; services: readonly CoreServiceContent[] }) {
  const { common, servicesStatic, home } = getDictionary(lang);
  const { index } = servicesStatic;
  const byKey = new Map(services.map((service) => [service.key, service]));
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: index.title, href: STATIC_PATHS.services },
  ];
  const cards = SERVICE_KEYS.flatMap((key) => {
    const service = byKey.get(key);
    return service ? [{ key, service }] : [];
  });

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        title={index.title}
        lead={index.intro}
        aside={
          <div data-surface="dark" className="glass-card-dark duo-on-dark rounded-3xl p-5 sm:p-7">
            <p className={`${EYEBROW} text-teal-on-dark`}>{home.howItWorks.eyebrow}</p>
            <p className={`${H3} mt-2 font-display text-ink-on-dark`}>{home.howItWorks.heading}</p>
            <ProcessSteps tone="on-dark" steps={home.howItWorks.steps} className="mt-6" />
          </div>
        }
      />

      {/* The 9 glass cards with their photos (same anatomy as the home page) on the cool canvas,
          the architectural grid and the ambient glow, in fixed order (3 / 2 / 1 columns). */}
      <section aria-label={index.title} className="relative isolate overflow-hidden bg-canvas-light bg-grid-architectural">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-glow-ambient" />
        <Container className="py-12 md:py-16">
          <ul className="reveal-stagger grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ key, service }, i) => (
              <li key={key} className="flex" style={staggerIndex(i % 3)}>
                <ServiceCard
                  serviceKey={key}
                  title={service.title}
                  subLabel={servicesStatic.services[key].subLabel}
                  isActive={service.isActive}
                  pausedLabel={servicesStatic.ui.card.pausedBadge}
                  ctaLabel={servicesStatic.ui.card.cta}
                  headingLevel="h2"
                  className="w-full"
                  {...serviceCardContent(key, lang)}
                />
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <div className="border-t border-navy-900/8 bg-surface-alt py-12 md:py-16">
        <Container>
          <ul className="reveal grid gap-5 md:grid-cols-2">
            <CrossLink icon="deed" heading={home.library.heading} body={home.library.body} link={home.library.cta} accent="crimson" />
            <CrossLink icon="land-records" heading={home.meesevaHub.heading} body={home.meesevaHub.body} link={home.meesevaHub.cta} accent="navy" />
          </ul>
        </Container>
      </div>
    </>
  );
}
