import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ActionLink } from "@/components/ui/action-link";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { DOCUMENT_REEL } from "@/data/home-media";
import type { HomeDictionary, MeeSevaDictionary } from "@/lib/i18n/types";
import { ARROW_NUDGE, EYEBROW, H3 } from "./classes";
import { DocumentReelPlayer } from "./document-reel-player";
import { splitTitle } from "./hero";
import { HomeIcon } from "./home-icons";

// Document library and MeeSeva hub, section 5 (docs/11 Amendment A2; Stitch project "Hero Services
// Section Redesign", screen "Document Library & MeeSeva", 2026-12). Two frosted glass cards on the
// light architectural canvas (canvas-light, 48 px grid, a teal wash top left and a crimson wash
// bottom right, home.css `.aud-washes`): a 7/5 split of equal height from lg, one column below.
//
// Left, the document library: glass-card-light with the 2 px crimson top edge. Its inset stage is
// the document-preparation reel (DocumentReelPlayer, the only client JS here: three clips looped
// with a crossfade, a smoky status pill, clip bars and the Pause/Play toggle). Then the eyebrow,
// the heading with its italic crimson tail, the body and the four catalogue kinds as linked tiles
// (label and a short detail; the home page shows no counts, owner decision 2026-12-23).
// Right, MeeSeva guidance: glass-card-light with a 2 px navy top edge and a warm alabaster wash, a
// mini diagram of the checklist answers (decorative mock-up, aria-hidden, using the real checklist
// labels), links to four departments and a full-width navy call to action.

export interface LibraryKindLink {
  href: string;
  icon: HomeDictionary["library"]["kinds"][number]["icon"];
  label: string;
  detail: string;
}

interface LibraryHubProps {
  library: HomeDictionary["library"];
  kinds: readonly LibraryKindLink[];
  meesevaHub: HomeDictionary["meesevaHub"];
  checklist: MeeSevaDictionary["checklist"];
}

/** 2 x 14 px crimson bar and the tracked uppercase eyebrow. */
function Eyebrow({ children }: { children: string }) {
  return (
    <p className={`inline-flex items-center gap-2.5 ${EYEBROW} text-brand-navy`}>
      <span aria-hidden="true" className="block h-3.5 w-0.5 shrink-0 bg-brand-crimson" />
      {children}
    </p>
  );
}

/** Card heading: the statement, then its italic crimson tail. Reads as one sentence. */
function Heading({ id, text, highlight }: { id: string; text: string; highlight: string }) {
  const [before, tail, after] = splitTitle(text, highlight);
  return (
    <h2 id={id} className={`${H3} mt-4 text-balance text-brand-navy`}>
      {before}
      {tail ? <em className="text-brand-crimson italic">{tail}</em> : null}
      {after}
    </h2>
  );
}

const SUB_EYEBROW = `${EYEBROW} text-text-muted`;

/** Small answer pill in the checklist mock-up. */
const PILL = "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold";
const PILL_IDLE = `${PILL} border border-navy-900/15 bg-white text-brand-navy`;

function ChecklistDemo({ demo, checklist }: { demo: HomeDictionary["meesevaHub"]["demo"]; checklist: MeeSevaDictionary["checklist"] }) {
  return (
    <div aria-hidden="true" className="mt-8">
      <p className={SUB_EYEBROW}>{demo.caption}</p>
      <div className="mt-3 overflow-hidden rounded-xl border border-navy-900/10 bg-white/95 shadow-glass-light">
        <div className="flex items-center justify-between gap-3 border-b border-navy-900/7 px-4 py-3">
          <span className="flex items-center gap-2.5">
            <span className="dl-icon flex size-8 shrink-0 items-center justify-center rounded-lg">
              <HomeIcon name="handling" className="size-5" />
            </span>
            <span className="text-small font-semibold text-brand-navy">{checklist.heading}</span>
          </span>
          {/* One segment per answer: teal for "I have it", navy for "Need help". */}
          <span className="flex gap-1">
            {demo.items.map((item) => (
              <span key={item.label} className={`h-1.5 w-7 rounded-full ${item.answer === "have" ? "bg-brand-teal-dark" : "bg-brand-navy"}`} />
            ))}
          </span>
        </div>
        <ul className="px-4">
          {demo.items.map((item) => {
            const have = item.answer === "have";
            return (
              <li key={item.label} className="flex flex-col gap-2 border-b border-navy-900/7 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-small font-semibold text-brand-navy">{item.label}</span>
                <span className="flex shrink-0 gap-1.5">
                  <span className={have ? `${PILL} bg-brand-teal-dark text-white` : PILL_IDLE}>
                    {have ? <CheckIcon className="size-3.5" /> : null}
                    {checklist.have}
                  </span>
                  <span className={have ? PILL_IDLE : `${PILL} bg-brand-navy text-white`}>{checklist.needHelp}</span>
                </span>
              </li>
            );
          })}
        </ul>
        {/* The "Need help" answer leads to a call back: the navy strip continues the navy button. */}
        <div className="duo-on-dark flex items-center gap-2.5 bg-brand-navy-dark px-4 py-2.5 text-xs font-semibold text-white">
          <HomeIcon name="callback" className="size-5" />
          {demo.helpNote}
        </div>
      </div>
    </div>
  );
}

export function LibraryHub({ library, kinds, meesevaHub, checklist }: LibraryHubProps) {
  return (
    <section aria-labelledby="home-library" className="home-cv home-cv-library relative isolate overflow-hidden bg-canvas-light bg-grid-architectural py-20 sm:py-24 lg:py-28">
      <div aria-hidden="true" className="aud-washes pointer-events-none absolute inset-0 -z-10" />
      <Container className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <ScrollReveal className="flex min-w-0 lg:col-span-7">
          <article data-accent="crimson" className="glass-card-light flex w-full min-w-0 flex-col rounded-3xl p-6 sm:p-7 lg:p-8">
            {/* The document-preparation reel, inset in the card padding. */}
            <div className="dl-stage relative isolate h-[190px] overflow-hidden rounded-xl sm:h-[225px] lg:h-[236px]">
              <DocumentReelPlayer clips={DOCUMENT_REEL} labels={{ pause: library.reel.pause, play: library.reel.play }}>
                <span aria-hidden="true" className="dl-smoke absolute top-3 left-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap text-white sm:top-4 sm:left-4">
                  <span className="size-2 shrink-0 rounded-full bg-teal-300 ring-2 ring-brand-teal/40" />
                  {library.reel.badge}
                </span>
              </DocumentReelPlayer>
            </div>

            <div className="flex flex-1 flex-col px-1 pt-7 sm:px-2 lg:pt-8">
              <Eyebrow>{library.eyebrow}</Eyebrow>
              <Heading id="home-library" text={library.heading} highlight={library.headingHighlight} />
              <p className="mt-4 max-w-[54ch] leading-relaxed text-pretty text-brand-navy-muted">{library.body}</p>
              {/* One column below md (PAGE_PLAN-09 L1: two columns at 480-767 px left the detail 43 px
                  wide). Below md the detail runs under the label and the arrow (full tile width), the
                  arrow sits beside the label; from md the arrow is centred (L3). Explicit grid areas:
                  `row-span-*` resets `row-start-*` in Tailwind. */}
              <ul className="mt-8 grid gap-3.5 md:grid-cols-2">
                {kinds.map((kind) => (
                  <li key={kind.href} className="flex">
                    <Link
                      href={kind.href}
                      className="dl-tile group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] content-center items-center gap-x-3.5 rounded-xl p-3.5 no-underline motion-safe:hover:-translate-y-0.5"
                    >
                      <span className="dl-icon flex size-11 shrink-0 items-center justify-center rounded-lg [grid-area:1/1/3/2]">
                        <HomeIcon name={kind.icon} className="size-6" />
                      </span>
                      <span className="font-semibold text-brand-navy [grid-area:1/2/2/3]">{kind.label}</span>
                      <span className="mt-0.5 text-small text-text-muted [grid-area:2/2/3/4] md:[grid-area:2/2/3/3]">{kind.detail}</span>
                      <span aria-hidden="true" className="dl-orb flex size-8 items-center justify-center rounded-full [grid-area:1/3/2/4] md:[grid-area:1/3/3/4]">
                        <ArrowRightIcon className={ARROW_NUDGE} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-8">
                <ActionLink href={library.cta.href} className="group">
                  {library.cta.label}
                  <ArrowRightIcon className={ARROW_NUDGE} />
                </ActionLink>
              </p>
            </div>
          </article>
        </ScrollReveal>

        <ScrollReveal delayMs={120} className="flex min-w-0 lg:col-span-5">
          <article data-accent="navy" className="glass-card-light relative isolate flex w-full min-w-0 flex-col overflow-hidden rounded-3xl p-6 sm:p-7 lg:p-8">
            {/* Decorative: the warm alabaster wash along the top, with a faint crimson light. */}
            <span aria-hidden="true" className="dl-warm pointer-events-none absolute inset-x-0 top-0 -z-10 h-64" />

            <Eyebrow>{meesevaHub.eyebrow}</Eyebrow>
            <Heading id="home-meeseva" text={meesevaHub.heading} highlight={meesevaHub.headingHighlight} />
            <p className="mt-4 max-w-[54ch] leading-relaxed text-pretty text-brand-navy-muted">{meesevaHub.body}</p>

            <ChecklistDemo demo={meesevaHub.demo} checklist={checklist} />

            <nav aria-labelledby="home-meeseva-departments" className="mt-8">
              <p id="home-meeseva-departments" className={SUB_EYEBROW}>
                {meesevaHub.departmentsLabel}
              </p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {meesevaHub.departments.map((dept) => (
                  <li key={dept.id} className="flex">
                    <Link
                      href={`/meeseva-checklist/${dept.id}`}
                      className="dl-tile flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-small leading-tight font-semibold text-brand-navy no-underline motion-safe:hover:-translate-y-0.5"
                    >
                      <span className="dl-icon flex size-9 shrink-0 items-center justify-center rounded-lg">
                        <HomeIcon name={dept.icon} className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">{dept.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mt-auto pt-8">
              <Link
                href={meesevaHub.cta.href}
                className="group flex min-h-13 w-full items-center justify-between gap-3 rounded-xl bg-brand-navy px-5 py-3.5 font-semibold text-white no-underline shadow-md shadow-navy-900/15 transition-colors hover:bg-brand-navy-dark active:bg-brand-navy-dark"
              >
                {meesevaHub.cta.label}
                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/12 ring-1 ring-white/22 ring-inset">
                  <ArrowRightIcon className={ARROW_NUDGE} />
                </span>
              </Link>
            </div>
          </article>
        </ScrollReveal>
      </Container>
    </section>
  );
}
