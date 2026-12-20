"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Hero stage island (docs/11 D7, Amendments A5 and A7; docs/plans/PAGE_PLAN-03-hero-stamp-loop.md).
// The intro storyboard and the ambient loop are CSS (src/styles/home.css). This island only sets
// data attributes on the stage:
// - `data-live` when motion is allowed. It shows the Pause/Play toggle and enables the loop, so
//   without JS, or under reduced motion, nothing loops. Cleared if reduced motion is switched on.
// - `data-hold` below lg while less than 30 % of the art is visible at hydration: the intro is
//   reset and held at its start, then released at 30 % (the loop starts after the release).
// - `data-paused` from the toggle, `data-off` while the art is under 10 % visible or the tab is
//   hidden. Both set `animation-play-state: paused`, so the scene keeps its current pose. Coming
//   back on screen resumes, unless the visitor paused.
// - `data-tap`: a click or tap on the stamp replays the intro stamp, ripple and settle once.
// The toggle keeps one accessible name ("Pause animation") with `aria-pressed` for the paused state
// (WAI-ARIA APG toggle button); the tooltip switches to "Play animation" while paused.
// Restarting is CSS-only: `data-reset` sets `animation: none`, a reflow, then the attribute goes.
// The server HTML is the finished scene plus a hidden toggle, so hydration changes no layout.

const REDUCE = "(prefers-reduced-motion: reduce)";
const BELOW_LG = "(max-width: 63.99rem)";

/** Restarts the animations selected by `data-reset="<scope>"` in home.css. */
function reset(el: HTMLElement, scope: "all" | "stamp") {
  el.dataset.reset = scope;
  void el.offsetWidth;
  delete el.dataset.reset;
}

const flag = (el: HTMLElement, name: string, on: boolean) => {
  if (on) el.dataset[name] = "";
  else delete el.dataset[name];
};

interface HeroStageProps {
  children: ReactNode;
  className?: string;
  /** Rendered under the art (the facts band). */
  caption?: ReactNode;
  /** Real-text note in the control row, beside the toggle. */
  note: string;
  labels: { pause: string; play: string };
}

export function HeroStage({ children, className, caption, note, labels }: HeroStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = matchMedia(REDUCE);
    const art = el.querySelector<HTMLElement>(".doc-desk") ?? el;
    const stamp = el.querySelector(".doc-stamp");
    let ratio = 1;

    const live = () => flag(el, "live", !reduce.matches);
    const sync = () => flag(el, "off", document.hidden || ratio < 0.1);
    const tap = () => {
      el.dataset.tap = "";
      reset(el, "stamp");
    };

    live();
    if (!reduce.matches && matchMedia(BELOW_LG).matches) {
      const box = art.getBoundingClientRect();
      const visible = Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)) / (box.height || 1);
      if (visible < 0.3) {
        el.dataset.hold = "";
        reset(el, "all");
      }
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        ratio = entry.intersectionRatio;
        if (ratio >= 0.3) delete el.dataset.hold;
        sync();
      },
      { threshold: [0, 0.1, 0.3] },
    );
    io.observe(art);
    stamp?.addEventListener("click", tap);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", live);
    return () => {
      io.disconnect();
      stamp?.removeEventListener("click", tap);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", live);
    };
  }, []);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    flag(el, "paused", !paused);
    setPaused(!paused);
  };

  return (
    <div ref={ref} className={className ? `hero-stage ${className}` : "hero-stage"}>
      <div className="relative">
        {children}
        {/* Control row: the desk reserves its bottom 60–68 px, so neither control touches the art. */}
        <div className="absolute bottom-2 left-3 z-20 flex items-center gap-2.5 sm:bottom-3 sm:left-4">
          <button
            type="button"
            className="hero-toggle inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/90 text-navy-800 shadow-sm ring-1 ring-navy-900/15 ring-inset transition-colors hover:bg-navy-50 hover:text-navy-900"
            aria-label={labels.pause}
            aria-pressed={paused}
            title={paused ? labels.play : labels.pause}
            onClick={toggle}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 fill-current">
              {paused ? <path d="M5 3.2v9.6c0 .5.6.8 1 .5l7-4.8a.6.6 0 0 0 0-1L6 2.7c-.4-.3-1 0-1 .5Z" /> : <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" />}
            </svg>
          </button>
          <p className="hero-note text-xs leading-none text-text-muted">{note}</p>
        </div>
      </div>
      {caption ? <div>{caption}</div> : null}
    </div>
  );
}
