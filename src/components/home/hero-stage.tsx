"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PauseIcon, PlayIcon } from "@/components/ui/icons";

// Hero stage island (docs/11 Amendment A3). The only client JS on `/`. It does four small things:
// 1. Sets `data-live` when the reader allows motion, which starts the 14 s idle loop in
//    src/styles/home.css. Without JS or under reduced motion the loop never starts, so the page
//    never moves for more than 5 s without a pause control (WCAG 2.2.2).
// 2. Pause / play control. `data-paused` pauses every hero animation.
// 3. `data-offscreen` pauses the loop while the stage is out of view (IntersectionObserver).
// 4. Pointer light on desktop fine pointers: writes --lx / --ly (-1..1), at most once per frame.
//    CSS uses them to shift the sheet's cast shadow. The object itself never rotates.
// The server HTML is the finished art plus a hidden button, so hydration changes no layout.

const FINE = "(hover: hover) and (pointer: fine)";
const REDUCE = "(prefers-reduced-motion: reduce)";

interface HeroStageProps {
  children: ReactNode;
  className?: string;
  /** Rendered beside the pause control (the figure caption). */
  caption?: ReactNode;
  labels: { pause: string; play: string };
}

export function HeroStage({ children, className, caption, labels }: HeroStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia(REDUCE).matches) return;
    el.dataset.live = "";

    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) delete el.dataset.offscreen;
      else el.dataset.offscreen = "";
    });
    io.observe(el);

    if (!matchMedia(FINE).matches) return () => io.disconnect();

    let rect = el.getBoundingClientRect();
    let frame = 0;
    let x = 0;
    let y = 0;
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));
    const paint = () => {
      frame = 0;
      el.style.setProperty("--lx", x.toFixed(3));
      el.style.setProperty("--ly", y.toFixed(3));
    };
    const enter = () => {
      rect = el.getBoundingClientRect();
    };
    const move = (e: PointerEvent) => {
      x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1);
      y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1);
      frame ||= requestAnimationFrame(paint);
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      el.style.removeProperty("--lx");
      el.style.removeProperty("--ly");
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      io.disconnect();
      leave();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={ref} className={className ? `hero-stage ${className}` : "hero-stage"} data-paused={paused ? "" : undefined}>
      {children}
      <div className="mt-4 flex items-start justify-between gap-4">
        {caption}
        <button
          type="button"
          className="hero-pause -mt-2.5 -mr-2.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-navy-800 ring-1 ring-navy-900/15 ring-inset transition-colors hover:bg-navy-50 hover:text-navy-900"
          aria-label={paused ? labels.play : labels.pause}
          title={paused ? labels.play : labels.pause}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? <PlayIcon className="size-4" /> : <PauseIcon className="size-4" />}
        </button>
      </div>
    </div>
  );
}
