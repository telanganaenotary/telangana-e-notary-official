import type { CSSProperties, ReactNode } from "react";
import { InkStamp } from "@/components/ui/ink-stamp";
import type { HomeDictionary } from "@/lib/i18n/types";

// "How it works" step papers (docs/plans/PAGE_PLAN-08-how-it-works.md, owner redesign 2026-12).
// Each step owns one paper, drawn right beside its text (process-flow.tsx): the enquiry slip, a
// telephone-message slip, a fee memo, the affidavit with its treasury tag and crimson seal, and the
// dispatch envelope. The resting styles are the finished papers, so reduced motion, print and
// browsers without scroll timelines see every paper complete. Motion (home.css) is scroll-linked to
// the paper's own step row only:
// - `.journey-art` lands (opacity, translate, rotate) from the outer side of the row;
// - `.j-ink` strokes write (stroke-dashoffset), `.j-pop` chips press in (scale, opacity),
//   `.j-fade` labels appear (opacity), `.j-stamp` is the SD-4 stamp keyframe.
// Each element's window is `--t0`/`--t1` (0-1 within its row's window). Handwriting is navy-800 pen
// ink; teal-700 is print and actions; Brand Crimson (#B91C1C) is the heritage accent (the slip and
// memo rules, the phone pad, the seal, the airmail stripes; owner redesign 2026-12-24). Decorative:
// every paper is aria-hidden. Its words are generic labels from the dictionary, the reference is the
// format itself (docs/11 §10.4) and the fee memo carries no amounts.
//
// Each paper is mounted, at its playful tilt, in a straight dark frosted-glass display sleeve
// (`.how-sleeve`, home.css) with a quiet mono caption in its top-left corner, a soft contact shadow
// under the paper and a diagonal sheen that crosses the glass on hover (motion allowed only).

type Scene = HomeDictionary["howItWorks"]["scene"];

const win = (t0: number, t1: number) => ({ "--t0": t0, "--t1": t1 }) as CSSProperties;

/** Soft cast shadow for paper on the navy desk (static, never animated). */
const PAPER_SHADOW = "shadow-[0_2px_4px_rgb(4_12_22/0.3),0_24px_38px_-18px_rgb(4_12_22/0.8)]";

/** Step 1: the enquiry slip. The reference chip arrives last, after "Send". */
function EnquirySlip({ s }: { s: Scene["enquiry"] }) {
  const rows = [
    { y: 64, label: s.service },
    { y: 90, label: s.name },
    { y: 116, label: s.callback },
  ];
  return (
    <svg viewBox="0 0 250 172" className="block h-auto w-full" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="250" height="3" className="fill-brand-crimson" />
      <text x="20" y="31" fontSize="11" fontWeight="700" letterSpacing="2.4" className="font-display fill-navy-900">
        {s.title}
      </text>
      <g className="j-pop" style={win(0.74, 0.9)}>
        <rect x="126" y="18" width="108" height="18" rx="3" className="fill-navy-900" />
        <text x="180" y="30.2" textAnchor="middle" fontSize="7.4" fontWeight="700" letterSpacing="0.4" className="fill-white">
          {s.ref}
        </text>
      </g>
      <path d="M20 44.5H234" className="stroke-navy-900/15" strokeWidth="1" />
      <g fontSize="7.6" className="fill-text-muted">
        {rows.map((r) => (
          <text key={r.y} x="20" y={r.y}>
            {r.label}
          </text>
        ))}
      </g>
      <g className="stroke-navy-900/20" strokeWidth="0.8">
        {rows.map((r) => (
          <path key={r.y} d={`M84 ${r.y + 5}H234`} />
        ))}
      </g>
      <text x="86" y="64" fontSize="9.6" fontWeight="600" className="j-fade font-display fill-navy-900" style={win(0.3, 0.44)}>
        {s.serviceValue}
      </text>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.3" className="stroke-navy-800">
        <path
          d="M87 88c3-6 6-10 7.5-7.5S91 89 94 88s5-8 8-7-1 6 2 5.5 4-6 7-5 0 5 3 4.5 5-4 8-4 2 3 6 2.2 6-2.4 10-3"
          pathLength={1}
          className="j-ink"
          style={win(0.4, 0.54)}
        />
        <path d="M87 114c4-3 7-6 9-4.5s-2 5.5 1 5 6-5 9-4-.5 4 3 3.4 6-3.4 9-3.2 4 1.8 8 1 7-2 12-2" pathLength={1} className="j-ink" style={win(0.5, 0.62)} />
      </g>
      <rect x="20" y="136" width="10" height="10" rx="2" fill="none" className="stroke-navy-900/50" strokeWidth="1" />
      <path d="M22.4 141.2l2.4 2.4 4.6-5.4" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="j-ink stroke-teal-700" style={win(0.58, 0.66)} />
      <text x="36" y="144.2" fontSize="7.6" className="fill-text-muted">
        {s.consent}
      </text>
      <g className="j-pop" style={win(0.62, 0.74)}>
        <rect x="178" y="131" width="56" height="20" rx="10" className="fill-teal-700" />
        <text x="200" y="144.2" textAnchor="middle" fontSize="8.4" fontWeight="700" className="fill-white">
          {s.send}
        </text>
        <path d="M216 141h7m-3-3 3 3-3 3" fill="none" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" className="stroke-white" />
      </g>
    </svg>
  );
}

/** Step 2: a telephone-message slip torn from the pad, "Will call back" ticked and circled. */
function PhoneSlip({ s }: { s: Scene["phone"] }) {
  const rows = [
    { y: 74, label: s.india },
    { y: 98, label: s.abroad },
    { y: 122, label: s.callback, strong: true },
  ];
  return (
    <svg viewBox="0 0 216 196" className="block h-auto w-full" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="216" height="14" className="fill-brand-crimson/10" />
      <path d="M0 14.5H216" fill="none" strokeWidth="1.2" strokeDasharray="1 3.2" strokeLinecap="round" className="stroke-brand-crimson/50" />
      <text x="16" y="40" fontSize="9.4" fontWeight="700" letterSpacing="1.5" className="font-display fill-amber-800">
        {s.title}
      </text>
      <path
        d="M187 28.5c-1.6 0-2.6 1-2.6 2.6 0 7.4 6 13.4 13.4 13.4 1.6 0 2.6-1 2.6-2.6v-2.8l-4-1.3-2 2c-2.6-1.1-4.6-3.1-5.7-5.7l2-2-1.3-4z"
        fill="none"
        strokeWidth="1.3"
        strokeLinejoin="round"
        className="stroke-brand-crimson"
      />
      <path d="M16 50.5H200" className="stroke-amber-800/25" strokeWidth="1" />
      {rows.map((r) => (
        <g key={r.y}>
          <rect x="16" y={r.y - 9} width="10" height="10" rx="1.5" fill="none" strokeWidth="1" className="stroke-navy-900/55" />
          <text x="34" y={r.y} fontSize="9" fontWeight={r.strong ? 700 : 400} className="fill-navy-900">
            {r.label}
          </text>
        </g>
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="stroke-navy-800">
        <path d="M18 117.6l2.6 2.8 5.2-6.2" strokeWidth="1.8" pathLength={1} className="j-ink" style={win(0.36, 0.46)} />
        <path
          d="M30 118c1-7.6 24-10.6 50-10.2s47 3.4 47 9-21 8.6-48 8.8-51-2.4-51-8.4 7-8.6 21-9.6"
          strokeWidth="1.2"
          pathLength={1}
          className="j-ink"
          style={win(0.48, 0.64)}
        />
        <path d="M17 152c5-3 8-5 10-3.5s-2 5 1 4.5 7-4 10-3.2-1 3.6 3 3 8-3.4 12-3.4 5 2 10 1.4 9-2.4 15-2.6 6 1.6 11 1" strokeWidth="1.2" pathLength={1} className="j-ink" style={win(0.6, 0.74)} />
        <path d="M17 172c4-2.6 7-4.4 9-3s-1.6 4.4 1.4 4 6-3.6 9-3-.8 3.2 2.6 2.8 7-3 11-3" strokeWidth="1.2" pathLength={1} className="j-ink" style={win(0.7, 0.82)} />
      </g>
    </svg>
  );
}

/** Zig-zag tear along the bottom of the fee memo (12 teeth). */
const MEMO_OUTLINE = (() => {
  let d = "M0 0H180V204";
  for (let k = 0; k < 12; k++) {
    const x = 180 - k * 15;
    d += `L${x - 7.5} 212L${x - 15} 204`;
  }
  return `${d}Z`;
})();

/** Step 3: the fee memo. Stamp duty at face value, the service charge shown separately, no amounts. */
function FeeMemo({ s }: { s: Scene["fee"] }) {
  return (
    <svg viewBox="0 0 180 212" overflow="visible" className="block h-auto w-full" aria-hidden="true" focusable="false">
      <path d={MEMO_OUTLINE} transform="translate(3 8)" className="fill-navy-950" opacity="0.55" />
      <path d={MEMO_OUTLINE} className="fill-white" />
      <rect x="16" y="14" width="26" height="2.4" className="fill-brand-crimson" />
      <text x="16" y="31" fontSize="10" fontWeight="700" letterSpacing="2" className="font-display fill-navy-900">
        {s.title}
      </text>
      <path d="M16 39.5H164M16 42.5H164" fill="none" strokeWidth="0.7" className="stroke-navy-900/35" />
      <g className="j-fade" style={win(0.28, 0.4)}>
        <text x="16" y="66" fontSize="8.6" className="fill-navy-900">
          {s.stampDuty}
        </text>
        <text x="164" y="66" textAnchor="end" fontSize="8.6" fontWeight="700" className="fill-teal-700">
          {s.stampDutyValue}
        </text>
        <path d="M16 75.5H164" strokeWidth="0.7" strokeDasharray="1.5 2.5" className="stroke-navy-900/30" />
      </g>
      <g className="j-fade" style={win(0.36, 0.48)}>
        <text x="16" y="94" fontSize="8.6" className="fill-navy-900">
          {s.serviceCharge}
        </text>
        <text x="164" y="94" textAnchor="end" fontSize="8.6" fontWeight="700" className="fill-teal-700">
          {s.serviceChargeValue}
        </text>
        <path d="M16 103.5H164" strokeWidth="0.7" strokeDasharray="1.5 2.5" className="stroke-navy-900/30" />
      </g>
      <g className="j-pop" style={win(0.5, 0.66)}>
        <rect x="16" y="122" width="148" height="24" rx="12" className="fill-teal-700" />
        <path d="M31.5 132.5v-2.2a3.5 3.5 0 0 1 7 0v2.2" fill="none" strokeWidth="1.3" strokeLinecap="round" className="stroke-white" />
        <rect x="29.5" y="132.5" width="11" height="8" rx="1.6" className="fill-white" />
        <text x="100" y="137.6" textAnchor="middle" fontSize="8.4" fontWeight="700" className="fill-white">
          {s.link}
        </text>
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="stroke-navy-800">
        <path d="M18 182c4-5 7-8 9-6s-2 7 1.5 6.4 6-6 9-5-1 5 2.6 4.4 7-4.4 10-4.2 3 2.6 8 2" strokeWidth="1.2" pathLength={1} className="j-ink" style={win(0.62, 0.76)} />
        <path d="M134 178l6 6.4 12-14.4" strokeWidth="2" pathLength={1} className="j-ink" style={win(0.74, 0.86)} />
      </g>
    </svg>
  );
}

/** Placeholder lines on the affidavit (viewBox in millimetres): [y, x-start, x-end]. */
const DOC_LINES: readonly (readonly [number, number, number])[] = [
  [86, 26, 188], [95, 18, 188], [104, 18, 150],
  [120, 26, 188], [129, 18, 176],
  [145, 26, 188], [154, 18, 188], [163, 18, 122],
];
const CLAUSES: readonly (readonly [number, string])[] = [[87.6, "1."], [121.6, "2."], [146.6, "3."]];

/** Step 4: the affidavit, tied with a navy treasury tag; written, signed and given its crimson seal. */
function Affidavit({ s }: { s: Scene["document"] }) {
  return (
    <>
      <span aria-hidden="true" className="doc-band absolute top-[4.7%] right-[6.7%] left-[6.7%] h-[10.1%] text-navy-900" />
      <svg viewBox="0 0 210 297" overflow="visible" className="relative block h-auto w-full text-navy-900" aria-hidden="true" focusable="false">
        <rect x="14" y="14" width="182" height="30" rx="1.5" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
        <rect x="83" y="20" width="44" height="18" rx="9" className="fill-white" />
        <rect x="83" y="20" width="44" height="18" rx="9" fill="none" stroke="currentColor" strokeWidth="0.45" opacity="0.4" />
        <text x="105" y="62" textAnchor="middle" fontSize="7.4" fontWeight="700" letterSpacing="2.6" className="font-display fill-navy-900">
          {s.title}
        </text>
        <path d="M86 67.5h38M92 70h26" stroke="currentColor" strokeWidth="0.45" opacity="0.75" />
        <g fontSize="5" fontWeight="700" className="font-display fill-navy-900" opacity="0.75">
          {CLAUSES.map(([y, mark]) => (
            <text key={mark} x="18" y={y}>
              {mark}
            </text>
          ))}
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5">
          {DOC_LINES.map(([y, x1, x2], k) => (
            <path key={y} d={`M${x1} ${y}H${x2}`} pathLength={1} className="j-ink" style={win(0.2 + k * 0.05, 0.32 + k * 0.05)} />
          ))}
        </g>
        {/* Treasury tag: two punched holes (the sleeve shows through) and a navy cord looped through them,
            sheathed in pale ink so it reads on the paper and on the dark glass alike. */}
        <g>
          <circle cx="8" cy="112" r="2.6" className="fill-navy-900" />
          <circle cx="8" cy="152" r="2.6" className="fill-navy-900" />
          <path d="M8 112C-9 115-12 149 8 152" fill="none" strokeWidth="2.8" strokeLinecap="round" className="stroke-ink-on-dark/80" />
          <path d="M8 112C-9 115-12 149 8 152" fill="none" strokeWidth="1.5" strokeLinecap="round" className="stroke-brand-navy" />
        </g>
        <path d="M18 258h66M126 258h66" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.4" />
        <path
          d="M22 250c4-7 7-13 10-11.5s-3.5 12.5 1 10.5 6-9.5 9-7-1 7 3 6 5-5.5 8-4.5 2.5 3.5 7.5 1.8 7-2.6 13-3.2"
          fill="none"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className="j-ink stroke-navy-800"
          style={win(0.62, 0.76)}
        />
      </svg>
      <span className="absolute right-[7%] bottom-[5%] w-[34%]" style={win(0.8, 0.94)}>
        <InkStamp text={s.stamp} id="journey-stamp" tone="crimson" className="j-stamp block h-auto w-full" />
      </span>
    </>
  );
}

/** Step 5: the dispatch envelope (airmail border in crimson and navy) and a frosted soft-copy tag. */
function Envelope({ s }: { s: Scene["dispatch"] }) {
  return (
    <svg viewBox="0 0 280 162" overflow="visible" className="block h-auto w-full" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="280" height="162" rx="4" className="fill-navy-100" />
      <rect x="5" y="5" width="270" height="152" rx="2" fill="none" strokeWidth="4" strokeDasharray="9 9" className="stroke-brand-crimson" />
      <rect x="5" y="5" width="270" height="152" rx="2" fill="none" strokeWidth="4" strokeDasharray="9 9" strokeDashoffset="9" className="stroke-brand-navy" />
      <text x="22" y="38" fontSize="9.4" fontWeight="700" fontStyle="italic" className="font-display fill-navy-800">
        {s.carrier}
      </text>
      <path d="M22 45.5h70" strokeWidth="0.8" className="stroke-navy-800/40" />
      <rect x="226" y="18" width="36" height="42" rx="1" fill="none" strokeWidth="1.4" strokeDasharray="0.1 3.2" strokeLinecap="round" className="stroke-navy-800/60" />
      <rect x="230" y="22" width="28" height="34" className="fill-white/70" />
      <path d="M235 32c3-3 6 3 9 0s6 3 9 0M235 39c3-3 6 3 9 0s6 3 9 0M235 46c3-3 6 3 9 0s6 3 9 0" fill="none" strokeWidth="0.9" className="stroke-teal-700/70" />
      <g fill="none" strokeWidth="1.3" strokeLinecap="round" className="stroke-navy-800">
        <path d="M184 30c6-5 12 5 18 0s12 5 18 0 12 5 18 0 12 5 18 0" pathLength={1} className="j-ink" style={win(0.46, 0.6)} />
        <path d="M184 40c6-5 12 5 18 0s12 5 18 0 12 5 18 0 12 5 18 0" pathLength={1} className="j-ink" style={win(0.5, 0.64)} />
        <path d="M184 50c6-5 12 5 18 0s12 5 18 0 12 5 18 0 12 5 18 0" pathLength={1} className="j-ink" style={win(0.54, 0.68)} />
      </g>
      <rect x="98" y="66" width="160" height="74" rx="3" className="fill-white" />
      <text x="110" y="84" fontSize="7.8" fontWeight="700" letterSpacing="1.6" className="fill-navy-900">
        {s.label}
      </text>
      <g className="j-fade" style={win(0.3, 0.44)} strokeWidth="2.2" strokeLinecap="round">
        <path d="M110 99H240M110 111H222M110 123H190" className="stroke-navy-900/25" />
      </g>
      <g className="j-pop" style={win(0.7, 0.86)} transform="rotate(-4 70 -6)">
        {/* Frosted tag: a soft drop shadow, a translucent white body, a bright rim and a top sheen. */}
        <rect x="-8" y="-14" width="164" height="22" rx="11" className="fill-navy-950/35" />
        <rect x="-8" y="-17" width="164" height="22" rx="11" className="fill-white/85" />
        <path d="M3 -16.2H145" strokeWidth="1" strokeLinecap="round" className="stroke-white" />
        <rect x="-8" y="-17" width="164" height="22" rx="11" fill="none" strokeWidth="0.8" className="stroke-brand-navy/20" />
        <rect x="2" y="-11" width="13" height="10" rx="1.6" fill="none" strokeWidth="1.2" className="stroke-teal-700" />
        <path d="M2.8 -10.2l5.7 4.4 5.7-4.4" fill="none" strokeWidth="1.2" strokeLinejoin="round" className="stroke-teal-700" />
        <text x="21" y="-2.6" fontSize="8.2" fontWeight="700" className="fill-navy-900">
          {s.softCopy}
        </text>
      </g>
    </svg>
  );
}

/** Each step's paper, in step order: its frame (paper colour, shape, shadow), sleeve size and
    resting tilt. `size` is the glass sleeve's maximum width (the paper's old width plus the sleeve
    padding, so every paper keeps its size). `phone` is the sleeve's width below lg as a share of the
    text column (PAGE_PLAN-09 W1), so every paper keeps its proportions next to the others and leaves
    room for the left/right alternation. `room` is extra top padding where a paper's art reaches up
    towards the caption (the envelope's soft-copy tag). */
const PAPERS: readonly {
  frame: string;
  size: string;
  phone: string;
  room?: string;
  tilt: number;
  turn: number;
  render: (scene: Scene) => ReactNode;
}[] = [
  { frame: `overflow-clip rounded-md bg-white ${PAPER_SHADOW}`, size: "max-w-[22rem]", phone: "max-lg:w-[94%]", tilt: -3, turn: -6, render: (s) => <EnquirySlip s={s.enquiry} /> },
  { frame: `overflow-clip rounded-[3px] bg-amber-50 ${PAPER_SHADOW}`, size: "max-w-[19rem]", phone: "max-lg:w-[86%]", tilt: 3, turn: 7, render: (s) => <PhoneSlip s={s.phone} /> },
  { frame: "", size: "max-w-[16.5rem]", phone: "max-lg:w-[76%]", tilt: -3, turn: -8, render: (s) => <FeeMemo s={s.fee} /> },
  { frame: `relative rounded-[3px] bg-white ${PAPER_SHADOW}`, size: "max-w-[16rem]", phone: "max-lg:w-[74%]", tilt: 2.5, turn: 5, render: (s) => <Affidavit s={s.document} /> },
  { frame: `rounded-[4px] ${PAPER_SHADOW}`, size: "max-w-[23rem]", phone: "max-lg:w-[94%]", room: "pt-14 lg:pt-16", tilt: -2.5, turn: 8, render: (s) => <Envelope s={s.dispatch} /> },
];

/**
 * The paper for step `index`, mounted in its glass sleeve. `side` is where it sits from lg; below lg
 * it sits on the opposite side of the text column (process-flow.tsx), so the papers alternate there
 * too. The sleeve stays straight and still; the paper lands into it from the side it sits on at each
 * width (`--fx-lg` / `--fx-sm`, home.css).
 */
export function StepPaper({ scene, index, side }: { scene: Scene; index: number; side: "left" | "right" }) {
  const paper = PAPERS[index];
  if (!paper) return null;
  const style = { "--fx-lg": side === "left" ? -0.8 : 0.8, "--fx-sm": side === "left" ? 0.8 : -0.8, "--fy": 0.6, "--fr": `${paper.turn}deg` } as CSSProperties;
  return (
    <div aria-hidden="true" className={`journey-paper w-full ${paper.phone} ${paper.size}`}>
      <div className="journey-drift">
        <div className={`glass-card-dark how-sleeve relative rounded-2xl px-4 pb-5 sm:px-5 lg:px-6 lg:pb-6 ${paper.room ?? "pt-10 lg:pt-11"}`}>
          <span className="absolute top-3.5 left-4 font-mono text-[10px] leading-none font-medium tracking-[0.16em] text-ink-on-dark/55 uppercase sm:left-5 lg:top-4 lg:left-6">
            {scene.captions[index]}
          </span>
          <div className="journey-art" style={style}>
            <span className="how-contact" />
            <div className="relative">
              <div className={paper.frame} style={{ transform: `rotate(${paper.tilt}deg)` }}>
                {paper.render(scene)}
              </div>
            </div>
          </div>
          {/* The glass front: a diagonal sheen crosses it on hover (home.css). */}
          <span className="how-sheen" />
        </div>
      </div>
    </div>
  );
}