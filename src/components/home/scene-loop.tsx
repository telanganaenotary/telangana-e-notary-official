"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// SceneLoop island: the ambient loop of an editorial SVG scene (the NRI meridian scene). The loop
// itself is CSS (src/styles/home.css, `.scene-loop[data-live]`). Same contract as HeroStage:
// - `data-live` when motion is allowed. It shows the Pause/Play toggle and starts the loop, so
//   without JS, or under reduced motion, the scene is the static finished picture.
// - `data-paused` from the toggle (WCAG 2.2.2: a loop longer than 5 s needs a way to pause it).
// - `data-off` while the scene is under 10 % visible or the tab is hidden, so nothing paints offscreen.
// The toggle keeps one accessible name with `aria-pressed`; the tooltip says "Play" while paused.
// It is a 44 px smoky glass circle (home.css `.aud-smoke`) in the stage's bottom-right corner.

const REDUCE = "(prefers-reduced-motion: reduce)";

const flag = (el: HTMLElement, name: string, on: boolean) => {
  if (on) el.dataset[name] = "";
  else delete el.dataset[name];
};

interface SceneLoopProps {
  children: ReactNode;
  labels: { pause: string; play: string };
}

export function SceneLoop({ children, labels }: SceneLoopProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = matchMedia(REDUCE);
    let ratio = 0;
    const live = () => flag(el, "live", !reduce.matches);
    const sync = () => flag(el, "off", document.hidden || ratio < 0.1);
    live();
    sync();
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        ratio = entry.intersectionRatio;
        sync();
      },
      { threshold: [0, 0.1] },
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
    const el = ref.current;
    if (!el) return;
    flag(el, "paused", !paused);
    setPaused(!paused);
  };

  return (
    <div ref={ref} className="scene-loop absolute inset-0">
      {children}
      <button
        type="button"
        className="scene-toggle aud-smoke absolute right-3 bottom-3 z-10 inline-flex size-11 items-center justify-center rounded-full text-white transition-colors hover:bg-brand-navy"
        aria-label={labels.pause}
        aria-pressed={paused}
        title={paused ? labels.play : labels.pause}
        onClick={toggle}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 fill-current">
          {paused ? <path d="M5 3.2v9.6c0 .5.6.8 1 .5l7-4.8a.6.6 0 0 0 0-1L6 2.7c-.4-.3-1 0-1 .5Z" /> : <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" />}
        </svg>
      </button>
    </div>
  );
}
