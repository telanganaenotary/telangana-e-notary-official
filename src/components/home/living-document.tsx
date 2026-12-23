import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import type { HomeDictionary } from "@/lib/i18n/types";
import { ARROW_LINK, ARROW_NUDGE, EYEBROW } from "./classes";
import { DeskOverlay, DeskUnderlay } from "./desk-backdrop";
import { HeroStamp } from "./hero-stamp";

// Living-document hero art, "One request, sealed" (docs/11 Amendments A3–A7,
// docs/plans/PAGE_PLAN-02-hero.md and PAGE_PLAN-03-hero-stamp-loop.md). One physical scene: three
// fanned sheets on a drafting desk (an affidavit, the agreement and, on top, the stamp-paper sample
// image), a wire paper clip, the "file movement" note with a navy reference chip, and a crimson
// ink stamp on the agreement's signature line.
//
// - The note is the request lifecycle: real HTML text, an ordered list in DOM order.
// - Sheets, clip, ribbon, chip and stamp are decorative (aria-hidden). The agreement and affidavit
//   carry only a generic band, a document-type title and placeholder lines (docs/11 §10.4). The
//   stamp paper is the owner's sample image (public/stamp-paper-sample.webp). The chip shows the reference format, not a number.
// - Crimson (D6) appears only inside `.doc-stack` (the stamp, the stamp paper's border and the
//   bookmark) and, as light tints only, in the desk backdrop under it (desk-backdrop.tsx).
// - Layout: the stack and the note share one grid cell, so the note overlaps the agreement without
//   absolute positioning and the scene's height always fits its content (no CLS). The desk keeps
//   room above the stack for the stamp paper's pull-out and a control row at the bottom for the
//   Pause/Play toggle (HeroStage). From `lg` the desk panel bleeds to the
//   viewport's right edge (`--hero-bleed`, set on the hero section).
// - Layers (home.css), outer to inner, each owning its own element and properties:
//   `.doc-stack` scroll exit · `.doc-settle` intro dip · `.loop-paper` / `.loop-sheet` /
//   `.stamp-press` ambient loop · `.doc-agreement` rest turn · the sheets (rest fan, intro) and the stamp.
//   Entrance animations fill backwards only, so the resting styles are always the finished scene.
// - Intro timings are the storyboard in PAGE_PLAN-02 Motion (`--d` delays); the loop is PAGE_PLAN-03.

type Lifecycle = HomeDictionary["hero"]["lifecycle"];

const delay = (ms: number, index?: number) => ({ "--d": `${ms}ms`, ...(index === undefined ? {} : { "--i": index }) }) as CSSProperties;

/** Placeholder lines on the agreement (viewBox in millimetres): [y, x-start, x-end]. */
const BODY_LINES: readonly (readonly [number, number, number])[] = [
  [86, 26, 188], [95, 18, 188], [104, 18, 146],
  [120, 26, 188], [129, 18, 172],
  [145, 26, 188], [154, 18, 188], [163, 18, 118],
];
const CLAUSE_MARKS: readonly (readonly [number, string])[] = [[87.6, "1."], [121.6, "2."], [146.6, "3."]];
/** Lines on the affidavit; mostly hidden under the agreement, their right ends show. */
const AFFIDAVIT_LINES = [64, 72, 80, 96, 104, 112, 128, 136] as const;

/** Storyboard (ms). Lines are written from 700 ms, 70 ms apart. */
export const LINE_START = 700;
export const LINE_STAGGER = 70;
/** Ticks 300 ms apart, before the signature (2000 ms) and the stamp (2640 ms, home.css). */
export const TICK_DELAYS = [1400, 1700, 2000, 2300] as const;
/** Ledger hairlines (desktop; below lg they draw on view). */
const RULE_DELAYS = [700, 820] as const;

/** Generic security band: the SD-3 guilloche file as a CSS mask, under the sheet's SVG. */
function Band({ className }: { className: string }) {
  return <span aria-hidden="true" className={`doc-band absolute text-navy-900 ${className}`} />;
}

function Agreement({ title }: { title: string }) {
  return (
    <svg viewBox="0 0 210 297" aria-hidden="true" focusable="false" className="relative block h-full w-full text-navy-900">
      <rect x="14" y="14" width="182" height="30" rx="1.5" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
      <rect x="83" y="20" width="44" height="18" rx="9" className="fill-white" />
      <rect x="83" y="20" width="44" height="18" rx="9" fill="none" stroke="currentColor" strokeWidth="0.45" opacity="0.4" />

      <text x="105" y="62" textAnchor="middle" fontSize="7.4" fontWeight="700" letterSpacing="2.6" className="font-display fill-navy-900">
        {title}
      </text>
      <g stroke="currentColor" strokeWidth="0.45" opacity="0.75">
        <path d="M86 67.5h38M92 70h26" />
      </g>

      <g fontSize="5" fontWeight="700" className="font-display fill-navy-900" opacity="0.75">
        {CLAUSE_MARKS.map(([y, mark]) => (
          <text key={mark} x="18" y={y}>
            {mark}
          </text>
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.34">
        {BODY_LINES.map(([y, x1, x2], i) => (
          <path key={y} d={`M${x1} ${y}H${x2}`} pathLength={1} className="doc-line" style={delay(LINE_START + i * LINE_STAGGER)} />
        ))}
      </g>

      <g fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.4">
        <path d="M18 258h66M126 258h66" />
      </g>
      <path
        d="M112 250c4-7 7-13 10-11.5s-3.5 12.5 1 10.5 6-9.5 9-7-1 7 3 6 5-5.5 8-4.5 2.5 3.5 7.5 1.8 7-2.6 13-3.2"
        fill="none"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="doc-sign stroke-navy-900"
      />
    </svg>
  );
}

/** Front sheet: the owner's stamp-paper sample image (public/stamp-paper-sample.webp, 1686 × 2368 px),
    with an 840 px copy for phones and tablets (PAGE_PLAN-09 I2: 133 KB instead of 298 KB). The
    `sizes` keep the full file from lg, so the desktop hero is unchanged. */
const STAMP_PAPER_IMAGE = {
  src: "/stamp-paper-sample.webp",
  width: 1686,
  height: 2368,
  srcSet: "/stamp-paper-sample-840.webp 840w, /stamp-paper-sample.webp 1686w",
  sizes: "(min-width: 64rem) 50vw, (min-width: 30rem) 18rem, 50vw",
} as const;

/**
 * Front sheet: the stamp-paper sample image. A plain <img> from public/ (no next/image, no
 * /_next/image transforms, tech.md §8). It fills the sheet (object-cover on a 210 × 297 box), so the
 * fan, intro and loop layers around it are unchanged. Decorative: empty alt inside aria-hidden.
 * etchPriority="low" keeps it behind the H1 (LCP) and stops React's automatic image preload.
 */
function StampPaper() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={STAMP_PAPER_IMAGE.src}
      srcSet={STAMP_PAPER_IMAGE.srcSet}
      sizes={STAMP_PAPER_IMAGE.sizes}
      width={STAMP_PAPER_IMAGE.width}
      height={STAMP_PAPER_IMAGE.height}
      alt=""
      decoding="async"
      fetchPriority="low"
      draggable={false}
      className="relative block h-full w-full object-cover select-none"
    />
  );
}
function Affidavit({ title }: { title: string }) {
  return (
    <svg viewBox="0 0 210 297" aria-hidden="true" focusable="false" className="relative block h-full w-full text-navy-900">
      <text x="194" y="38" textAnchor="end" fontSize="6.4" fontWeight="700" letterSpacing="2.2" className="font-display fill-navy-900" opacity="0.8">
        {title}
      </text>
      <path d="M150 42.5h44" stroke="currentColor" strokeWidth="0.45" opacity="0.6" />
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.22">
        {AFFIDAVIT_LINES.map((y, i) => (
          <path key={y} d={`M18 ${y}H${i % 3 === 2 ? 150 : 192}`} />
        ))}
      </g>
      <path d="M134 262h58" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.4" />
    </svg>
  );
}

function PaperClip() {
  return (
    <svg viewBox="0 0 18 48" aria-hidden="true" focusable="false" className="doc-clip pointer-events-none absolute -top-6 right-[22%] h-12 w-[1.125rem] sm:right-9">
      <path d="M6 33V8.5a3.5 3.5 0 0 1 7 0V36a5.5 5.5 0 0 1-11 0V12" fill="none" className="stroke-navy-800" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M6.7 31V9.2a2.8 2.8 0 0 1 3-2.7" fill="none" className="stroke-white" strokeWidth="0.6" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function Tick({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 shrink-0">
      <rect x="0.75" y="0.75" width="14.5" height="14.5" rx="2" fill="none" className="stroke-amber-brand" strokeOpacity="0.55" strokeWidth="1" />
      <path
        d="M3.4 8.4c1.2.9 2.1 1.9 3 3.1 1.6-3.1 3.6-5.5 6.4-7.6"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="doc-tick stroke-navy-800"
        style={delay(TICK_DELAYS[index] ?? 0, index)}
      />
    </svg>
  );
}

export function LivingDocument({ lifecycle }: { lifecycle: Lifecycle }) {
  return (
    <div className="doc-desk relative isolate grid pt-[3.25rem] pb-[3.75rem] sm:pt-[4.5rem] sm:pb-[4.25rem] lg:pt-[5.5rem]">
      {/* Drafting desk. It starts 24 px down, so the stamp paper breaks out of its top edge. Square
          bottom corners and no bottom border: the facts band (DocumentFacts) continues the card.
          From lg it bleeds to the viewport's right edge. Inside: the § 01 stage numeral (sm+, owner
          choice) and the guilloche field at 6 %, both behind the paper stack. */}
      <div aria-hidden="true" className="doc-panel absolute inset-x-0 top-6 bottom-0 -z-10 overflow-hidden rounded-t-2xl border border-b-0 border-navy-100 bg-surface-alt lg:right-[calc(var(--hero-bleed,0px)*-1)] lg:rounded-tr-none lg:border-r-0">
        <DeskUnderlay />
        <span className="guilloche-field absolute inset-x-0 bottom-0 h-[42%] text-navy-900" />
        <DeskOverlay stampWords={lifecycle.art.deskStamp} />
        <span className="stage-numeral absolute top-3 left-5 hidden font-display leading-none font-semibold tracking-[-0.04em] text-navy-100 tabular-nums select-none sm:block">
          § 01
        </span>
      </div>

      {/* Paper stack. Scroll layer > intro settle > loop layers > sheets. */}
      <div aria-hidden="true" className="doc-stack relative col-start-1 row-start-1 mr-[5%] aspect-[210/297] w-[50%] self-start justify-self-end max-[359px]:w-[46%] sm:w-[52%] lg:w-[50%]">
        <div className="doc-settle absolute inset-0">
          <div className="doc-shadow absolute inset-0 rounded-[3px]" />
          <div className="doc-affidavit absolute inset-0 rounded-[3px] border border-navy-900/10 bg-white">
            <Affidavit title={lifecycle.art.affidavitTitle} />
          </div>
          <div className="loop-sheet absolute inset-0">
            {/* Agreement fan layer: the sheet and its ink stamp turn together (home.css). */}
            <div className="doc-agreement absolute inset-0">
              <div className="doc-sheet absolute inset-0 rounded-[3px] border border-navy-900/10 bg-white">
                <Band className="top-[4.7%] left-[6.7%] h-[10.1%] w-[86.6%] opacity-[0.3]" />
                <Agreement title={lifecycle.art.sheetTitle} />
                <span className="stage-bookmark absolute -top-1.5 right-[16%] h-10 w-2.5 bg-crimson-700" />
              </div>
              {/* Over the right-hand signature line, fully inside the sheet even at the re-press's
                  1.15 lift: centre (156, 243) mm of 210 × 297, 32 % of the sheet's width. */}
              <div className="doc-stamp absolute top-[70.5%] left-[58.3%] w-[32%]">
                <span className="doc-ripple pointer-events-none absolute inset-[4%] rounded-full border-2 border-crimson-700" />
                <span className="loop-ripple pointer-events-none absolute inset-[4%] rounded-full border-2 border-crimson-700" />
                <span className="stamp-press block">
                  <HeroStamp id="hero-doc-stamp" text={lifecycle.art.stampText} className="relative block h-auto w-full" />
                </span>
              </div>
            </div>
          </div>
          {/* Front sheet: the stamp paper, over the affidavit and the agreement. */}
          <div className="loop-paper absolute inset-0">
            <span className="paper-lift absolute inset-0 rounded-[3px]" />
            <div className="doc-stamppaper absolute inset-0 overflow-hidden rounded-[3px] border border-crimson-700/25 bg-white">
              <StampPaper />
            </div>
          </div>
        </div>
      </div>

      {/* The note overlaps the agreement's lower left. It starts 24 % of the desk's width below the
          stack's top, so the stamp paper's printed left column shows above it. From `md` it breaks
          out of the desk's left edge (4 px from lg, so the rotated note stays >= 24 px clear of the copy);
          below md it stays inside, so it keeps >= 16 px from the screen edge (PAGE_PLAN-09 H4). Below
          480 px it is 64 % wide, so "Razorpay payment link" fits one row from 360 px (H1). */}
      <div className="doc-slip relative z-10 col-start-1 row-start-1 mt-[24%] ml-[2%] w-[64%] self-start rounded-[3px] border border-amber-brand/30 bg-amber-50 px-3 pt-2.5 pb-2 shadow-[0_1px_1px_rgb(15_41_66/0.06),0_10px_20px_-10px_rgb(15_41_66/0.25)] max-[359px]:w-[70%] sm:w-[52%] sm:px-4 sm:pt-3.5 md:-ml-4 lg:mt-[28%] lg:-ml-1 lg:w-[52%]">
        <PaperClip />
        <p className={`${EYEBROW} text-amber-800`}>{lifecycle.label}</p>
        {/* Sans, not serif: the H1 is the hero's only serif headline (PAGE_PLAN-07 T5). */}
        <p id="hero-slip-caption" className="mt-1 pr-4 text-body leading-snug font-semibold text-balance text-navy-900">
          {lifecycle.caption}
        </p>
        <ol aria-labelledby="hero-slip-caption" className="mt-2">
          {lifecycle.steps.map((step, index) => (
            <li key={step} className="relative flex items-center justify-between gap-2 border-t border-amber-brand/25 py-1.5 pl-2.5 text-small leading-snug font-semibold text-navy-900 sm:gap-3 sm:py-2">
              <span aria-hidden="true" className="doc-bar absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-teal-700" style={delay(TICK_DELAYS[index] ?? 0)} />
              <span>{step}</span>
              <Tick index={index} />
            </li>
          ))}
        </ol>
        <p aria-hidden="true" className="doc-ref mt-1.5 inline-flex rounded-[2px] bg-navy-900 px-1.5 py-0.5 text-xs leading-tight font-semibold tracking-wide text-white tabular-nums">
          {lifecycle.art.refChip}
        </p>
      </div>
    </div>
  );
}

/** Fact cells. Labels and values keep one scale, so both facts read as a pair. 18 px, so the
    countries stay on one line in the xl two-column band beside the 6fr copy column (PAGE_PLAN-07 T6). */
const FACT_LABEL = `${EYEBROW} text-text-secondary`;
const FACT_VALUE = "text-body-lg leading-snug font-semibold text-navy-900";
/** Ledger serial (SD-8): slab numerals, teal-700 (5.25:1 on teal-50, 4.64:1 on navy-100). Decorative. */
const SERIAL = "text-small leading-none font-bold text-teal-700 tabular-nums";
/** Band surface (docs/11 A4.6): Teal-50 to Navy-100, joined under the desk panel by a seam hairline.
    Contrast on Navy-100, the darker end: navy 12.57, text-secondary 8.78, teal-700 link 4.64 (docs/02 §1.2).
    From lg it bleeds with the panel and keeps its content inside the column. */
const FACTS_BAND =
  "facts-band rounded-b-2xl border border-t-0 border-navy-100 bg-[linear-gradient(100deg,var(--color-teal-50),var(--color-navy-100))] px-4 py-4 shadow-[inset_0_1px_0_rgb(15_41_66/0.1)] sm:px-6 lg:-mr-[var(--hero-bleed,0px)] lg:rounded-br-none lg:border-r-0 lg:pr-[calc(var(--hero-bleed,0px)+1.5rem)]";

/**
 * Two supporting facts as a ruled ledger (SD-8) on their own surface: a tinted band that continues
 * the desk panel, so the art and its facts read as one card, apart from the plain assurance list.
 * Each fact: serial and label, a hairline that draws in, then the value and its note or link.
 * Two columns with a vertical divider at md–lg and from xl; stacked below md and between lg and xl
 * (the art column is too narrow there; below md the labels wrapped, PAGE_PLAN-09 H3). No icons. Values stay quieter than the H1 and the CTAs.
 * - Stamp paper: the face-value range (src/data/stamp/denominations.ts, the form's source) and the
 *   no-markup note (product guardrail 6).
 * - NRI desk: the countries as one inline list and a link to /nri-services.
 */
export function DocumentFacts({ facts }: { facts: Lifecycle["facts"] }) {
  const [first] = DENOMINATIONS;
  const last = DENOMINATIONS.at(-1) ?? first;
  const rows = [
    {
      label: facts.stampPaper.label,
      body: (
        <>
          <p className={`${FACT_VALUE} tabular-nums`}>
            {`${first.label}\u2013${last.label}`}{" "}
            <span className="text-small font-normal text-text-secondary">{facts.stampPaper.unit}</span>
          </p>
          <p className="mt-0.5 text-small text-text-secondary">{facts.stampPaper.note}</p>
        </>
      ),
    },
    {
      label: facts.nriDesk.label,
      body: (
        <>
          {/* The separator closes each item except the last, so a wrapped line never starts with a
              dot (PAGE_PLAN-09 H3). */}
          <ul className={`${FACT_VALUE} flex flex-wrap`}>
            {facts.nriDesk.countries.map((country, index, all) => (
              <li key={country}>
                {country}
                {index < all.length - 1 ? (
                  <span aria-hidden="true" className="px-1.5 text-navy-900/35">
                    &middot;
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          <Link href={facts.nriDesk.link.href} className={`${ARROW_LINK} -mb-2 text-small`}>
            {facts.nriDesk.link.label}
            <ArrowRightIcon className={ARROW_NUDGE} />
          </Link>
        </>
      ),
    },
  ];
  return (
    <div className={FACTS_BAND}>
      <dl className="grid min-w-0 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {rows.map((row, index) => (
          <div
            key={row.label}
            className={
              index === 0
                ? "min-w-0 pb-4 md:pr-6 md:pb-0 lg:pr-0 lg:pb-4 xl:pr-6 xl:pb-0"
                : "min-w-0 border-t border-navy-900/10 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6 lg:border-t lg:border-l-0 lg:pt-4 lg:pl-0 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6"
            }
          >
            <dt className="flex items-baseline gap-2.5">
              <span aria-hidden="true" className={SERIAL}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className={FACT_LABEL}>{row.label}</span>
            </dt>
            <dd className="min-w-0">
              <span aria-hidden="true" className="ledger-rule mt-2 mb-2 block h-px bg-navy-900/15" style={delay(RULE_DELAYS[index] ?? 0)} />
              {row.body}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
