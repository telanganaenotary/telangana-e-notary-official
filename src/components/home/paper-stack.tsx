import type { CSSProperties } from "react";
import { InkStamp } from "@/components/ui/ink-stamp";
import type { HomeDictionary } from "@/lib/i18n/types";

// Hero paper stack (docs/11 §6 item 00, D4): three generic sheets drawn in inline SVG on white
// paper cards, plus the navy ink stamp. Decorative only, so the whole stack is aria-hidden.
//
// Honesty rules (docs/11 §10.4): placeholder lines and plain document-type titles only. No serial
// numbers, codes, holograms, emblems, values, names or addresses. The stamp-paper sheet is a
// generic guilloche band with an empty frame, not a copy of any real instrument.
//
// Motion (src/styles/hero.css): after first paint the back sheets fan out, the affidavit lines draw,
// then the stamp lands. The resting state below is the finished state, so reduced motion and
// browsers without scroll-driven animation support show the complete illustration.

type Art = HomeDictionary["hero"]["art"];

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const LINE = { fill: "none", strokeWidth: 2.4, strokeLinecap: "round" } as const;

/**
 * Affidavit clause lines that draw in order: [y, x-start, x-end]. Clause numbers sit at x 20.
 * The deponent signature sits at y 170-190, above the area the Quick actions card overlaps.
 */
const AFFIDAVIT_LINES: readonly (readonly [number, number, number])[] = [
  [74, 33, 180], [85, 20, 180], [96, 20, 136],
  [114, 33, 180], [125, 20, 166],
  [143, 33, 180], [154, 20, 150],
];

function SheetTitle({ children }: { children: string }) {
  return (
    <>
      <text x="100" y="37" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="3" className="font-display fill-navy-900">
        {children}
      </text>
      <path d="M78 46h44M86 50h28" stroke="currentColor" strokeWidth="1" opacity="0.45" />
    </>
  );
}

function AffidavitSheet({ title }: { title: string }) {
  return (
    <svg viewBox="0 0 200 270" focusable="false" className="text-navy-900">
      <SheetTitle>{title}</SheetTitle>
      <g fontSize="8" fontWeight="700" className="font-display fill-navy-900" opacity="0.55">
        <text x="20" y="77">1.</text>
        <text x="20" y="117">2.</text>
        <text x="20" y="146">3.</text>
      </g>
      <g stroke="currentColor" strokeOpacity="0.2">
        {AFFIDAVIT_LINES.map(([y, x1, x2], i) => (
          <path key={y} {...LINE} pathLength={1} d={`M${x1} ${y}H${x2}`} className="ink-line" style={delay(650 + i * 110)} />
        ))}
        <path {...LINE} strokeWidth={1.4} d="M20 190H84" />
      </g>
      <path
        {...LINE}
        strokeWidth={1.6}
        pathLength={1}
        className="ink-line is-signature stroke-navy-800"
        style={delay(1450)}
        d="M24 182c5-8 9-15 12-13s-4 15 1 12 7-11 10-8-1 8 3 7 6-6 9-5 3 4 8 2 7-3 14-4"
      />
    </svg>
  );
}

function AgreementSheet({ title }: { title: string }) {
  return (
    <svg viewBox="0 0 200 270" focusable="false" className="text-navy-900">
      <SheetTitle>{title}</SheetTitle>
      <g stroke="currentColor" strokeOpacity="0.16" {...LINE}>
        <path d="M20 74H180M20 85H180M20 96H150" />
        <path d="M20 116H94M106 116H180M20 127H94M106 127H180M20 138H80M106 138H160" />
        <path d="M20 158H180M20 169H180M20 180H124" />
        <path strokeWidth={1.4} d="M20 236H86M114 236H180" />
      </g>
    </svg>
  );
}

function StampPaperSheet() {
  return (
    <>
      <div className="sheet-band guilloche-fill" />
      <svg viewBox="0 0 200 270" focusable="false" className="text-navy-900">
        <g fill="none" stroke="currentColor">
          <rect x="12" y="14" width="176" height="84" rx="3" strokeOpacity="0.28" />
          <rect x="136" y="28" width="38" height="56" rx="3" strokeOpacity="0.32" />
        </g>
        <g stroke="currentColor" strokeOpacity="0.16" {...LINE}>
          <path d="M20 128H180M20 139H180M20 150H180M20 161H140M20 179H180M20 190H118" />
        </g>
      </svg>
    </>
  );
}

export function PaperStack({ art, className }: { art: Art; className?: string }) {
  return (
    <div aria-hidden="true" className={className ? `paper-stack ${className}` : "paper-stack"}>
      <div className="sheet sheet-back" style={delay(120)}>
        <StampPaperSheet />
      </div>
      <div className="sheet sheet-mid" style={delay(200)}>
        <AgreementSheet title={art.agreementTitle} />
      </div>
      <div className="sheet sheet-front">
        <AffidavitSheet title={art.affidavitTitle} />
      </div>
      <InkStamp id="hero-stamp" text={art.stampText} className="paper-stamp" />
    </div>
  );
}
