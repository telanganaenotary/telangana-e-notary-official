import Link from "next/link";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { ServiceCard } from "@/components/services/service-card";
import { Accordion } from "@/components/ui/accordion";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { SERVICE_KEYS } from "@/lib/domain/services/keys";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { buildProfessionalServiceJsonLd, buildWebSiteJsonLd } from "@/lib/seo/jsonld";

// Home page body (docs/02 4.2): hero with quick actions, the 8 service cards in fixed order, how it
// works, verifiable trust facts, NRI band, document finder, FAQ and the disclaimer. All copy comes
// from the dictionary. The cards show the CMS title and the static statutory sub-label.

const SECTION = "py-12 md:py-16";

export function renderHome({ lang, services }: { lang: Locale; services: readonly CoreServiceContent[] }) {
  const { home, servicesStatic } = getDictionary(lang);
  const byKey = new Map(services.map((service) => [service.key, service]));
  const cards = SERVICE_KEYS.flatMap((key) => {
    const service = byKey.get(key);
    return service ? [{ key, service }] : [];
  });

  return (
    <>
      <JsonLd data={[buildProfessionalServiceJsonLd(), buildWebSiteJsonLd()]} />

      <section data-surface="dark" aria-labelledby="home-hero" className="bg-navy-900 text-white">
        <Container className="grid gap-8 py-12 md:py-16 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center">
          <div className="flex flex-col gap-4">
            <h1 id="home-hero" className="text-display font-extrabold">
              {home.hero.title}
            </h1>
            <p className="max-w-prose text-body-lg text-navy-100">{home.hero.subline}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <ButtonLink href={home.hero.primaryCta.href}>{home.hero.primaryCta.label}</ButtonLink>
              <ButtonLink href={home.hero.secondaryCta.href} variant="on-dark">
                {home.hero.secondaryCta.label}
              </ButtonLink>
            </div>
          </div>
          <nav aria-labelledby="home-quick-actions" className="rounded-card bg-navy-800 p-5">
            <h2 id="home-quick-actions" className="text-h3 font-bold">
              {home.hero.quickActions.heading}
            </h2>
            <ul className="mt-3 flex flex-col">
              {home.hero.quickActions.items.map((item) => (
                <li key={item.href} className="border-t border-navy-100/20 first:border-t-0">
                  <Link href={item.href} className="flex min-h-12 items-center font-semibold text-teal-300 underline-offset-4 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </section>

      <section aria-labelledby="home-services" className={SECTION}>
        <Container className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id="home-services" className="text-h2 font-bold text-text">
              {home.services.heading}
            </h2>
            <p className="max-w-prose text-text-secondary">{home.services.intro}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {cards.map(({ key, service }) => (
              <li key={key} className="flex">
                <ServiceCard
                  serviceKey={key}
                  title={service.title}
                  subLabel={servicesStatic.services[key].subLabel}
                  isActive={service.isActive}
                  pausedLabel={servicesStatic.ui.card.pausedBadge}
                  className="w-full"
                />
              </li>
            ))}
          </ul>
          <p>
            <Link href={home.services.viewAll.href} className="inline-flex min-h-11 items-center font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800">
              {home.services.viewAll.label}
            </Link>
          </p>
        </Container>
      </section>

      <section aria-labelledby="home-how" className={`${SECTION} bg-surface-alt`}>
        <Container className="flex flex-col gap-6">
          <h2 id="home-how" className="text-h2 font-bold text-text">
            {home.howItWorks.heading}
          </h2>
          <ol className="grid gap-4 md:grid-cols-5">
            {home.howItWorks.steps.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-2 rounded-card border border-border-subtle bg-white p-4">
                <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-navy-900 font-bold text-white">
                  {index + 1}
                </span>
                <h3 className="text-body font-bold text-text">{step.title}</h3>
                <p className="text-small text-text-secondary">{step.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section aria-labelledby="home-trust" className={SECTION}>
        <Container className="flex flex-col gap-4">
          <h2 id="home-trust" className="text-h2 font-bold text-text">
            {home.trust.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{home.trust.intro}</p>
          <dl className="grid max-w-4xl gap-x-6 gap-y-4 sm:grid-cols-[minmax(0,12rem)_1fr]">
            {home.trust.items.map((item) => (
              <div key={item.label} className="contents">
                <dt className="font-semibold text-text">{item.label}</dt>
                <dd className="text-text-secondary">{item.value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section aria-labelledby="home-nri" className="bg-teal-50 py-10 md:py-12">
        <Container className="flex flex-col items-start gap-4">
          <h2 id="home-nri" className="text-h2 font-bold text-text">
            {home.nriBand.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{home.nriBand.body}</p>
          <ButtonLink href={home.nriBand.cta.href} variant="secondary">
            {home.nriBand.cta.label}
          </ButtonLink>
        </Container>
      </section>

      <section aria-labelledby="home-finder" className={SECTION}>
        <Container className="flex flex-col gap-4">
          <h2 id="home-finder" className="text-h2 font-bold text-text">
            {home.finder.heading}
          </h2>
          <p className="max-w-prose text-text-secondary">{home.finder.body}</p>
          {/* A plain GET form: it opens /documents?q=..., and the catalogue search reads q in the browser. */}
          <form action={home.finder.action} method="get" role="search" className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
            <Field id="home-finder-q" label={home.finder.inputLabel} className="flex-1">
              {(control) => <TextInput {...control} type="search" name={home.finder.queryParam} autoComplete="off" enterKeyHint="search" />}
            </Field>
            <Button type="submit">{home.finder.submitLabel}</Button>
          </form>
        </Container>
      </section>

      <section aria-labelledby="home-faq" className={`${SECTION} bg-surface-alt`}>
        <Container className="flex max-w-3xl flex-col gap-4">
          <h2 id="home-faq" className="text-h2 font-bold text-text">
            {home.faq.heading}
          </h2>
          <div className="border-t border-border-subtle">
            {home.faq.items.map((item) => (
              <Accordion key={item.question} summary={item.question}>
                <p className="max-w-prose">{item.answer}</p>
              </Accordion>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="home-disclaimer" className={SECTION}>
        <Container className="flex max-w-4xl flex-col gap-3">
          <h2 id="home-disclaimer" className="text-h3 font-bold text-text">
            {home.disclaimer.heading}
          </h2>
          {home.disclaimer.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-small text-text-secondary">
              {paragraph}
            </p>
          ))}
          <p>
            <Link href={home.disclaimer.link.href} className="inline-flex min-h-11 items-center font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800">
              {home.disclaimer.link.label}
            </Link>
          </p>
        </Container>
      </section>
    </>
  );
}
