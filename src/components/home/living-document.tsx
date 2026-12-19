import type { CSSProperties } from "react";
import { InkStamp } from "@/components/ui/ink-stamp";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import type { HomeDictionary } from "@/lib/i18n/types";
import { EYEBROW } from "./classes";

// Living-document hero art (docs/11 Amendment A3). One physical scene instead of a diagram: an A4
// agreement on a drafting desk, a second page under it, a wire paper clip, an office routing slip
// ("file movement" slip) and a worn navy ink stamp.
//
// - The routing slip is the request lifecycle: real HTML text, an ordered list in DOM order.
// - The sheet, clip, ribbon and stamp are decorative (aria-hidden). The sheet carries only a
//   generic micro-line band, a document-type title and placeholder lines: no values, serials,
//   emblems or legible legal text (docs/11 §10.4).
// - Layout: the sheet and the slip share one grid cell, so the slip overlaps the sheet without
//   absolute positioning and the scene's height always fits its content (no overflow, no CLS).
//   Below `sm` the slip moves to its own row and is clipped across the sheet's lower edge, so a
//   phone shows the whole sheet and a full-width, readable slip.
//   The sheet rises above the desk panel's top edge.
// - Motion lives in src/styles/home.css: lines are written, the signature is drawn, the stamp is
//   pressed and the slip is ticked once on load; the idle loop starts only when the HeroStage
//   island sets `data-live`.

type Lifecycle = HomeDictionary["hero"]["lifecycle"];

const delay = (ms: number, index?: number) => ({ "--d": `${ms}ms`, ...(index === undefined ? {} : { "--i": index }) }) as CSSProperties;

/** Placeholder lines on the A4 sheet (viewBox in millimetres): [y, x-start, x-end]. */
const BODY_LINES: readonly (readonly [number, number, number])[] = [
  [86, 26, 188], [95, 18, 188], [104, 18, 146],
  [120, 26, 188], [129, 18, 172],
  [145, 26, 188], [154, 18, 188], [163, 18, 118],
];
const CLAUSE_MARKS: readonly (readonly [number, string])[] = [[87.6, "1."], [121.6, "2."], [146.6, "3."]];

/** Tick on the slip, written in story order; the last one waits for the stamp. */
const TICK_DELAYS = [600, 1050, 1500, 2400] as const;

/** One engraved micro-line: a sine wave across the band, built from quadratic segments. */
function wave(y: number, phase: number) {
  const step = 3.5;
  let d = `M${14 + phase} ${y}`;
  for (let i = 0; i < 52; i += 1) d += ` q${step / 2} ${i % 2 ? 1.4 : -1.4} ${step} 0`;
  return d;
}

function Sheet({ title }: { title: string }) {
  return (
    <svg viewBox="0 0 210 297" aria-hidden="true" focusable="false" className="relative block h-full w-full text-navy-900">
      <defs>
        <clipPath id="doc-band">
          <rect x="14" y="14" width="182" height="30" rx="1.5" />
        </clipPath>
      </defs>
      <g clipPath="url(#doc-band)" fill="none" stroke="currentColor" strokeWidth="0.32" opacity="0.32">
        {[18, 21.5, 25, 28.5, 32, 35.5, 39, 42.5].map((y, i) => (
          <path key={y} d={wave(y, i % 2 ? -1.75 : 0)} />
        ))}
      </g>
      <rect x="14" y="14" width="182" height="30" rx="1.5" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
      <rect x="83" y="20" width="44" height="18" rx="9" className="fill-white" />
      <rect x="83" y="20" width="44" height="18" rx="9" fill="none" stroke="currentColor" strokeWidth="0.45" opacity="0.4" />

      <text x="105" y="62" textAnchor="middle" fontSize="7.4" fontWeight="700" letterSpacing="2.6" className="font-display fill-navy-900">
        {title}
      </text>
      <g stroke="currentColor" strokeWidth="0.45" opacity="0.5">
        <path d="M86 67.5h38M92 70h26" />
      </g>

      <g fontSize="5" fontWeight="700" className="font-display fill-navy-900" opacity="0.5">
        {CLAUSE_MARKS.map(([y, mark]) => (
          <text key={mark} x="18" y={y}>
            {mark}
          </text>
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.2">
        {BODY_LINES.map(([y, x1, x2], i) => (
          <path key={y} d={`M${x1} ${y}H${x2}`} pathLength={1} className="doc-line" style={delay(250 + i * 130)} />
        ))}
      </g>

      <g fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.4">
        <path d="M18 258h66M126 258h66" />
      </g>
      <path
        d="M112 250c4-7 7-13 10-11.5s-3.5 12.5 1 10.5 6-9.5 9-7-1 7 3 6 5-5.5 8-4.5 2.5 3.5 7.5 1.8 7-2.6 13-3.2"
        fill="none"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="doc-sign stroke-navy-800"
      />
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
      {/* Drafting desk: starts below the sheet's top edge so the sheet breaks out of it. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-9 bottom-0 -z-10 overflow-hidden rounded-2xl border border-navy-100 bg-surface-alt sm:top-11">
        <div className="blueprint-grid absolute inset-0" />
      </div>

      <div aria-hidden="true" className="relative col-start-1 row-start-1 mr-[6%] mb-7 aspect-[210/297] w-[60%] justify-self-end sm:mr-[5%] sm:mb-9">
        <div className="doc-shadow absolute inset-0 rounded-[3px]" />
        <div className="doc-underpage absolute inset-0 rounded-[3px] border border-navy-900/10 bg-white" />
        <div className="doc-sheet absolute inset-0 rounded-[3px] border border-navy-900/10 bg-white">
          <Sheet title={lifecycle.art.sheetTitle} />
          <span className="stage-bookmark absolute -top-1.5 right-[16%] h-10 w-2.5 bg-seal" />
        </div>
        <div className="doc-stamp absolute right-[-3%] bottom-[5%] w-[35%]">
          <InkStamp id="hero-doc-stamp" text={lifecycle.art.stampText} className="block h-auto w-full" />
        </div>
      </div>

      <div className="doc-slip relative z-10 col-start-1 row-start-2 -mt-14 mb-5 ml-[3%] w-[88%] max-w-[22rem] self-end sm:row-start-1 sm:mt-0 sm:ml-[2%] sm:max-w-none rounded-[3px] border border-amber-brand/30 bg-amber-50 px-3.5 pt-3 pb-1.5 shadow-[0_1px_1px_rgb(15_41_66/0.06),0_10px_20px_-10px_rgb(15_41_66/0.25)] sm:mb-20 sm:w-[46%] sm:px-4 sm:pt-3.5">
        <PaperClip />
        <p className={`${EYEBROW} text-amber-800`}>{lifecycle.label}</p>
        <p id="hero-slip-caption" className="mt-1 pr-4 font-display text-[0.9375rem] leading-snug font-bold text-navy-900">
          {lifecycle.caption}
        </p>
        <ol aria-labelledby="hero-slip-caption" className="mt-2.5">
          {lifecycle.steps.map((step, index) => (
            <li key={step} className="flex items-center justify-between gap-3 border-t border-amber-brand/25 py-2 text-small leading-snug font-semibold text-navy-900">
              <span>{step}</span>
              <Tick index={index} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * Two facts under the desk, each with its own material cue instead of identical chips:
 * - Stamp paper: an engraved ink rule, the face-value range in large slab numerals and a ruler
 *   marking the preset denominations (from src/data/stamp/denominations.ts, the form's source).
 * - NRI desk: an airmail-envelope edge and the countries as a short destination list.
 */
export function DocumentFacts({ facts }: { facts: Lifecycle["facts"] }) {
  const [first] = DENOMINATIONS;
  const last = DENOMINATIONS.at(-1) ?? first;
  return (
    <div className="grid min-w-0 flex-1 gap-6 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:gap-8">
      <div className="min-w-0 border-t-2 border-navy-900 pt-3">
        <p className={`${EYEBROW} text-text-muted`}>{facts.stampPaper.label}</p>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-[1.75rem] leading-none font-extrabold tracking-[-0.02em] text-navy-900 tabular-nums">
            {first.label}
            <span className="mx-1 font-bold text-navy-900/35">&ndash;</span>
            {last.label}
          </span>
          <span className="text-small text-text-secondary">{facts.stampPaper.unit}</span>
        </p>
        <div className="relative mt-3.5">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-navy-900/25" />
          <ol aria-label={facts.stampPaper.scaleLabel} className="relative flex justify-between">
            {DENOMINATIONS.map((d, index) => {
              const end = index === 0 || index === DENOMINATIONS.length - 1;
              return (
                <li key={d.id} className="flex flex-col items-center first:items-start last:items-end">
                  <span aria-hidden="true" className={end ? "h-2.5 w-0.5 bg-navy-900" : "h-1.5 w-px bg-navy-900/50"} />
                  <span className={`mt-1 text-[0.6875rem] leading-none tabular-nums ${end ? "font-bold text-navy-900" : "text-text-muted"}`}>{d.label}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="relative min-w-0 pt-3">
        <span aria-hidden="true" className="airmail-edge absolute inset-x-0 top-0 h-[3px]" />
        <p className={`${EYEBROW} text-text-muted`}>{facts.nriDesk.label}</p>
        <ul className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 font-display text-[1.0625rem] leading-snug font-bold text-navy-900">
          {facts.nriDesk.countries.map((country) => (
            <li key={country}>{country}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}