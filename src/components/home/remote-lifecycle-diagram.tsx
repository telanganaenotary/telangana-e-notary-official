import { ServiceIcon } from "@/components/services/service-icon";
import type { HomeDictionary } from "@/lib/i18n/types";
import { EYEBROW, ICON_TILE } from "./classes";
import { HomeIcon } from "./home-icons";

// Hero "Remote lifecycle" diagram (docs/11 Amendment A2, section 1). Four request stages as a real
// ordered list (the text is HTML, in DOM order), drawn on a blueprint stage. The curved connectors,
// grid, bookmark and seal are decorative (aria-hidden).
//
// Layout: one column below 480 px with short vertical connectors; from `sm` a clockwise 2 x 2 loop
// (enquiry, call-back on the top row; payment bottom right, delivery bottom left) placed with grid
// lines, so the reading and tab order never change. Connectors are fixed-size SVGs inside the grid
// gaps, so they never distort.
//
// Motion (src/styles/home.css): nodes rise in and connectors draw once after first paint, only under
// `prefers-reduced-motion: no-preference`. The resting state is the finished diagram. The H1 column
// beside it never animates.

type Lifecycle = HomeDictionary["hero"]["lifecycle"];

/** sm+ grid placement for nodes 3 and 4 (clockwise loop). */
const PLACEMENT = ["", "", "sm:col-start-2 sm:row-start-2", "sm:col-start-1 sm:row-start-2"] as const;

type Direction = "right" | "down" | "left" | "drop";

const CONNECTORS: Readonly<Record<Direction, { viewBox: string; d: string; tip: string; dot: readonly [number, number]; className: string }>> = {
  right: {
    viewBox: "0 0 56 40",
    d: "M4 27C21 27 29 13 47 13",
    tip: "M42 8.5 47.5 13 42 17.5",
    dot: [4, 27],
    className: "absolute top-1/2 left-full hidden h-10 w-14 -translate-y-1/2 sm:block",
  },
  down: {
    viewBox: "0 0 40 48",
    d: "M13 4C13 21 27 25 27 41",
    tip: "M22.5 36.5 27 42l4.5-5.5",
    dot: [13, 4],
    className: "absolute top-full left-1/2 hidden h-12 w-10 -translate-x-1/2 sm:block",
  },
  left: {
    viewBox: "0 0 56 40",
    d: "M52 13C35 13 27 27 9 27",
    tip: "M14 22.5 8.5 27l5.5 4.5",
    dot: [52, 13],
    className: "absolute top-1/2 right-full hidden h-10 w-14 -translate-y-1/2 sm:block",
  },
  // Below 480 px: straight drop from the icon column to the next card.
  drop: {
    viewBox: "0 0 24 32",
    d: "M12 3V26",
    tip: "M8 22l4 5 4-5",
    dot: [12, 3],
    className: "absolute top-full left-[1.625rem] h-8 w-6 sm:hidden",
  },
};

/** Connectors leaving each node: [mobile, sm+]. The last node ends the flow. */
const LEAVING: readonly (readonly Direction[])[] = [["drop", "right"], ["drop", "down"], ["drop", "left"], []];

function Connector({ direction }: { direction: Direction }) {
  const c = CONNECTORS[direction];
  return (
    <svg viewBox={c.viewBox} fill="none" aria-hidden="true" focusable="false" className={`flow-link ${c.className}`}>
      <path d={c.d} className="stroke-navy-900/15" strokeWidth={1.5} strokeDasharray="2 4" strokeLinecap="round" />
      <path d={c.d} pathLength={1} className="flow-draw stroke-teal-700" strokeWidth={1.75} strokeLinecap="round" />
      <path d={c.tip} className="flow-tip stroke-teal-700" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={c.dot[0]} cy={c.dot[1]} r={2.5} className="fill-teal-700" />
    </svg>
  );
}

export function RemoteLifecycleDiagram({ lifecycle }: { lifecycle: Lifecycle }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-navy-100 bg-surface-alt p-5 shadow-card sm:p-7">
      <div aria-hidden="true" className="blueprint-grid absolute inset-0" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-0.5">
        <span className="flex-[3] bg-navy-900" />
        <span className="flex-[2] bg-teal-brand" />
      </div>
      <span aria-hidden="true" className="stage-bookmark absolute top-0 right-7 h-8 w-3 bg-seal" />

      <div className="relative">
        <p className={`${EYEBROW} text-teal-700`}>{lifecycle.label}</p>
        <p className="mt-1.5 max-w-[24rem] pr-6 font-display text-h3 font-bold text-navy-900">{lifecycle.caption}</p>

        <ol aria-label={lifecycle.caption} className="mt-6 grid gap-8 sm:grid-cols-2 sm:gap-x-14 sm:gap-y-12">
          {lifecycle.nodes.map((node, index) => (
            <li key={node.title} className={["flow-node relative", PLACEMENT[index] ?? ""].join(" ")}>
              <div className="relative flex h-full gap-3.5 rounded-2xl border border-navy-900/10 bg-white p-4 shadow-card sm:flex-col sm:gap-0">
                <span className={`${ICON_TILE} size-11`}>
                  <HomeIcon name={node.icon} className="size-7" />
                </span>
                <div className="min-w-0 sm:mt-3">
                  <p className="font-display text-[1.0625rem] leading-snug font-bold text-navy-900">{node.title}</p>
                  <p className="mt-1 text-small text-text-muted">{node.detail}</p>
                </div>
                {index === lifecycle.nodes.length - 1 ? (
                  <span aria-hidden="true" className="flow-seal absolute -top-1 -right-1 size-3 rounded-full bg-seal ring-[3px] ring-surface-alt" />
                ) : null}
              </div>
              {(LEAVING[index] ?? []).map((direction) => (
                <Connector key={direction} direction={direction} />
              ))}
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-col items-start">
          <div className="relative flex items-center gap-3 rounded-xl border border-navy-900/10 bg-white py-3 pr-5 pl-3.5 shadow-card">
            <ServiceIcon serviceKey="e-bond-paper" className="size-8" />
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-seal" />
                {lifecycle.stampChip.label}
              </p>
              <p className="font-display font-bold text-navy-900 tabular-nums">{lifecycle.stampChip.value}</p>
            </div>
          </div>
          <div className="duo-on-dark relative z-10 -mt-3 ml-6 flex items-center gap-3 rounded-xl sm:ml-28 bg-navy-900 py-3 pr-5 pl-3.5 text-white shadow-lg shadow-navy-950/25">
            <HomeIcon name="globe" className="size-8" />
            <div>
              <p className="text-xs font-semibold tracking-wider text-teal-300 uppercase">{lifecycle.nriChip.label}</p>
              <p className="font-semibold">{lifecycle.nriChip.value}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
