"use client";

import { useEffect, useRef, useState } from "react";

// Hero video island (docs/11 Amendment A11), the only client JS in the hero. It renders the
// Pause/Play toggle in the stage footer and drives the loop video in its stage (the closest
// `.hg-stage`):
// - The video plays only while motion is allowed, the stage is on screen, the tab is visible and
//   the toggle is not pressed. Otherwise it is paused.
// - With `prefers-reduced-motion: reduce` it never plays: autoplay is switched off and the video is
//   reloaded, so it shows its poster (the first frame). The toggle is hidden then (CSS).
// - `data-live` (motion allowed) shows the toggle; `data-paused` mirrors the toggle; `data-off`
//   marks the stage off screen or the tab hidden.
// The toggle keeps one accessible name ("Pause animation") with `aria-pressed`; its tooltip says
// "Play animation" while paused. If the browser refuses to autoplay, the toggle shows paused.

const set = (el: HTMLElement, key: string, on: boolean) => {
  if (on) el.dataset[key] = "";
  else delete el.dataset[key];
};

export function HeroGlassMotion({ pause, play }: { pause: string; play: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const held = useRef(false);
  const sync = useRef<() => void>(() => {});
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const stage = ref.current?.closest<HTMLElement>(".hg-stage");
    const video = stage?.querySelector("video");
    if (!stage || !video) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let seen = true;
    video.muted = true;
    const hold = (on: boolean) => {
      held.current = on;
      set(stage, "paused", on);
      setPaused(on);
    };
    const run = () => {
      const still = reduce.matches;
      const off = document.hidden || !seen;
      set(stage, "live", !still);
      set(stage, "off", off);
      if (still) {
        video.autoplay = false;
        // Back to the poster frame once it has moved.
        if (!video.paused || video.currentTime > 0) video.load();
      } else if (held.current || off) video.pause();
      // A refused autoplay (NotAllowedError) shows as paused; an AbortError only means a pause()
      // overtook this play() and changes nothing.
      else if (video.paused) video.play().catch((e: unknown) => e instanceof DOMException && e.name === "NotAllowedError" && hold(true));
    };
    sync.current = run;
    run();
    const io = new IntersectionObserver(([entry]) => {
      seen = Boolean(entry?.isIntersecting);
      run();
    });
    io.observe(video);
    document.addEventListener("visibilitychange", run);
    reduce.addEventListener("change", run);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", run);
      reduce.removeEventListener("change", run);
    };
  }, []);

  const toggle = () => {
    const stage = ref.current?.closest<HTMLElement>(".hg-stage");
    held.current = !paused;
    if (stage) set(stage, "paused", !paused);
    setPaused(!paused);
    sync.current();
  };

  return (
    <button
      ref={ref}
      type="button"
      className="hg-toggle inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/25 ring-inset transition-colors hover:bg-white/20"
      aria-label={pause}
      aria-pressed={paused}
      title={paused ? play : pause}
      onClick={toggle}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 fill-current">
        {paused ? <path d="M5 3.2v9.6c0 .5.6.8 1 .5l7-4.8a.6.6 0 0 0 0-1L6 2.7c-.4-.3-1 0-1 .5Z" /> : <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" />}
      </svg>
    </button>
  );
}
