"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ReplayIcon } from "@/components/ui/icons";

// Hero stage island (docs/11 Amendment A5, docs/plans/PAGE_PLAN-02-hero.md). The storyboard itself
// is CSS and plays once at first paint (src/styles/home.css); this island only adds:
// 1. `data-live` when motion is allowed, which shows the Replay control.
// 2. Start on view below lg: if less than 30 % of the art is visible at hydration, the storyboard
//    is reset and held (`data-hold` pauses it at its start), then released once 30 % is in view.
//    Without JS the scene simply plays on load and is finished when it is seen.
// 3. Replay: the stack and the note fade out (`data-replaying`, 220 ms in CSS), then the storyboard
//    restarts. Clicking or tapping the stamp restarts only the stamp, its ripple and the settle,
//    without their storyboard delay (`data-tap`). No loop anywhere, so no pause control (SC 2.2.2).
// Restarting is CSS-only: `data-reset` sets `animation: none`, a reflow, then the attribute goes, so
// the browser starts fresh animations (finished CSS animations cannot be found to restart them).
// The server HTML is the finished scene plus a hidden button, so hydration changes no layout.

const REDUCE = "(prefers-reduced-motion: reduce)";
const BELOW_LG = "(max-width: 63.99rem)";
const FADE_MS = 240;

/** Restarts the animations selected by `data-reset="<scope>"` in home.css. */
function reset(el: HTMLElement, scope: "all" | "stamp") {
  el.dataset.reset = scope;
  void el.offsetWidth;
  delete el.dataset.reset;
}

interface HeroStageProps {
  children: ReactNode;
  className?: string;
  /** Rendered under the art (the facts band). */
  caption?: ReactNode;
  labels: { replay: string };
}

export function HeroStage({ children, className, caption, labels }: HeroStageProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia(REDUCE).matches) return;
    el.dataset.live = "";

    const stamp = el.querySelector(".doc-stamp");
    const tap = () => {
      el.dataset.tap = "";
      reset(el, "stamp");
    };
    stamp?.addEventListener("click", tap);

    let io: IntersectionObserver | undefined;
    const art = el.querySelector<HTMLElement>(".doc-desk") ?? el;
    const box = art.getBoundingClientRect();
    const visible = Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)) / (box.height || 1);
    if (matchMedia(BELOW_LG).matches && visible < 0.3) {
      el.dataset.hold = "";
      reset(el, "all");
      io = new IntersectionObserver(
        ([entry]) => {
          // `isIntersecting` is true for any overlap: wait for 30 % of the art.
          if (!entry || entry.intersectionRatio < 0.3) return;
          delete el.dataset.hold;
          io?.disconnect();
        },
        { threshold: 0.3 },
      );
      io.observe(art);
    }
    return () => {
      stamp?.removeEventListener("click", tap);
      io?.disconnect();
    };
  }, []);

  const replay = () => {
    const el = ref.current;
    if (!el || "replaying" in el.dataset) return;
    el.dataset.replaying = "";
    setTimeout(() => {
      delete el.dataset.tap;
      reset(el, "all");
      delete el.dataset.replaying;
    }, FADE_MS);
  };

  return (
    <div ref={ref} className={className ? `hero-stage ${className}` : "hero-stage"}>
      <div className="relative">
        {children}
        {/* The desk panel's bottom-left corner is free at every width: the note keeps a 64 px
            (sm: 80 px) bottom margin and the stamp sits on the right. */}
        <button
          type="button"
          className="hero-replay absolute bottom-3 left-3 z-20 inline-flex size-11 items-center justify-center rounded-full bg-white/90 text-navy-800 shadow-sm ring-1 ring-navy-900/15 ring-inset transition-colors hover:bg-navy-50 hover:text-navy-900 sm:bottom-4 sm:left-4"
          aria-label={labels.replay}
          title={labels.replay}
          onClick={replay}
        >
          <ReplayIcon className="size-4" />
        </button>
      </div>
      {caption ? <div>{caption}</div> : null}
    </div>
  );
}
