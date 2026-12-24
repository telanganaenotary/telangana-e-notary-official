"use client";

import { useEffect, useRef, useState } from "react";

// Hero stage control island (docs/11 D7; docs/plans/HOME-REDESIGN-2026-12.md, Task 6). The hero
// sheet is a Server Component; this island is only its Pause/Play button, rendered in the sheet's
// register (the `control` slot). It finds its stage (the closest `.hero-stage`, the sheet track in
// hero.tsx) and sets data attributes on it. The loop itself is CSS (src/styles/home.css):
// - `data-live` when motion is allowed. It shows this toggle and starts the stamp re-press, so
//   without JS, or under reduced motion, nothing loops. Cleared if reduced motion is switched on.
// - `data-paused` from the toggle, `data-off` while the stage is fully off screen or the tab is
//   hidden. Both set `animation-play-state: paused` on the loop layers only, so the stamp keeps its
//   current pose and the scroll-linked layers keep following the scroll.
// The toggle keeps one accessible name ("Pause animation") with `aria-pressed` for the paused state
// (WAI-ARIA APG toggle button); the tooltip switches to "Play animation" while paused.
// The server HTML is the finished sheet plus a hidden toggle (`visibility` keeps its box), so
// hydration changes no layout.

const REDUCE = "(prefers-reduced-motion: reduce)";

const flag = (el: HTMLElement, name: string, on: boolean) => {
  if (on) el.dataset[name] = "";
  else delete el.dataset[name];
};

export function HeroStageControl({ labels }: { labels: { pause: string; play: string } }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current?.closest<HTMLElement>(".hero-stage");
    if (!el) return;
    const reduce = matchMedia(REDUCE);
    let visible = true;
    const live = () => flag(el, "live", !reduce.matches);
    const sync = () => flag(el, "off", document.hidden || !visible);
    live();
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0 },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", live);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", live);
    };
  }, []);

  const toggle = () => {
    const el = ref.current?.closest<HTMLElement>(".hero-stage");
    if (el) flag(el, "paused", !paused);
    setPaused(!paused);
  };

  return (
    <button
      ref={ref}
      type="button"
      className="hero-toggle inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-navy-800 shadow-sm ring-1 ring-navy-900/15 ring-inset transition-colors hover:bg-navy-50 hover:text-navy-900"
      aria-label={labels.pause}
      aria-pressed={paused}
      title={paused ? labels.play : labels.pause}
      onClick={toggle}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 fill-current">
        {paused ? <path d="M5 3.2v9.6c0 .5.6.8 1 .5l7-4.8a.6.6 0 0 0 0-1L6 2.7c-.4-.3-1 0-1 .5Z" /> : <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" />}
      </svg>
    </button>
  );
}
