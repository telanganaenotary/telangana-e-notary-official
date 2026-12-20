import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ServiceCard } from "@/components/services/service-card";
import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /services: breadcrumbs, intro and the 8 service cards in fixed order (docs/02 4.2).

export function renderServicesIndex({ lang, services }: { lang: Locale; services: readonly CoreServiceContent[] }) {
  const { common, servicesStatic } = getDictionary(lang);
  const { index } = servicesStatic;
  const byKey = new Map(services.map((service) => [service.key, service]));
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: index.title, href: STATIC_PATHS.services },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />
      <div className="mt-6 flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{index.title}</h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{index.intro}</p>
        </header>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_KEYS.flatMap((key) => {
            const service = byKey.get(key);
            if (!service) return [];
            return [
              <li key={key} className="flex">
                <ServiceCard
                  serviceKey={key}
                  title={service.title}
                  subLabel={servicesStatic.services[key].subLabel}
                  isActive={service.isActive}
                  pausedLabel={servicesStatic.ui.card.pausedBadge}
                  ctaLabel={servicesStatic.ui.card.cta}
                  className="w-full"
                />
              </li>,
            ];
          })}
        </ul>
      </div>
    </Container>
  );
}
