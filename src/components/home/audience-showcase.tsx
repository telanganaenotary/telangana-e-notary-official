import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { HOME_PHOTOS } from "@/data/home-media";
import type { HomeDictionary } from "@/lib/i18n/types";
import { H3 } from "./classes";
import { MeridianScene, StationeryScene } from "./editorial-scenes";
import { splitTitle } from "./hero";
import { HomeIcon } from "./home-icons";
import { MediaFrame } from "./media-frame";
import { SceneLoop } from "./scene-loop";

// Who we work with, section 4 (docs/11 Amendment A2; Stitch project "Hero Services Section
// Redesign", screen "Who We Work With", 2026-12). A daylight / midnight diptych on the light
// architectural canvas (canvas-light, 48 px grid, a teal wash top left and a crimson wash bottom
// right behind the cards, home.css `.aud-washes`). Two equal-height cards from lg, one column below.
//
// Left, "Hyderabad & across Telangana": light frosted glass with the 2 px crimson top edge of the
// featured service card. Its inset stage is the stationery scene with two frosted chips (a teal
// call-back dot that breathes while the card is hovered or focused, and the Speed Post chip) and a
// diagonal sheen on hover. CSS only: this card ships no JS.
// Right, "NRIs living abroad": a deep navy pavilion (blueprint grid, white specular rim, crimson
// glow bottom right). Its inset stage is a recessed dark glass viewport holding the live globe in
// the SceneLoop island, the only client JS here, which owns the Pause/Play toggle. The "Worldwide"
// and "Hyderabad · IST" pills are smoky glass over the globe.
// Both stages are MediaFrames, so a photo set in src/data/home-media.ts replaces the scene. Every
// stage layer is decorative (aria-hidden): the card copy carries the same facts.

type Audiences = HomeDictionary["audiences"];

/** Small tick in the point rings (decorative). */
function Tick() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-3.5 fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m4 8.5 2.6 2.6L12 5.4" />
    </svg>
  );
}

const RING = {
  // teal-dark on teal-light: 5.25:1 (the tick is a 3:1 graphic either way)
  light: "border border-brand-teal-dark/25 bg-brand-teal-light/90 text-brand-teal-dark",
  // teal-300 on its teal/15 tint over navy-dark: well above 3:1
  dark: "border border-teal-300/45 bg-brand-teal/15 text-teal-300",
} as const;

function Points({ points, tone }: { points: readonly string[]; tone: "light" | "dark" }) {
  return (
    <ul className="mt-6 flex flex-col gap-3.5">
      {points.map((point) => (
        <li key={point} className={`flex items-start gap-3 ${tone === "dark" ? "text-ink-on-dark" : "text-brand-navy-muted"}`}>
          <span className={`mt-px inline-flex size-6 shrink-0 items-center justify-center rounded-full ${RING[tone]}`}>
            <Tick />
          </span>
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

/** 2 x 14 px crimson bar and the tracked uppercase eyebrow. */
function Eyebrow({ children, tone }: { children: string; tone: "light" | "dark" }) {
  return (
    <p className={`inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest uppercase ${tone === "dark" ? "text-ink-on-dark" : "text-brand-navy"}`}>
      <span aria-hidden="true" className="block h-3.5 w-0.5 shrink-0 bg-brand-crimson" />
      {children}
    </p>
  );
}

/** Heading in two lines: the statement, then its italic crimson tail. Reads as one sentence. */
function Heading({ text, highlight, tone }: { text: string; highlight: string; tone: "light" | "dark" }) {
  const [before, tail, after] = splitTitle(text, highlight);
  return (
    <h3 className={`${H3} mt-4 ${tone === "dark" ? "text-ink-on-dark" : "text-brand-navy"}`}>
      <span className="block">{before}</span>
      {tail ? <em className={`block italic ${tone === "dark" ? "text-crimson-on-dark" : "text-brand-crimson"}`}>{tail}</em> : null}
      {after}
    </h3>
  );
}

/** White action on the navy card: the primary button's shape, navy label, a 2 px lift on hover. */
const CTA_WHITE =
  "group inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-control bg-white px-5 font-sans text-body font-semibold text-brand-navy no-underline shadow-md shadow-navy-950/30 transition-[background-color,translate,box-shadow] duration-200 hover:bg-navy-50 hover:shadow-lg active:bg-navy-50 motion-safe:hover:-translate-y-0.5";

const ARROW = "size-5 shrink-0 transition-transform duration-300 motion-safe:group-hover:translate-x-1";

const PILL = "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap text-white";

/** "Hyderabad · IST": the destination pill, with a crimson beacon dot and the zone in mono. */
function OriginPill({ origin, zone, className }: { origin: string; zone: string; className: string }) {
  return (
    <span aria-hidden="true" className={`aud-smoke aud-smoke-lit absolute z-10 ${PILL} ${className}`}>
      <span className="size-2 shrink-0 rounded-full bg-seal-bright ring-2 ring-seal/30" />
      {origin}
      <span className="text-white/70">&middot;</span>
      <span className="font-mono tracking-wide">{zone}</span>
    </span>
  );
}

export function AudienceShowcase({ audiences, motion }: { audiences: Audiences; motion: { pause: string; play: string } }) {
  const { professionals: pro, nri } = audiences;
  const { origin, zone, worldwide, cities } = nri.sceneLabels;
  return (
    <section aria-labelledby="home-audiences" className="home-cv home-cv-audiences relative isolate overflow-hidden bg-canvas-light bg-grid-architectural py-20 sm:py-24 lg:py-28">
      <div aria-hidden="true" className="aud-washes seam-fade-t pointer-events-none absolute inset-0 -z-10" />
      <Container>
        <h2 id="home-audiences" className="sr-only">
          {audiences.heading}
        </h2>
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Daylight card */}
          <ScrollReveal className="flex min-w-0">
            <article data-accent="crimson" className="aud-day glass-card-light flex w-full min-w-0 flex-col rounded-3xl p-6 sm:p-7 lg:p-8">
              <MediaFrame
                photo={HOME_PHOTOS.deskSigning}
                alt={pro.photoAlt}
                className="h-58 rounded-xl border border-navy-900/8"
                overlay={
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
                    <span className="aud-sheen" />
                    <span className="absolute top-3 left-3 size-6 rounded-tl-md border-t-2 border-l-2 border-brand-crimson" />
                    <Badge tone="glass" className="aud-chip absolute top-3 right-3 gap-2">
                      <span className="aud-breath" />
                      {pro.stageBadges.callback}
                    </Badge>
                    <Badge tone="glass" className="aud-chip absolute right-3 bottom-3 gap-1.5">
                      <HomeIcon name="delivery" className="size-4" />
                      {pro.stageBadges.delivery}
                    </Badge>
                  </div>
                }
              >
                <StationeryScene />
              </MediaFrame>
              <div className="flex flex-1 flex-col px-1 pt-7 sm:px-2 lg:pt-8">
                <Eyebrow tone="light">{pro.eyebrow}</Eyebrow>
                <Heading text={pro.heading} highlight={pro.headingHighlight} tone="light" />
                <p className="mt-4 max-w-[54ch] leading-relaxed text-pretty text-brand-navy-muted">{pro.body}</p>
                <Points points={pro.points} tone="light" />
                <div className="mt-auto pt-8">
                  <ButtonLink href={pro.cta.href} className="group">
                    {pro.cta.label}
                    <ArrowRightIcon className={ARROW} />
                  </ButtonLink>
                </div>
              </div>
            </article>
          </ScrollReveal>

          {/* Midnight card */}
          <ScrollReveal delayMs={120} className="flex min-w-0">
            <article
              data-surface="dark"
              className="aud-night duo-on-dark relative isolate flex w-full min-w-0 flex-col overflow-hidden rounded-3xl bg-brand-navy-dark bg-grid-architectural-dark p-6 sm:p-7 lg:p-8"
            >
              <div aria-hidden="true" className="aud-night-glow pointer-events-none absolute inset-0 -z-10" />
              <MediaFrame photo={HOME_PHOTOS.nriConsultation} alt={nri.photoAlt} surface="glass-card-dark" className="aud-pit h-58 rounded-xl">
                <SceneLoop labels={motion}>
                  {/* The globe's own box: the 16:9 scene fitted to the 232 px stage (412 px wide at
                      most), centred, so the beacon and its pill stay together at every width. */}
                  <div className="absolute top-1/2 left-1/2 aspect-video w-[min(100%,412px)] -translate-x-1/2 -translate-y-1/2">
                    <MeridianScene cities={cities} />
                    {/* From sm: just below the beacon (73.33 %, 55.56 %), clear of the Pause button. */}
                    <OriginPill origin={origin} zone={zone} className="top-[calc(55.56%+26px)] right-[calc(26.67%-30px)] max-sm:hidden" />
                  </div>
                  <span aria-hidden="true" className={`aud-smoke absolute top-3 left-3 z-10 ${PILL}`}>
                    <HomeIcon name="globe" className="size-4" />
                    {worldwide}
                  </span>
                  {/* Phones: the globe is small, so the pill sits in the bottom band beside the toggle. */}
                  <OriginPill origin={origin} zone={zone} className="right-[4.25rem] bottom-[1.375rem] sm:hidden" />
                </SceneLoop>
              </MediaFrame>
              <div className="flex flex-1 flex-col px-1 pt-7 sm:px-2 lg:pt-8">
                <Eyebrow tone="dark">{nri.eyebrow}</Eyebrow>
                <Heading text={nri.heading} highlight={nri.headingHighlight} tone="dark" />
                <p className="mt-4 max-w-[54ch] leading-relaxed text-pretty text-slate-on-dark">{nri.body}</p>
                <Points points={nri.points} tone="dark" />
                <div className="mt-auto pt-8">
                  <Link href={nri.cta.href} className={CTA_WHITE}>
                    {nri.cta.label}
                    <ArrowRightIcon className={ARROW} />
                  </Link>
                </div>
              </div>
            </article>
          </ScrollReveal>
        </div>
      </Container>
    </section>
  );
}
