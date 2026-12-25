import Link from "next/link";
import { StatutoryNote } from "@/components/compliance/statutory-note";
import { ItemRow } from "@/components/catalogue/item-row";
import { KIND_ICON } from "@/components/catalogue/kind-switcher";
import { HomeIcon } from "@/components/home/home-icons";
import { Container } from "@/components/layout/container";
import { ARROW_LINK, ARROW_NUDGE, CHIP, CHIP_NAVY, CTA_PRIMARY, SECTION_Y, TILE_ARROW } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { SectionHeading } from "@/components/layout/section-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { ServiceIcon } from "@/components/services/service-icon";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { SectionTransition } from "@/components/ui/section-transition";
import { staggerIndex } from "@/components/ui/reveal";
import { ALL_CATALOGUE_ITEMS } from "@/data/catalogue";
import { CATALOGUE_CATEGORIES, CATALOGUE_KINDS } from "@/data/catalogue/categories";
import type { CatalogueItem, CatalogueKind } from "@/data/catalogue/types";
import { serviceHref, type ServiceKey } from "@/lib/domain/services/keys";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { HomeIconName, NavLink } from "@/lib/i18n/types";
import { buildBreadcrumbListJsonLd } from "@/lib/seo/jsonld";
import { STATIC_PATHS } from "@/lib/seo/urls";

// Body of /nri-services (docs/05 §5, docs/06 §1, PAGE_PLAN-10 §3):
//   hero with the CTA, and the IST call-back windows beside it (the first thing someone abroad asks)
//   1 documents NRIs ask for: heading and link beside a ticked list
//   2 signing abroad: the page's one Deep Heritage Navy band (#081422, blueprint grid, frosted dark
//     glass cards), entered through the reeded veil (<SectionTransition />, Light -> Dark only); it
//     leaves into section 3 with a clean direct edge

//   3 stamping in India and sending documents, side by side
//   4 the services that apply, as tiles, and the caution note
//   5 every NRI-relevant catalogue title, grouped by kind with jump links, two columns from lg

/** The services an NRI most often needs. Labels come from the static dictionary. */
const NRI_SERVICES: readonly ServiceKey[] = ["document-drafting", "affidavit", "notarise-now", "e-bond-paper"];

/** NRI-relevant titles in catalogue order: kind order, then category order, then source order. */
export function nriRelevantItems(): CatalogueItem[] {
  const categoryOrder = new Map(CATALOGUE_CATEGORIES.map((c) => [c.id, c.order]));
  const kindOrder = new Map(CATALOGUE_KINDS.map((kind, index) => [kind, index]));
  return ALL_CATALOGUE_ITEMS.map((item, index) => ({ item, index }))
    .filter(({ item }) => item.nriRelevant)
    .toSorted(
      (a, b) =>
        (kindOrder.get(a.item.kind) ?? 0) - (kindOrder.get(b.item.kind) ?? 0) ||
        (categoryOrder.get(a.item.categoryId) ?? 0) - (categoryOrder.get(b.item.categoryId) ?? 0) ||
        a.index - b.index,
    )
    .map(({ item }) => item);
}

function GuidanceCard({ icon, heading, paragraphs, id }: { icon: HomeIconName; heading: string; paragraphs: readonly string[]; id: string }) {
  return (
    <section aria-labelledby={id} className="glass-card-light flex flex-col rounded-2xl p-5 sm:p-7">
      <span className="page-icon size-12">
        <HomeIcon name={icon} className="size-7" />
      </span>
      <h2 id={id} className="mt-4 font-display text-2xl leading-tight font-semibold text-navy-900">
        {heading}
      </h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="mt-3 text-text-secondary">
          {paragraph}
        </p>
      ))}
    </section>
  );
}

export function renderNri({ lang }: { lang: Locale }) {
  const { common, nri, documents } = getDictionary(lang);
  const crumbs: NavLink[] = [
    { label: common.breadcrumbs.home, href: STATIC_PATHS.home },
    { label: nri.title, href: STATIC_PATHS.nriServices },
  ];
  const items = nriRelevantItems();
  const groups = CATALOGUE_KINDS.map((kind) => ({ kind, items: items.filter((item) => item.kind === kind) })).filter((group) => group.items.length > 0);
  const groupId = (kind: CatalogueKind) => `nri-titles-${kind}`;

  return (
    <>
      <JsonLd data={buildBreadcrumbListJsonLd(crumbs)} />
      <ScrollProgress />
      <PageHero
        breadcrumbLabel={common.breadcrumbs.label}
        crumbs={crumbs}
        title={nri.title}
        lead={nri.lead}
        aside={
          <section aria-labelledby="nri-callback" data-surface="dark" className="glass-card-dark duo-on-dark rounded-3xl p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.06]">
                <HomeIcon name="clock" className="size-7" />
              </span>
              <div className="min-w-0">
                <h2 id="nri-callback" className="font-display text-xl leading-snug font-semibold text-ink-on-dark">
                  {nri.callback.heading}
                </h2>
                <p className="mt-1.5 text-small text-slate-on-dark">{nri.callback.body}</p>
              </div>
            </div>
            <ul className="mt-5 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {nri.callback.windows.map((window) => (
                <li key={window.value} className="flex min-h-11 items-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 text-small font-semibold text-ink-on-dark tabular-nums">
                  <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-teal-on-dark" />
                  {window.label}
                </li>
              ))}
            </ul>
          </section>
        }
      >
        <Link href={nri.cta.href} className={`${CTA_PRIMARY} group w-full sm:w-auto`}>
          {nri.cta.label}
          <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
        </Link>
      </PageHero>

      {/* 1 Documents NRIs often ask for */}
      <section aria-labelledby="nri-documents" className={SECTION_Y}>
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading id="nri-documents" title={nri.documents.heading} intro={nri.documents.intro} />
            <p className="mt-5">
              <Link href={nri.documents.cta.href} className={ARROW_LINK}>
                {nri.documents.cta.label}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
            </p>
          </div>
          <ul className="reveal grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {nri.documents.items.map((entry) => (
              <li key={entry} className="glass-card-light flex gap-3 rounded-2xl p-4 text-text-secondary">
                <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-700/20 ring-inset">
                  <CheckIcon className="size-4" />
                </span>
                <span className="min-w-0">{entry}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 2 Signing a document abroad: the page's one Deep Heritage Navy band. The reeded veil joins it
          to the light section above (its dark half supplies the top space, so the top padding is
          trimmed); the exit into section 3 is a clean direct edge. */}
      <SectionTransition />
      <section aria-labelledby="nri-execution" data-surface="dark" className="page-band relative isolate overflow-clip bg-navy-950 bg-grid-architectural-dark pt-10 pb-14 md:pt-14 md:pb-20">
        <Container>
          <SectionHeading id="nri-execution" title={nri.execution.heading} intro={nri.execution.intro} tone="on-dark" />
          <ol className="reveal-stagger mt-10 grid gap-4 md:grid-cols-3">
            {nri.execution.options.map((option, index) => (
              <li key={option.title} className="glass-card-dark flex flex-col rounded-2xl p-5 sm:p-6" style={staggerIndex(index)}>
                <span aria-hidden="true" className="font-display text-4xl leading-none font-semibold text-teal-on-dark tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-display text-xl leading-snug font-semibold text-ink-on-dark">{option.title}</h3>
                <p className="mt-2 text-slate-on-dark">{option.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 3 Stamping and sending */}
      <div className={SECTION_Y}>
        <Container className="reveal-stagger grid gap-5 md:grid-cols-2">
          <GuidanceCard id="nri-stamping" icon="registration" heading={nri.stamping.heading} paragraphs={nri.stamping.paragraphs} />
          <GuidanceCard id="nri-courier" icon="delivery" heading={nri.courier.heading} paragraphs={nri.courier.paragraphs} />
        </Container>
      </div>

      {/* 4 Services that apply, and the caution */}
      <section aria-labelledby="nri-services" className={SECTION_Y}>
        <Container>
          <SectionHeading id="nri-services" title={nri.servicesHeading} />
          <ul className="reveal-stagger mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {NRI_SERVICES.map((key, index) => (
              <li key={key} className="flex" style={staggerIndex(index)}>
                <Link
                  href={serviceHref(key)}
                  className="glass-card-light group flex min-h-16 w-full items-center gap-3 rounded-2xl p-4 font-semibold text-navy-900 no-underline transition-[translate] duration-300 motion-safe:hover:-translate-y-0.5"
                >
                  <span className="page-icon size-11">
                    <ServiceIcon serviceKey={key} className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">{common.serviceLabels[key]}</span>
                  <span aria-hidden="true" className={TILE_ARROW}>
                    <ArrowRightIcon className={ARROW_NUDGE} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <StatutoryNote className="mt-8">{nri.caution}</StatutoryNote>
        </Container>
      </section>

      {/* 5 Catalogue titles, grouped by kind */}
      <section aria-labelledby="nri-catalogue" className={`${SECTION_Y} border-t border-navy-900/8`}>
        <Container>
          <SectionHeading id="nri-catalogue" title={nri.catalogue.heading} intro={nri.catalogue.intro} />
          <nav aria-label={nri.catalogue.heading} className="mt-6">
            <ul className="flex flex-wrap gap-2">
              {groups.map((group) => (
                <li key={group.kind}>
                  <a href={`#${groupId(group.kind)}`} className={`${CHIP} ${CHIP_NAVY} min-h-11 bg-white py-1.5 pr-4 pl-2 no-underline hover:ring-teal-700/30`}>
                    <HomeIcon name={KIND_ICON[group.kind]} className="size-7" />
                    {documents.kinds[group.kind].tabLabel}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-10 flex flex-col gap-12">
            {groups.map((group) => (
              <section key={group.kind} aria-labelledby={groupId(group.kind)} className="cv-auto">
                <div className="border-b border-border-subtle pb-3">
                  <h3 id={groupId(group.kind)} className="scroll-mt-24 font-display text-2xl leading-tight font-semibold text-navy-900">
                    {documents.kinds[group.kind].tabLabel}
                  </h3>
                </div>
                <ul className="mt-5 grid gap-3 lg:grid-cols-2">
                  {group.items.map((item) => (
                    <ItemRow key={item.id} item={item} dict={documents.category} headingLevel={4} stacked />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
