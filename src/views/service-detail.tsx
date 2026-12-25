import { NotarisationNotice } from "@/components/compliance/notarisation-notice";
import { StatutoryNote } from "@/components/compliance/statutory-note";
import { ServiceFormLoader } from "@/components/forms/service-form-loader";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { ARROW_NUDGE, CTA_PRIMARY, EYEBROW } from "@/components/layout/page-classes";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { FeeGuidance } from "@/components/services/fee-guidance";
import { PausedNotice } from "@/components/services/paused-notice";
import { ProcessSteps } from "@/components/services/process-steps";
import { RequestActionBar } from "@/components/services/request-action-bar";
import { RequiredProofs } from "@/components/services/required-proofs";
import { ServiceDescription } from "@/components/services/service-description";
import { ServiceFaq } from "@/components/services/service-faq";
import { ServiceHero } from "@/components/services/service-hero";
import { ArrowRightIcon } from "@/components/ui/icons";
import { SERVICE_ART } from "@/data/service-media";
import { SITE } from "@/data/site";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import type { ServiceKey } from "@/lib/domain/services/keys";
import { fillTemplate } from "@/lib/forms/helpers";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { NavLink, ServicesStaticDictionary } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd, buildServiceJsonLd } from "@/lib/seo/jsonld";
import { servicePath, STATIC_PATHS } from "@/lib/seo/urls";

// Body of /services/[slug] (docs/02 §4.3, PAGE_PLAN-10 §3):
//   1 ServiceHero: H1, description, turnaround and the call-back CTA, with the service art from lg.
//   2 The statutory note(s) as margin notes, then a 7/5 split: description, the numbered proofs
//     ledger and the FAQ cards beside the fee memo (sticky on screens at least 50 rem tall, so a tall
//     panel is never cut off). Below lg the fee memo stacks right under the notes (docs/02 §4.3).
//   3 The request band at #request: the five steps and the support hours beside the form card.
// A CSS-only action bar follows the reader on phones until the form comes into view. A paused
// service keeps its page (HTTP 200, indexable) and shows PausedNotice instead of the form, with no
// call-back links.

/** Services whose page carries the in-person notarisation notice (docs/05 §2.1, Notaries Act 1952). */
const NOTARISATION_NOTICE_SERVICES: readonly ServiceKey[] = ["notarise-now", "affidavit"];

/**
 * The statutory note for a service. An authorised MeeSeva centre swaps the first sentence of the
 * MeeSeva note for the authorised-centre sentence (docs/05 §2.3). Until SITE.meesevaAuthorisedCentreId
 * is set, the note is used as written.
 */
export function statutoryNoteFor(key: ServiceKey, dict: ServicesStaticDictionary, centreId: string | null = SITE.meesevaAuthorisedCentreId): string {
  const note = dict.services[key].statutoryNote;
  if (key !== "meeseva-application" || !centreId) return note;
  const rest = note.replace(/^[^.]*\.\s*/, "");
  return `${fillTemplate(dict.meesevaAuthorisedSentence, { centreId })} ${rest}`.trim();
}

export function renderServiceDetail({ lang, service }: { lang: Locale; service: CoreServiceContent }) {
  const { common, forms, errors, servicesStatic, meeseva, home } = getDictionary(lang);
  const { ui } = servicesStatic;
  const key = service.key;
  const active = service.isActive;
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: servicesStatic.index.title, href: STATIC_PATHS.services },
    { label: service.title, href: servicePath(key) },
  ];

  return (
    <div className="action-scope">
      <JsonLd data={[buildServiceJsonLd({ name: service.title, description: service.shortDescription, path: servicePath(key) }), buildBreadcrumbListJsonLd(crumbs)]} />
      <ScrollProgress />

      <ServiceHero
        title={service.title}
        description={service.shortDescription}
        turnaround={service.turnaround.label}
        turnaroundLabel={ui.hero.turnaroundLabel}
        ctaLabel={ui.hero.cta}
        showCta={active}
        serviceKey={key}
        art={SERVICE_ART[key]}
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
      />

      <Container className="py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-12">
          <div data-accent="crimson" className="glass-card-light flex flex-col gap-3 rounded-2xl p-4 sm:p-5 lg:col-span-7">
            <StatutoryNote>{statutoryNoteFor(key, servicesStatic)}</StatutoryNote>
            {NOTARISATION_NOTICE_SERVICES.includes(key) ? <NotarisationNotice text={forms.notarise.inPersonNote} /> : null}
          </div>

          <aside
            aria-label={ui.fees.heading}
            className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start lg:[@media(min-height:50rem)]:sticky lg:[@media(min-height:50rem)]:top-24"
          >
            <div data-accent="crimson" className="glass-card-light overflow-hidden rounded-3xl">
              <div className="p-5 sm:p-7">
                <FeeGuidance lines={service.feeGuidance} {...(service.feeNote ? { serviceNote: service.feeNote } : {})} feeNote={servicesStatic.feeNote} dict={ui.fees} locale={lang} />
              </div>
              {active ? (
                <div className="border-t border-border-subtle bg-surface-alt px-5 py-4 sm:px-7">
                  <a href="#request" className={`${CTA_PRIMARY} group w-full`}>
                    {ui.hero.cta}
                    <ArrowRightIcon className={ARROW_NUDGE} />
                  </a>
                </div>
              ) : null}
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-14 lg:col-span-7 lg:row-start-2">
            <ServiceDescription value={service.description} />
            <RequiredProofs proofs={service.requiredProofs} reminder={servicesStatic.proofsReminder} dict={ui.proofs} />
            <ServiceFaq faqs={service.faqs} heading={ui.faqHeading} />
          </div>
        </div>
      </Container>

      {active ? <RequestActionBar label={ui.hero.cta} /> : null}

      <section aria-labelledby="request-heading" className="action-target border-t border-navy-900/8 bg-surface-alt py-14 md:py-20">
        {/* DOM order heading, form, steps: phones meet the form right after the heading; from lg the
            steps and hours sit under the heading, sticky beside the form. */}
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-8">
          <SectionHeading id="request-heading" title={forms.common.requestHeading} className="lg:col-span-4 lg:row-start-1" />

          <div className="min-w-0 lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
            <div data-accent="navy" className="glass-card-light rounded-3xl p-5 sm:p-8 lg:p-10">
              {active ? (
                <ServiceFormLoader
                  service={key}
                  forms={forms}
                  errors={errors}
                  servicesStatic={{ bciGate: servicesStatic.bciGate, eBondDeclaration: servicesStatic.eBondDeclaration }}
                  meeseva={meeseva.checklist}
                  backHref={STATIC_PATHS.services}
                  labelledBy="request-heading"
                />
              ) : (
                <div id="request" className="scroll-mt-24">
                  <PausedNotice {...(service.pausedMessage ? { message: service.pausedMessage } : {})} dict={ui.paused} />
                </div>
              )}
            </div>
          </div>

          <div className="glass-card-light flex flex-col gap-8 rounded-3xl p-5 sm:p-7 lg:sticky lg:top-24 lg:col-span-4 lg:row-start-2 lg:self-start">
            <div>
              <p className={`${EYEBROW} text-text-muted`}>{home.howItWorks.eyebrow}</p>
              <ProcessSteps steps={home.howItWorks.steps} className="mt-4" />
            </div>
            {/* One plain div per dt/dd pair (the only wrapper a dl allows); the decorative icon sits
                inside the dt, pinned in the row's left gutter. */}
            <dl className="flex flex-col gap-4 border-t border-border-subtle pt-6">
              <div className="relative pl-9">
                <dt className={`${EYEBROW} text-text-muted`}>
                  <HomeIcon name="clock" className="absolute top-0.5 left-0 size-6" />
                  {common.footer.hoursLabel}
                </dt>
                <dd className="mt-0.5 font-semibold text-navy-900">{common.footer.hoursValue}</dd>
              </div>
              <div className="relative min-w-0 pl-9">
                <dt className={`${EYEBROW} text-text-muted`}>
                  <HomeIcon name="mail" className="absolute top-0.5 left-0 size-6" />
                  {common.footer.emailLabel}
                </dt>
                <dd className="mt-0.5">
                  <a
                    href={`mailto:${SITE.email.support}`}
                    className="-my-3 inline-block py-3 font-semibold [overflow-wrap:anywhere] text-teal-700 underline underline-offset-4 hover:text-teal-800"
                  >
                    {SITE.email.support}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </Container>
      </section>
    </div>
  );
}
