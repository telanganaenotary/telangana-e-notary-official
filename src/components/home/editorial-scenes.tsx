// Bespoke editorial SVG scenes (docs/11 Amendment A2, §10.4, §10.7). Each stands in for a photo
// slot in src/data/home-media.ts, inside the same 16:9 frame, until a real photo is dropped in.
//
// Honesty rules: placeholder bars only, never legible legal text, serial numbers, codes, emblems,
// judges, police or government buildings. Colours are the locked tokens (fills via Tailwind
// classes; gradient stops repeat the token hex values). Crimson appears only as small details: a
// ribbon bookmark, a tag string, an origin pin. Decorative: every scene is aria-hidden.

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
 * Desk with layered papers, a pen and a phone mid-call: "Built for busy workdays".
 * Scroll motion (home.css `.desk-scene`): as the card crosses the viewport the layers settle into
 * place at different depths, the bookmark drops in, the phone buzzes with two call waves, and the
 * pen signs, hops to the box and draws the tick before it returns to rest. Each moving
 * layer is an attribute-free wrapper `<g class="desk-*">`, so the CSS `translate` / `rotate` never
 * replace the static `transform` attributes inside. Resting markup is the finished scene.
 */
export function DeskScene() {
  return (
    <svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className={`${SCENE} desk-scene`}>
      <defs>
        <linearGradient id="scene-desk-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F1F5FA" />
          <stop offset="1" stopColor="#E6EDF5" />
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#scene-desk-bg)" />
      <g className="stroke-navy-900/5" strokeWidth={1}>
        <path d="M0 60H480M0 120H480M0 180H480M0 240H480M80 0V270M160 0V270M240 0V270M320 0V270M400 0V270" />
      </g>

      {/* Desk mat */}
      <rect x="54" y="30" width="372" height="222" rx="16" className="fill-white/60 stroke-navy-900/8" />

      {/* Teal folder under the papers */}
      <g className="desk-folder">
        <g transform="rotate(-9 150 160)">
          <path d="M78 82h52l10 12h84a8 8 0 0 1 8 8v120a8 8 0 0 1-8 8H78a8 8 0 0 1-8-8V90a8 8 0 0 1 8-8Z" className="fill-teal-700" />
          <path d="M70 108h162" className="stroke-teal-800" strokeWidth={2} />
        </g>
      </g>

      {/* Back sheet */}
      <g className="desk-back">
        <g transform="rotate(5 262 140)">
          <rect x="186" y="40" width="148" height="194" rx="4" className="fill-navy-900/8" transform="translate(4 5)" />
          <rect x="186" y="40" width="148" height="194" rx="4" className="fill-white stroke-border-subtle" />
          <Bars rows={[[206, 66, 70], [206, 84, 104], [206, 98, 104], [206, 112, 86], [206, 132, 104], [206, 146, 64]]} />
        </g>
      </g>

      {/* Front sheet with signature line and a crimson ribbon bookmark */}
      <g className="desk-front">
        <g transform="rotate(-3 228 156)">
          <rect x="150" y="58" width="158" height="200" rx="4" className="fill-navy-900/10" transform="translate(5 6)" />
          <rect x="150" y="58" width="158" height="200" rx="4" className="fill-white stroke-border-subtle" />
          <rect x="190" y="78" width="78" height="7" rx="3.5" className="fill-navy-900/70" />
          <rect x="206" y="91" width="46" height="3" rx="1.5" className="fill-navy-900/25" />
          <Bars rows={[[170, 110, 118], [170, 124, 118], [170, 138, 92], [170, 158, 118], [170, 172, 104], [170, 186, 70]]} />
          <path d="M170 232h62" className="stroke-navy-900/30" strokeWidth={1.5} />
          <path d="M174 226c5-9 10-15 13-13s-4 13 1 11 7-10 10-8-1 8 3 7 6-6 9-5 3 4 9 2" pathLength={1} fill="none" className="desk-sign stroke-navy-800" strokeWidth={1.75} strokeLinecap="round" />
          <rect x="246" y="214" width="42" height="24" rx="4" className="fill-teal-50 stroke-teal-700/40" />
          <path d="m258 226 4 4 9-9" pathLength={1} fill="none" className="desk-tick stroke-teal-700" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M282 58v30l6-5 6 5V58Z" className="desk-ribbon fill-seal" />
        </g>
      </g>

      {/* Fountain pen (its nib rests near 301, 236 in scene units) */}
      <g className="desk-pen">
        <g transform="rotate(-36 356 196)">
          <rect x="312" y="190" width="112" height="12" rx="6" className="fill-navy-900" />
          <path d="M312 190.5 288 196l24 5.5Z" className="fill-navy-800" />
          <path d="M288 196h10" className="stroke-teal-300" strokeWidth={1.25} />
          <rect x="392" y="189" width="5" height="14" rx="1" className="fill-teal-brand" />
          <rect x="398" y="186" width="22" height="3.5" rx="1.75" className="fill-navy-800" />
        </g>
      </g>

      {/* Phone mid-call */}
      <g className="desk-phone">
        <g transform="rotate(9 392 92)">
          <rect x="364" y="40" width="58" height="104" rx="11" className="fill-navy-900" />
          <rect x="369.5" y="48" width="47" height="88" rx="7" className="fill-teal-50" />
          {/* Incoming-call waves: hidden at rest, they ripple once as the phone lands */}
          <circle cx="393" cy="80" r="14" className="desk-call fill-none stroke-teal-700" strokeWidth={1.5} />
          <circle cx="393" cy="80" r="14" className="desk-call desk-call-2 fill-none stroke-teal-700" strokeWidth={1.5} />
          <circle cx="393" cy="80" r="14" className="fill-teal-700" />
          <path d="M387.5 73.5h2.6l1.3 3.6-1.6 1.1a9 9 0 0 0 4 4l1.1-1.6 3.6 1.3v2.6a1.4 1.4 0 0 1-1.5 1.4 11.5 11.5 0 0 1-10.9-10.9 1.4 1.4 0 0 1 1.4-1.5Z" className="fill-white" />
          <path d="M383 108h20M386 116h14" className="stroke-teal-700/35" strokeWidth={4} strokeLinecap="round" />
        </g>
      </g>

      {/* Coffee cup, top view */}
      <g className="desk-cup">
        <path d="M118 212h7a7 7 0 0 1 0 14h-7" fill="none" className="stroke-border-subtle" strokeWidth={4} />
        <circle cx="98" cy="219" r="23" className="fill-white stroke-border-subtle" />
        <circle cx="98" cy="219" r="16" className="fill-navy-800" />
        <path d="M90 213a10 10 0 0 1 8-4" fill="none" className="desk-swirl stroke-white/30" strokeWidth={2} strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * Time-zone meridians, a globe and signal arcs from Hyderabad to NRIs around the world: three
 * named example cities, unnamed dots on every side of the globe (including east of India) and a
 * "Worldwide" chip, so the three names never read as the only places served.
 * Ambient loop (home.css `.scene-loop[data-live]`, started by the SceneLoop island): the dashed
 * arcs flow towards Hyderabad, a bright pulse leaves each named city in turn and travels its arc,
 * the city pings as it leaves, the unnamed dots ping between those legs, and the Hyderabad pin
 * ripples as each pulse lands. Pulses, pings and the ripple are invisible at rest, so without the
 * loop the scene is the static picture.
 */
export function MeridianScene({
  origin: originLabel,
  worldwide,
  cities: labels,
}: {
  origin: string;
  worldwide: string;
  cities: readonly [string, string, string];
}) {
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
  return (
    <svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className={SCENE}>
      <defs>
        <linearGradient id="scene-nri-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0A1C2E" />
          <stop offset="1" stopColor="#173A5E" />
        </linearGradient>
        <radialGradient id="scene-nri-glow" cx="0.74" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0D9488" stopOpacity="0.4" />
          <stop offset="1" stopColor="#0D9488" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="480" height="270" fill="url(#scene-nri-bg)" />
      <rect width="480" height="270" fill="url(#scene-nri-glow)" />

      {/* Time-zone meridians */}
      <g className="stroke-white/6" strokeWidth={1}>
        <path d="M40 0V270M80 0V270M120 0V270M160 0V270M200 0V270M240 0V270M280 0V270M320 0V270M360 0V270M400 0V270M440 0V270" />
      </g>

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
          <text x={c.x} y={c.above ? c.y - 18 : c.y + 28} textAnchor="middle" className="fill-white/85 font-sans" fontSize="14" fontWeight="600">
            {c.label}
          </text>
        </g>
      ))}

      {/* Origin pin: Hyderabad, Telangana. The ripple ring is hidden at rest. */}
      <circle cx={origin.x} cy={origin.y} r="15" className="nri-ripple fill-none stroke-seal" strokeWidth={2} />
      <circle cx={origin.x} cy={origin.y} r="15" className="fill-seal/20" />
      <circle cx={origin.x} cy={origin.y} r="6" className="fill-seal stroke-white" strokeWidth={2} />
      <rect x={origin.x - 58} y={origin.y + 20} width="116" height="28" rx="14" className="fill-white" />
      <text x={origin.x} y={origin.y + 39} textAnchor="middle" className="fill-navy-900 font-sans" fontSize="14" fontWeight="700">
        {originLabel}
      </text>

      {/* "Worldwide" chip with a small globe glyph, top left */}
      <rect x="14" y="14" width="118" height="28" rx="14" className="fill-white/10 stroke-white/25" />
      <g fill="none" className="stroke-teal-300" strokeWidth={1.25}>
        <circle cx="32" cy="28" r="7" />
        <ellipse cx="32" cy="28" rx="3" ry="7" />
        <path d="M25 28h14" />
      </g>
      <text x="46" y="33" className="fill-white font-sans" fontSize="13" fontWeight="600">
        {worldwide}
      </text>
    </svg>
  );
}

/** A gentle guilloche wave across [x0, x1] at height y: the security band on stamp paper. */
function wave(x0: number, x1: number, y: number, amp: number, half = 6): string {
  const steps = Math.floor((x1 - x0) / half);
  return `M${x0} ${y}q${half / 2} ${-amp} ${half} 0` + `t${half} 0`.repeat(Math.max(0, steps - 1));
}

/**
 * Format library: "Legal document formats ready to prepare". Static on purpose (no motion classes):
 * the audience scenes above it move, this one is a still. Left, a format index lists the four
 * catalogue kinds (labels from the dictionary) with one selected; a dashed line carries it to the
 * draft in the centre: a stamp-paper sheet with a guilloche band, clause bars, a signature line and
 * an empty dashed seal ring (the seal is applied in person, never online). Right, a format checklist
 * card ("we check it with you first") and a resting fountain pen. Drawn on a 21:9 view box to
 * match the frame, so nothing is cropped. Placeholder bars only: no legible legal text.
 */
export function FormatLibraryScene({ labels }: { labels: readonly string[] }) {
  const selected = 1;
  const rowY = (i: number) => 88 + i * 28;
  const join = rowY(selected) + 12;
  return (
    <svg viewBox="0 0 560 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className={SCENE}>
      <defs>
        <linearGradient id="scene-formats-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E6EDF5" />
        </linearGradient>
        <radialGradient id="scene-formats-glow" cx="0.54" cy="0.45" r="0.5">
          <stop offset="0" stopColor="#0D9488" stopOpacity="0.14" />
          <stop offset="1" stopColor="#0D9488" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="scene-formats-floor" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0F2942" stopOpacity="0.16" />
          <stop offset="1" stopColor="#0F2942" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="560" height="240" fill="url(#scene-formats-bg)" />
      <rect width="560" height="240" fill="url(#scene-formats-glow)" />
      <g className="stroke-navy-900/4" strokeWidth={1}>
        <path d="M0 40H560M0 80H560M0 120H560M0 160H560M0 200H560M40 0V240M80 0V240M120 0V240M160 0V240M200 0V240M240 0V240M280 0V240M320 0V240M360 0V240M400 0V240M440 0V240M480 0V240M520 0V240" />
      </g>
      <ellipse cx="110" cy="214" rx="92" ry="9" fill="url(#scene-formats-floor)" />
      <ellipse cx="350" cy="226" rx="170" ry="11" fill="url(#scene-formats-floor)" />

      {/* Format index: the four catalogue kinds, one selected */}
      <rect x="33" y="41" width="160" height="168" rx="12" className="fill-navy-900/6" />
      <rect x="30" y="36" width="160" height="168" rx="12" className="fill-white stroke-navy-900/10" />
      <rect x="46" y="52" width="20" height="20" rx="6" className="fill-teal-50 stroke-teal-700/25" />
      <path d="M51.5 57.5h9M51.5 62h9M51.5 66.5h5" className="stroke-teal-700" strokeWidth={1.5} strokeLinecap="round" />
      <rect x="74" y="55" width="66" height="6" rx="3" className="fill-navy-900/70" />
      <rect x="74" y="65" width="40" height="4" rx="2" className="fill-navy-900/20" />
      <path d="M30 80h160" className="stroke-border-subtle" strokeWidth={1} />
      {labels.slice(0, 4).map((label, i) => {
        const y = rowY(i);
        const on = i === selected;
        return (
          <g key={label}>
            <rect x="40" y={y} width="140" height="24" rx="7" className={on ? "fill-teal-50 stroke-teal-700/45" : "fill-surface-alt"} />
            <rect x="48" y={y + 5} width="14" height="14" rx="4" className={on ? "fill-teal-700" : "fill-teal-700/15"} />
            <path d={`M51.5 ${y + 10}h7M51.5 ${y + 14}h4.5`} className={on ? "stroke-white" : "stroke-teal-700/70"} strokeWidth={1.5} strokeLinecap="round" />
            <text x="70" y={y + 16.5} className={`${on ? "fill-teal-800" : "fill-navy-900"} font-sans`} fontSize="12" fontWeight="600">
              {label}
            </text>
            {on ? <path d={`m166 ${y + 8} 4 4-4 4`} fill="none" className="stroke-teal-700" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" /> : null}
          </g>
        );
      })}

      {/* The selected format carried to the draft */}
      <path d={`M180 ${join}C204 ${join} 200 104 222 104`} fill="none" className="stroke-teal-700/60" strokeWidth={1.75} strokeDasharray="4 4" strokeLinecap="round" />
      <circle cx="180" cy={join} r="3" className="fill-teal-700" />
      <circle cx="224" cy="104" r="3.5" className="fill-white stroke-teal-700" strokeWidth={1.5} />

      {/* Draft on stamp paper: backing sheet, then the front sheet */}
      <g transform="rotate(4 300 120)">
        <rect x="226" y="24" width="150" height="196" rx="4" className="fill-white stroke-border-subtle" />
      </g>
      <rect x="230" y="28" width="150" height="200" rx="4" className="fill-navy-900/5" />
      <rect x="227" y="24" width="150" height="200" rx="4" className="fill-navy-900/6" />
      <rect x="224" y="20" width="150" height="200" rx="4" className="fill-white stroke-navy-900/12" />
      <path d="M228 20h142a4 4 0 0 1 4 4v26H224V24a4 4 0 0 1 4-4Z" className="fill-teal-50" />
      <g fill="none" className="stroke-teal-700/30" strokeWidth={1}>
        <path d={wave(230, 368, 29, 4)} />
        <path d={wave(230, 368, 35, -4)} />
        <path d={wave(230, 368, 41, 4)} />
      </g>
      <circle cx="299" cy="35" r="10" className="fill-white stroke-teal-700/45" strokeWidth={1.25} />
      <circle cx="299" cy="35" r="5" className="fill-teal-700/20 stroke-teal-700/50" strokeWidth={1} />
      <path d="M224 50h150" className="stroke-teal-700/25" strokeWidth={1} />
      {/* Crimson ribbon bookmark and a paper clip */}
      <path d="M350 20v26l6-5 6 5V20Z" className="fill-seal" />
      <path d="M242 42V16a5 5 0 0 1 10 0v26a7.5 7.5 0 0 1-15 0V22" fill="none" className="stroke-navy-800/70" strokeWidth={2} strokeLinecap="round" />

      <rect x="264" y="62" width="70" height="7" rx="3.5" className="fill-navy-900/70" />
      <rect x="279" y="74" width="40" height="3" rx="1.5" className="fill-navy-900/25" />
      {[100, 84, 96, 76, 90].map((w, i) => {
        const y = 92 + i * 15;
        return (
          <g key={y}>
            <circle cx="239" cy={y + 2.5} r="2.5" className="fill-teal-700/55" />
            <rect x="247" y={y} width={w} height="5" rx="2.5" className="fill-navy-900/12" />
          </g>
        );
      })}
      <path d="M238 204h54" className="stroke-navy-900/30" strokeWidth={1.25} />
      <path d="M241 199c4-8 8-13 11-11s-3 11 1 9 6-9 9-7-1 7 3 6 5-5 8-4 3 3 8 1" fill="none" className="stroke-navy-800" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="318" cy="196" r="14" fill="none" className="stroke-navy-900/30" strokeWidth={1.25} strokeDasharray="3 3" />
      <circle cx="318" cy="196" r="8" fill="none" className="stroke-navy-900/15" strokeWidth={1} />

      {/* Format checklist: "we check it with you first" */}
      <rect x="362" y="117" width="132" height="96" rx="10" className="fill-navy-900/7" />
      <rect x="356" y="110" width="132" height="96" rx="10" className="fill-white stroke-navy-900/10" />
      <rect x="368" y="122" width="20" height="20" rx="6" className="fill-teal-50 stroke-teal-700/25" />
      <path d="m373 132 3.5 3.5 7-7" fill="none" className="stroke-teal-700" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <rect x="396" y="125" width="58" height="5" rx="2.5" className="fill-navy-900/60" />
      <rect x="396" y="135" width="36" height="3.5" rx="1.75" className="fill-navy-900/20" />
      <path d="M356 150h132" className="stroke-border-subtle" strokeWidth={1} />
      {[72, 58, 66].map((w, i) => {
        const cy = 163 + i * 15;
        const done = i < 2;
        return (
          <g key={cy}>
            <circle cx="373" cy={cy} r="5.5" className={done ? "fill-teal-700" : "fill-white stroke-teal-700/60"} strokeWidth={1.25} />
            {done ? <path d={`m370.5 ${cy} 1.8 1.8 3.4-3.6`} fill="none" className="stroke-white" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" /> : null}
            <rect x="385" y={cy - 2.5} width={w} height="5" rx="2.5" className={done ? "fill-navy-900/15" : "fill-navy-900/8"} />
          </g>
        );
      })}

      {/* Fountain pen at rest */}
      <g transform="rotate(-22 466 58)">
        <rect x="423" y="58.5" width="104" height="11" rx="5.5" className="fill-navy-900/10" />
        <rect x="420" y="52.5" width="104" height="11" rx="5.5" className="fill-navy-900" />
        <path d="M420 53 398 58l22 5Z" className="fill-navy-800" />
        <path d="M398 58h9" className="stroke-teal-300" strokeWidth={1.25} strokeLinecap="round" />
        <rect x="492" y="51.5" width="5" height="13" rx="1" className="fill-teal-brand" />
        <rect x="500" y="49" width="20" height="3.5" rx="1.75" className="fill-navy-800" />
      </g>
    </svg>
  );
}