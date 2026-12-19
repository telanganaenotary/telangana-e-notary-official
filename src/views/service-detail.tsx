import { NotarisationNotice } from "@/components/compliance/notarisation-notice";
import { StatutoryNote } from "@/components/compliance/statutory-note";
import { ServiceFormLoader } from "@/components/forms/service-form-loader";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { FeeGuidance } from "@/components/services/fee-guidance";
import { PausedNotice } from "@/components/services/paused-notice";
import { RequiredProofs } from "@/components/services/required-proofs";
import { ServiceDescription } from "@/components/services/service-description";
import { ServiceFaq } from "@/components/services/service-faq";
import { ServiceHero } from "@/components/services/service-hero";
import { SITE } from "@/data/site";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import type { ServiceKey } from "@/lib/domain/services/keys";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink, ServicesStaticDictionary } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd, buildServiceJsonLd } from "@/lib/seo/jsonld";
import { servicePath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /services/[slug] (docs/02 4.3): breadcrumbs, H1 block, the statutory note, then a 7/5
// split (description, proofs and FAQs beside a sticky fee panel), then the enquiry form at #request.
// A paused service keeps its page (HTTP 200, indexable) and shows PausedNotice instead of the form.

/** Services whose page carries the in-person notarisation notice (docs/05 2.1, Notaries Act 1952). */
const NOTARISATION_NOTICE_SERVICES: readonly ServiceKey[] = ["notarise-now", "affidavit"];

/**
 * The statutory note for a service. An authorised MeeSeva centre swaps the first sentence of the
 * MeeSeva note for the authorised-centre sentence (docs/05 2.3). Until SITE.meesevaAuthorisedCentreId
 * is set, the note is used as written.
 */
export function statutoryNoteFor(key: ServiceKey, dict: ServicesStaticDictionary, centreId: string | null = SITE.meesevaAuthorisedCentreId): string {
  const note = dict.services[key].statutoryNote;
  if (key !== "meeseva-application" || !centreId) return note;
  const rest = note.replace(/^[^.]*\.\s*/, "");
  return `${fillTemplate(dict.meesevaAuthorisedSentence, { centreId })} ${rest}`.trim();
}

export function renderServiceDetail({ lang, service }: { lang: Locale; service: CoreServiceContent }) {
  const { common, forms, errors, servicesStatic, meeseva } = getDictionary(lang);
  const { ui } = servicesStatic;
  const key = service.key;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: servicesStatic.index.title, href: STATIC_PATHS.services },
    { label: service.title, href: servicePath(key) },
  ];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={[buildServiceJsonLd({ name: service.title, description: service.shortDescription, path: servicePath(key) }), buildBreadcrumbListJsonLd(crumbs)]} />
      <Breadcrumbs label={common.breadcrumbs.label} items={crumbs} />

      <div className="mt-6 flex flex-col gap-6">
        <ServiceHero
          title={service.title}
          description={service.shortDescription}
          turnaround={service.turnaround.label}
          turnaroundLabel={ui.hero.turnaroundLabel}
          ctaLabel={ui.hero.cta}
          showCta={service.isActive}
        />
        <StatutoryNote>{statutoryNoteFor(key, servicesStatic)}</StatutoryNote>
        {NOTARISATION_NOTICE_SERVICES.includes(key) ? <NotarisationNotice text={forms.notarise.inPersonNote} /> : null}

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* On mobile the fee panel stacks under the H1 block; on lg it sits in the right 5 columns. */}
          <aside aria-label={ui.fees.heading} className="rounded-card border border-border-subtle bg-surface-alt p-5 lg:sticky lg:top-24 lg:col-span-5 lg:col-start-8 lg:row-start-1">
            <FeeGuidance lines={service.feeGuidance} {...(service.feeNote ? { serviceNote: service.feeNote } : {})} feeNote={servicesStatic.feeNote} dict={ui.fees} locale={lang} />
          </aside>
          <div className="flex min-w-0 flex-col gap-8 lg:col-span-7 lg:col-start-1 lg:row-start-1">
            <ServiceDescription value={service.description} />
            <RequiredProofs proofs={service.requiredProofs} reminder={servicesStatic.proofsReminder} dict={ui.proofs} />
            <ServiceFaq faqs={service.faqs} heading={ui.faqHeading} />
          </div>
        </div>

        {service.isActive ? (
          <ServiceFormLoader
            service={key}
            forms={forms}
            errors={errors}
            servicesStatic={{ bciGate: servicesStatic.bciGate, eBondDeclaration: servicesStatic.eBondDeclaration }}
            meeseva={meeseva.checklist}
            backHref={STATIC_PATHS.services}
          />
        ) : (
          <div id="request" className="scroll-mt-24">
            <PausedNotice {...(service.pausedMessage ? { message: service.pausedMessage } : {})} dict={ui.paused} />
          </div>
        )}
      </div>
    </Container>
  );
}
