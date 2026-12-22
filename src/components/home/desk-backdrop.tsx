import type { ReactNode } from "react";

// Hero desk backdrop, "proof table" (owner request 2026-12): the surface under the living-document
// paper stack. Rendered inside `.doc-panel`, which is aria-hidden, clipped and behind the stack, so
// nothing here is announced, focusable or able to cover the papers or the note.
//
// Layers, back to front (styles in home.css, "Hero desk backdrop"):
// - `.desk-wash`: white top light, a teal counter-glow in the lower left and a faint inner vignette.
// - `.desk-glow`: the warm crimson light behind the stamp paper (crimson-300 / crimson-100 only).
// - `.desk-halo`: a soft rose backlight that hugs the fanned papers' outline.
// - `.desk-grid`: cutting-mat grid, 24 px minor and 96 px major lines with dots at the major
//   intersections, faded toward the edges by a radial mask centred on the stack.
// - `.desk-impression`: a red rubber-stamp impression (rims, the service words from home.ts, a
//   beaded and a milled ring, a star) as three rings that turn slowly in alternating directions
//   from lg while the hero loop is live. Services wording only: no government, department or place
//   name, no emblem, no wheel (product guardrail 1). Ink realism is static: uneven pressure and
//   wear specks in a mask, and one shared ink-bleed filter.
// - Drafting details: rulers on the top and left edges and a registration mark.
//
// The geometry is computed once at module load (server component, prerendered): no client code.
// The focus boxes mirror the paper stack's box (living-document.tsx `.doc-stack`) in panel
// coordinates: the panel starts 24 px below the desk top, and from lg it runs `--hero-bleed` past
// the desk's right edge, so `.desk-frame` subtracts that bleed again.

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
const TAU = 2 * Math.PI;

/** Deterministic pseudo-random numbers (LCG), so the prerendered markup never changes. */
function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Ink wear: specks where the rubber did not print, inside the ring band [rMin, rMax]. */
function wearSpecks(seed: number, count: number, rMin: number, rMax: number) {
  const rnd = random(seed);
  return Array.from({ length: count }, () => {
    const t = rnd() * TAU;
    const rho = rMin + (rMax - rMin) * rnd();
    return { cx: n1(rho * Math.cos(t)), cy: n1(rho * Math.sin(t)), r: n1(1.2 + rnd() * rnd() * 7) };
  });
}

/** A full circle as a path, starting at the top and running clockwise (text reads upright on top). */
const circlePath = (r: number) => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}`;

/** Five-point star centred on 0 0. */
function starPath(outer: number, inner: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const t = (i / 10) * TAU - Math.PI / 2;
    const rho = i % 2 === 0 ? outer : inner;
    return `${n1(rho * Math.cos(t))} ${n1(rho * Math.sin(t))}`;
  });
  return `M${points.join("L")}Z`;
}

/** Ring geometry in viewBox units (-500..500). Text sits on a baseline below the band's centre. */
const TEXT_BASELINE = 409;
const TEXT_SIZE = 40;
const BEAD_R = 352;
const BEADS = 96;
const TICK_R = 296;
const TICKS = 150;

/** The three stamp rings: each its own SVG layer (it turns on the compositor), with its own wear. */
const LAYERS = [
  { id: "desk-ring-outer", specks: wearSpecks(11, 150, 372, 482), opacity: 0.34 },
  { id: "desk-ring-mid", specks: wearSpecks(23, 90, 286, 362), opacity: 0.28 },
  { id: "desk-ring-core", specks: wearSpecks(37, 70, 0, 268), opacity: 0.3 },
] as const;

const STAR = starPath(118, 48);

/**
 * One stamp ring. Ink: crimson, a luminance mask for uneven pressure (fainter toward one corner)
 * and wear specks, and the shared static ink-bleed filter for rough edges. Decorative only.
 */
function InkRing({ index, children, defs }: { index: number; children: ReactNode; defs?: ReactNode }) {
  const layer = LAYERS[index];
  if (!layer) return null;
  const { id, specks, opacity } = layer;
  return (
    <svg viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false" className={`desk-ring ${id} absolute inset-0 size-full`}>
      <defs>
        {defs}
        <linearGradient id={`${id}-press`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.5" stopColor="#fff" />
          <stop offset="1" stopColor="#777" />
        </linearGradient>
        <mask id={`${id}-wear`} maskUnits="userSpaceOnUse" x="-500" y="-500" width="1000" height="1000">
          <rect x="-500" y="-500" width="1000" height="1000" fill={`url(#${id}-press)`} />
          <g fill="#000">
            {specks.map((s, i) => (
              <circle key={i} cx={s.cx} cy={s.cy} r={s.r} />
            ))}
          </g>
        </mask>
      </defs>
      <g filter="url(#desk-ink-bleed)" opacity={opacity}>
        <g mask={`url(#${id}-wear)`} className="fill-crimson-700 stroke-crimson-700">
          {children}
        </g>
      </g>
    </svg>
  );
}

/** Rubber-stamp impression: outer rims and the service words, a beaded and a milled ring, a star. */
function RubberStamp({ words }: { words: readonly string[] }) {
  const label = `${words.join(" \u2605 ")} \u2605 `.repeat(2).trimEnd();
  const textLength = n1(TAU * TEXT_BASELINE * 0.985);
  return (
    <>
      <InkRing
        index={0}
        defs={
          <>
            {/* Static ink bleed shared by the three rings (rough, slightly spread edges). */}
            <filter id="desk-ink-bleed" x="-3%" y="-3%" width="106%" height="106%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5" result="grain" />
              <feDisplacementMap in="SourceGraphic" in2="grain" scale="5" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <path id="desk-ring-text-arc" d={circlePath(TEXT_BASELINE)} />
          </>
        }
      >
        <circle r="474" fill="none" strokeWidth="11" />
        {/* A faint second print of the rim, as when the stamp rocks on the paper. */}
        <circle cx="3" cy="-2.5" r="474" fill="none" strokeWidth="3" opacity="0.35" />
        <circle r="456" fill="none" strokeWidth="3" />
        <text fontSize={TEXT_SIZE} fontWeight="800" stroke="none" className="font-sans">
          <textPath href="#desk-ring-text-arc" textLength={textLength} lengthAdjust="spacing">
            {label}
          </textPath>
        </text>
        <circle r="392" fill="none" strokeWidth="3" />
        <circle r="380" fill="none" strokeWidth="7" />
      </InkRing>
      <InkRing index={1}>
        <circle r={BEAD_R} fill="none" strokeWidth="11" strokeLinecap="round" strokeDasharray={`0 ${n1((TAU * BEAD_R) / BEADS)}`} />
        <circle r="332" fill="none" strokeWidth="2.5" />
        <circle r={TICK_R} fill="none" strokeWidth="22" strokeDasharray={`3 ${n1((TAU * TICK_R) / TICKS - 3)}`} />
        <circle r="272" fill="none" strokeWidth="2.5" />
      </InkRing>
      <InkRing index={2}>
        <circle r="252" fill="none" strokeWidth="6" />
        <circle r="238" fill="none" strokeWidth="2" />
        <circle r="160" fill="none" strokeWidth="3" />
        <path d={STAR} stroke="none" />
      </InkRing>
    </>
  );
}

/** Printer's registration mark: a ring and a crosshair. */
function RegistrationMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="desk-mark absolute top-4 right-4 hidden size-6 text-navy-900 sm:block">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <circle cx="12" cy="12" r="6.5" />
        <path d="M12 1v22M1 12h22" />
      </g>
      <circle cx="12" cy="12" r="2.2" className="fill-crimson-700" />
    </svg>
  );
}

/** The paper stack's box in panel coordinates (see the header note). */
const STACK_BOX = "absolute top-7 right-[5%] aspect-[210/297] w-[50%] max-[359px]:w-[46%] sm:top-12 sm:w-[52%] lg:top-16 lg:w-[50%]";

/** Layers under the grid. */
export function DeskUnderlay() {
  return (
    <>
      <span className="desk-wash absolute inset-0" />
      <div className="desk-frame absolute inset-y-0 left-0">
        <div className={STACK_BOX}>
          <span className="desk-glow absolute" />
          <span className="desk-halo absolute" />
        </div>
      </div>
      <div className="desk-grid absolute inset-0" />
    </>
  );
}

/** Layers over the grid (still behind the paper stack). */
export function DeskOverlay({ stampWords }: { stampWords: readonly string[] }) {
  return (
    <>
      <div className="desk-frame absolute inset-y-0 left-0">
        <div className={STACK_BOX}>
          <div className="desk-impression absolute">
            <RubberStamp words={stampWords} />
          </div>
        </div>
        <RegistrationMark />
      </div>
      <span className="desk-ruler-x absolute inset-x-0 top-0 h-3" />
      <span className="desk-ruler-y absolute inset-y-0 left-0 w-3" />
    </>
  );
}
