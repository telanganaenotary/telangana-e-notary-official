// Bespoke editorial SVG scenes (docs/11 Amendment A2, §10.4, §10.7). Each stands in for a photo
// slot in src/data/home-media.ts, inside the same frame, until a real photo is dropped in.
//
// Honesty rules: placeholder bars only, never legible legal text, serial numbers, codes, emblems,
// judges, police or government buildings. Colours are the locked tokens (fills via Tailwind
// classes; gradient stops repeat the token hex values). Crimson appears only as small details: a
// ribbon bookmark, a stamp-paper tint, a seal ring, a tag string, an origin beacon. Decorative:
// every scene is aria-hidden.

import { staggerIndex } from "@/components/ui/reveal";

const SCENE = "absolute inset-0 size-full";

/** Placeholder text bars: [x, y, width]. */
function Bars({ rows, className = "fill-navy-900/12", h = 5 }: { rows: readonly (readonly [number, number, number])[]; className?: string; h?: number }) {
  return (
    <g className={className}>
      {rows.map(([x, y, w]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={h / 2} />
      ))}
    </g>
  );
}

/**
 * Layered stationery on a daylight glass desk: "Built for busy workdays" (Who we work with, left
 * card; Stitch "Who We Work With", 2026-12). A navy folio and a white second sheet under a stamp
 * paper with a pale crimson-50 header, a rose guilloche band, hairline clause rules, a plain
 * signature rule (no squiggle), a Brand Crimson ribbon, a crimson seal impression (rings only: no
 * tick, no emblem, nothing that reads as a certificate) and a navy and brushed-metal pen.
 * Static: the card's motion is CSS on the HTML layers above it (home.css `.aud-*`). Depth comes
 * from offset translucent rects and soft floor ellipses, never SVG filters. Drawn on a 520 x 232
 * view box (the stage's desktop shape) and sliced, so phones crop the sides, never the stack.
 */
export function StationeryScene() {
  return (
    <svg viewBox="0 0 520 232" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className={SCENE}>
      <defs>
        <linearGradient id="scene-sta-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F8FAFC" />
          <stop offset="1" stopColor="#E6EDF5" />
        </linearGradient>
        <radialGradient id="scene-sta-light" cx="0.3" cy="0.15" r="0.7">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="scene-sta-floor" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0F2942" stopOpacity="0.18" />
          <stop offset="1" stopColor="#0F2942" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scene-sta-barrel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E3A5F" />
          <stop offset="0.55" stopColor="#0F2942" />
          <stop offset="1" stopColor="#081422" />
        </linearGradient>
        <linearGradient id="scene-sta-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F1F5FA" />
          <stop offset="0.5" stopColor="#64748B" />
          <stop offset="1" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>
      <rect width="520" height="232" fill="url(#scene-sta-bg)" />
      <g className="stroke-navy-900/5" strokeWidth={1}>
        <path d="M0 46H520M0 92H520M0 138H520M0 184H520M65 0V232M130 0V232M195 0V232M260 0V232M325 0V232M390 0V232M455 0V232" />
      </g>
      <rect width="520" height="232" fill="url(#scene-sta-light)" />

      {/* Frosted glass desk mat and the soft floor shadow under the stack */}
      <rect x="42" y="18" width="436" height="196" rx="14" className="fill-white/50 stroke-white" />
      <ellipse cx="236" cy="214" rx="140" ry="12" fill="url(#scene-sta-floor)" />

      {/* Navy folio under the papers */}
      <g transform="rotate(-4 218 128)">
        <rect x="120" y="42" width="190" height="184" rx="6" className="fill-navy-900/10" />
        <rect x="116" y="34" width="190" height="184" rx="6" className="fill-navy-900" />
        <path d="M126 52h170" className="stroke-white/12" strokeWidth={1} />
      </g>

      {/* Second sheet */}
      <g transform="rotate(3 252 126)">
        <rect x="151" y="36" width="196" height="186" rx="6" className="fill-navy-900/8" />
        <rect x="148" y="30" width="196" height="186" rx="6" className="fill-surface-alt stroke-border-subtle" />
        <Bars rows={[[172, 54, 90], [172, 66, 144], [172, 76, 128]]} className="fill-navy-900/10" h={3} />
      </g>

      {/* Stamp paper on top */}
      <g transform="rotate(-1.5 232 128)">
        <rect x="136" y="31" width="204" height="194" rx="6" className="fill-navy-900/10" />
        <rect x="132" y="24" width="204" height="194" rx="6" className="fill-white stroke-border-subtle" />
        <path d="M138 24h192a6 6 0 0 1 6 6v32H132V30a6 6 0 0 1 6-6Z" className="fill-crimson-50" />
        <g fill="none" className="stroke-crimson-300/70" strokeWidth={0.9}>
          <path d={wave(140, 328, 34, 3.5, 12)} />
          <path d={wave(140, 328, 41, -3.5, 12)} />
          <path d={wave(140, 328, 48, 3.5, 12)} />
        </g>
        <circle cx="234" cy="41" r="10" className="fill-white stroke-seal/35" strokeWidth={1} />
        <circle cx="234" cy="41" r="5" className="fill-seal/15 stroke-seal/45" strokeWidth={0.9} />
        <path d="M132 62h204" className="stroke-crimson-300/60" strokeWidth={1} />

        {/* Title, sub-title and hairline clause rules */}
        <rect x="190" y="74" width="88" height="5" rx="2.5" className="fill-navy-900/75" />
        <rect x="206" y="84" width="56" height="2.5" rx="1.25" className="fill-navy-900/25" />
        <Bars rows={[[154, 100, 160], [154, 110, 160], [154, 120, 122], [154, 136, 160], [154, 146, 144], [154, 156, 98]]} className="fill-navy-900/12" h={3} />

        {/* Plain signature rule and the signatory's name bar */}
        <rect x="154" y="180" width="44" height="3" rx="1.5" className="fill-navy-900/35" />
        <path d="M154 192h76" className="stroke-navy-900/25" strokeWidth={1} />

        {/* Crimson seal impression: concentric rings only */}
        <circle cx="284" cy="184" r="18" className="fill-brand-crimson-light stroke-seal/75" strokeWidth={1.25} />
        <circle cx="284" cy="184" r="13.5" fill="none" className="stroke-seal/45" strokeWidth={0.9} strokeDasharray="2.5 2" />
        <circle cx="284" cy="184" r="6" className="fill-seal/15 stroke-seal/60" strokeWidth={1} />

        {/* Ribbon bookmark */}
        <path d="M300 24v34l6.5-5 6.5 5V24Z" className="fill-seal" />
      </g>

      {/* Navy and brushed-metal fountain pen, with its contact shadow */}
      <g transform="rotate(-28 386 154)">
        <rect x="345" y="155" width="124" height="10" rx="5" className="fill-navy-900/12" />
        <rect x="342" y="148" width="124" height="10" rx="5" fill="url(#scene-sta-barrel)" />
        <path d="m342 149-22 4 22 4Z" fill="url(#scene-sta-metal)" />
        <path d="M320 153h11" className="stroke-navy-900" strokeWidth={1} />
        <rect x="424" y="147.5" width="4.5" height="11" rx="1" fill="url(#scene-sta-metal)" />
        <rect x="431" y="145" width="24" height="2.8" rx="1.4" fill="url(#scene-sta-metal)" />
      </g>
    </svg>
  );
}

/**
 * Time-zone meridians, a wireframe globe and signal arcs from Hyderabad to NRIs around the world:
 * three named example cities and unnamed dots on every side of the globe (including east of
 * India), so the three names never read as the only places served. The "Worldwide" and
 * "Hyderabad · IST" labels are HTML glass pills over the scene (audience-showcase.tsx).
 * No backdrop of its own: it sits on the recessed dark glass stage, and `overflow: visible` lets
 * the meridians and the teal glow run past the view box into the stage's side bands.
 * Ambient loop (home.css `.scene-loop[data-live]`, started by the SceneLoop island): the dashed
 * arcs flow towards Hyderabad, a bright pulse leaves each named city in turn and travels its arc,
 * the city pings as it leaves, the unnamed dots ping between those legs, and the Hyderabad beacon
 * ripples as each pulse lands. Pulses, pings and the ripple are invisible at rest, so without the
 * loop the scene is the static picture. The beacon sits at (352, 150): 73.33 % across, 55.56 % down.
 */
export function MeridianScene({ cities: labels }: { cities: readonly [string, string, string] }) {
  // West to east, roughly by longitude: New York, London, Dubai (labels from the dictionary).
  const cities = [
    { x: 64, y: 168, label: labels[0], above: false },
    { x: 156, y: 104, label: labels[1], above: true },
    { x: 226, y: 200, label: labels[2], above: false },
  ] as const;
  // Unnamed NRI locations, roughly west to east: North American west coast, Canada, Europe, East
  // Africa, Japan, South-East Asia, Australia. `i` is the ping delay in legs, set between the named
  // cities' pings (0, 1, 2). `lift` keeps short arcs low. The bottom-right corner stays clear for
  // the pause toggle.
  const dots = [
    { x: 28, y: 122, i: 0.5, lift: 70 },
    { x: 102, y: 142, i: 1.5, lift: 70 },
    { x: 204, y: 94, i: 2.5, lift: 70 },
    { x: 176, y: 246, i: 0.25, lift: 70 },
    { x: 444, y: 92, i: 1.25, lift: 40 },
    { x: 420, y: 206, i: 2.25, lift: 35 },
    { x: 396, y: 244, i: 0.75, lift: 40 },
  ] as const;
  const origin = { x: 352, y: 150 };
  // Each arc starts at Hyderabad and ends at the place; the pulses run it backwards (place to Hyderabad).
  const arc = (c: { x: number; y: number }, lift = 70) => `M${origin.x} ${origin.y}Q${(origin.x + c.x) / 2} ${Math.min(origin.y, c.y) - lift} ${c.x} ${c.y}`;
  const meridians = Array.from({ length: 21 }, (_, i) => `M${-160 + i * 40} -120V390`).join("");
  return (
    <svg viewBox="0 0 480 270" overflow="visible" aria-hidden="true" focusable="false" className={SCENE}>
      <defs>
        <radialGradient id="scene-nri-glow" gradientUnits="userSpaceOnUse" cx="352" cy="150" r="230">
          <stop offset="0" stopColor="#0D9488" stopOpacity="0.32" />
          <stop offset="1" stopColor="#0D9488" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-160" y="-120" width="800" height="510" fill="url(#scene-nri-glow)" />

      {/* Time-zone meridians, running past the view box into the stage's side bands */}
      <path d={meridians} className="stroke-white/6" strokeWidth={1} />

      {/* Globe */}
      <g fill="none" className="stroke-white/18" strokeWidth={1.25}>
        <circle cx="352" cy="150" r="112" className="fill-navy-950/40" />
        <ellipse cx="352" cy="150" rx="40" ry="112" />
        <ellipse cx="352" cy="150" rx="80" ry="112" />
        <path d="M240 150H464" />
        <path d="M252 100c60 14 140 14 200 0M252 200c60-14 140-14 200 0" />
      </g>

      {/* Faint arcs to the unnamed places (same 5 + 6 dash period, so the flow keyframe fits) */}
      <g fill="none" className="nri-arcs stroke-teal-300/30" strokeWidth={1} strokeLinecap="round" strokeDasharray="5 6">
        {dots.map((d) => (
          <path key={`${d.x}-${d.y}`} d={arc(d, d.lift)} />
        ))}
      </g>
      {dots.map((d) => (
        <g key={`${d.x}-${d.y}`}>
          <circle cx={d.x} cy={d.y} r="5" className="nri-ping fill-none stroke-teal-300" strokeWidth={1.25} style={staggerIndex(d.i)} />
          <circle cx={d.x} cy={d.y} r="5" className="fill-teal-300/15" />
          <circle cx={d.x} cy={d.y} r="2.5" className="fill-teal-300/80" />
        </g>
      ))}

      {/* Signal arcs, origin to each city (the group's dash offset flows in the loop) */}
      <g fill="none" className="nri-arcs stroke-teal-300" strokeWidth={1.75} strokeLinecap="round" strokeDasharray="5 6">
        {cities.map((c) => (
          <path key={c.label} d={arc(c)} />
        ))}
      </g>
      {/* Travelling pulses: one short dash per arc (pathLength 1), hidden at rest */}
      <g fill="none" className="stroke-white" strokeWidth={3} strokeLinecap="round">
        {cities.map((c, i) => (
          <path key={c.label} d={arc(c)} pathLength={1} strokeDasharray="0.1 2" className="nri-pulse" style={staggerIndex(i)} />
        ))}
      </g>
      {cities.map((c, i) => (
        <g key={c.label}>
          <circle cx={c.x} cy={c.y} r="9" className="nri-ping fill-none stroke-teal-300" strokeWidth={1.5} style={staggerIndex(i)} />
          <circle cx={c.x} cy={c.y} r="9" className="fill-teal-300/20" />
          <circle cx={c.x} cy={c.y} r="4" className="fill-teal-300" />
          <text x={c.x} y={c.above ? c.y - 18 : c.y + 28} textAnchor="middle" className="fill-ink-on-dark font-sans" fontSize="14" fontWeight="600">
            {c.label}
          </text>
        </g>
      ))}

      {/* Hyderabad beacon: concentric Brand Crimson rings. The ripple ring is hidden at rest. */}
      <circle cx={origin.x} cy={origin.y} r="15" className="nri-ripple fill-none stroke-seal-bright" strokeWidth={2} />
      <circle cx={origin.x} cy={origin.y} r="24" fill="none" className="stroke-seal-bright/25" strokeWidth={1} />
      <circle cx={origin.x} cy={origin.y} r="15" className="fill-seal/25" />
      <circle cx={origin.x} cy={origin.y} r="6" className="fill-seal stroke-white" strokeWidth={2} />
    </svg>
  );
}

/** A gentle guilloche wave across [x0, x1] at height y: the security band on stamp paper. */
function wave(x0: number, x1: number, y: number, amp: number, half = 6): string {
  const steps = Math.floor((x1 - x0) / half);
  return `M${x0} ${y}q${half / 2} ${-amp} ${half} 0` + `t${half} 0`.repeat(Math.max(0, steps - 1));
}
