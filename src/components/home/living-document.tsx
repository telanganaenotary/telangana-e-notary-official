import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";
import { InkStamp } from "@/components/ui/ink-stamp";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import type { HomeDictionary } from "@/lib/i18n/types";
import { ARROW_LINK, ARROW_NUDGE, EYEBROW } from "./classes";

// Living-document hero art, "One request, sealed" (docs/11 Amendments A3–A5,
// docs/plans/PAGE_PLAN-02-hero.md). One physical scene: three fanned sheets on a drafting desk (a
// generic stamp-paper blank, an affidavit and, on top, the agreement), a wire paper clip, the "file
// movement" note with a navy reference chip, and a navy ink stamp on the agreement.
//
// - The note is the request lifecycle: real HTML text, an ordered list in DOM order.
// - Sheets, clip, ribbon, chip and stamp are decorative (aria-hidden). Sheets carry only a generic
//   guilloche band, a document-type title and placeholder lines: no values, serials, emblems or
//   legible legal text (docs/11 §10.4). The chip shows the reference format, not a number.
// - Layout: the stack and the note share one grid cell, so the note overlaps the agreement without
//   absolute positioning and the scene's height always fits its content (no CLS). From `lg` the
//   desk panel bleeds to the viewport's right edge (`--hero-bleed`, set on the hero section).
// - Layers (home.css): `.doc-stack` follows the scroll (`translate`), `.doc-tilt` follows a fine
//   pointer (`transform`), `.doc-settle` dips at the stamp's impact; each sheet keeps its fan in
//   `translate` / `rotate` and its depth in `transform`. Entrance animations fill backwards only, so
//   the resting styles are always the finished scene.
// - Timings are the storyboard in PAGE_PLAN-02 §Motion. They live here as `--d` delays.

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
    <div className="doc-desk relative isolate grid">
      {/* Drafting desk: starts below the sheet's top edge so the sheet breaks out of it. Square
          bottom corners and no bottom border: the facts band (DocumentFacts) continues the card.
          From lg it bleeds to the viewport's right edge. Inside: the § 00 stage numeral (sm+) and
          the guilloche field at 6 %, both behind the paper stack. */}
      <div aria-hidden="true" className="doc-panel absolute inset-x-0 top-9 bottom-0 -z-10 overflow-hidden rounded-t-2xl border border-b-0 border-navy-100 bg-surface-alt sm:top-11 lg:right-[calc(var(--hero-bleed,0px)*-1)] lg:rounded-tr-none lg:border-r-0">
        <div className="blueprint-grid absolute inset-0" />
        <span className="guilloche-field absolute inset-x-0 bottom-0 h-[42%] text-navy-900" />
        <span className="stage-numeral absolute top-3 left-5 hidden font-display leading-none font-extrabold tracking-[-0.04em] text-navy-100 tabular-nums select-none sm:block">
          § 00
        </span>
      </div>

      {/* Paper stack. `.doc-stack` follows the scroll, `.doc-tilt` the pointer, `.doc-settle` dips at
          the stamp's impact. Smaller below `sm` so the phone composition stays near 300 px tall. */}
      <div aria-hidden="true" className="doc-stack relative col-start-1 row-start-1 mr-[5%] mb-7 aspect-[210/297] w-[50%] justify-self-end max-[359px]:w-[46%] sm:mb-9 sm:w-[60%] lg:w-[56%]">
        <div className="doc-tilt absolute inset-0">
          <div className="doc-settle absolute inset-0">
            <div className="doc-shadow absolute inset-0 rounded-[3px]" />
            <div className="doc-stamppaper absolute inset-0 overflow-hidden rounded-[3px] border border-navy-900/10 bg-white">
              <Band className="top-[4.7%] left-[6.7%] h-[10.1%] w-[86.6%] rounded-[2px] opacity-[0.22]" />
            </div>
            <div className="doc-affidavit absolute inset-0 rounded-[3px] border border-navy-900/10 bg-white">
              <Affidavit title={lifecycle.art.affidavitTitle} />
            </div>
            <div className="doc-sheet absolute inset-0 rounded-[3px] border border-navy-900/10 bg-white">
              <Band className="top-[4.7%] left-[6.7%] h-[10.1%] w-[86.6%] opacity-[0.3]" />
              <Agreement title={lifecycle.art.sheetTitle} />
              <span className="doc-sheen pointer-events-none absolute inset-0 overflow-hidden rounded-[3px]" />
              <span className="stage-bookmark absolute -top-1.5 right-[16%] h-10 w-2.5 bg-navy-800" />
            </div>
            <div className="doc-stamp absolute right-[-12%] bottom-[5%] w-[36%]">
              <span className="doc-ripple pointer-events-none absolute inset-[4%] rounded-full border-2 border-navy-900" />
              <InkStamp id="hero-doc-stamp" text={lifecycle.art.stampText} className="relative block h-auto w-full" />
            </div>
          </div>
        </div>
      </div>

      {/* The note overlaps the agreement's left edge at every width and, from `sm`, breaks out of
          the desk's left edge. It keeps a bottom margin so the Replay control has its own corner. */}
      <div className="doc-slip relative z-10 col-start-1 row-start-1 mb-16 ml-[2%] w-[62%] self-end rounded-[3px] border border-amber-brand/30 bg-amber-50 px-3 pt-2.5 pb-2 shadow-[0_1px_1px_rgb(15_41_66/0.06),0_10px_20px_-10px_rgb(15_41_66/0.25)] max-[359px]:w-[70%] sm:-ml-2 sm:mb-20 sm:w-[52%] sm:px-4 sm:pt-3.5 md:-ml-4 lg:-ml-8 lg:w-[46%]">
        <PaperClip />
        <p className={`${EYEBROW} text-amber-800`}>{lifecycle.label}</p>
        <p id="hero-slip-caption" className="mt-1 pr-4 font-display text-[0.9375rem] leading-snug font-bold text-navy-900">
          {lifecycle.caption}
        </p>
        <ol aria-labelledby="hero-slip-caption" className="mt-2">
          {lifecycle.steps.map((step, index) => (
            <li key={step} className="relative flex items-center justify-between gap-2.5 border-t border-amber-brand/25 py-1.5 pl-2.5 text-small leading-snug font-semibold text-navy-900 sm:gap-3 sm:py-2">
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

/** Fact cells. Labels and values keep one scale, so both facts read as a pair. */
const FACT_LABEL = `${EYEBROW} text-text-secondary`;
const FACT_VALUE = "text-[1.0625rem] leading-snug font-semibold text-navy-900";
/** Ledger serial (SD-8): slab numerals, teal-700 (5.25:1 on teal-50, 4.64:1 on navy-100). Decorative. */
const SERIAL = "font-display text-small leading-none font-bold text-teal-700 tabular-nums";
/** Band surface (docs/11 A4.6): Teal-50 to Navy-100, joined under the desk panel by a seam hairline.
    Contrast on Navy-100, the darker end: navy 12.57, text-secondary 8.78, teal-700 link 4.64 (docs/02 §1.2).
    From lg it bleeds with the panel and keeps its content inside the column. */
const FACTS_BAND =
  "facts-band rounded-b-2xl border border-t-0 border-navy-100 bg-[linear-gradient(100deg,var(--color-teal-50),var(--color-navy-100))] px-4 py-4 shadow-[inset_0_1px_0_rgb(15_41_66/0.1)] sm:px-6 lg:-mr-[var(--hero-bleed,0px)] lg:rounded-br-none lg:border-r-0 lg:pr-[calc(var(--hero-bleed,0px)+1.5rem)]";

/**
 * Two supporting facts as a ruled ledger (SD-8) on their own surface: a tinted band that continues
 * the desk panel, so the art and its facts read as one card, apart from the plain assurance list.
 * Each fact: serial and label, a hairline that draws in, then the value and its note or link.
 * Two columns with a vertical divider at sm–lg and from xl; stacked below sm and between lg and xl
 * (the art column is too narrow there). No icons. Values stay quieter than the H1 and the CTAs.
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
          <ul className={`${FACT_VALUE} flex flex-wrap`}>
            {facts.nriDesk.countries.map((country, index) => (
              <li key={country}>
                {index > 0 ? (
                  <span aria-hidden="true" className="px-1.5 text-navy-900/35">
                    &middot;
                  </span>
                ) : null}
                {country}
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
      <dl className="grid min-w-0 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {rows.map((row, index) => (
          <div
            key={row.label}
            className={
              index === 0
                ? "min-w-0 pb-4 sm:pr-6 sm:pb-0 lg:pr-0 lg:pb-4 xl:pr-6 xl:pb-0"
                : "min-w-0 border-t border-navy-900/10 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6 lg:border-t lg:border-l-0 lg:pt-4 lg:pl-0 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6"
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
