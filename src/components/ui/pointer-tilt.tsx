"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Pointer tilt island (docs/11 §8, cap 1 KB gzip). Desktop only: it does nothing unless the device
// has a fine hovering pointer and the reader allows motion. Writes `transform` only, at most once
// per animation frame, and clears it when the pointer leaves. The server HTML is a plain wrapper,
// so there is nothing to hydrate differently and no layout shift.
// The smoothing transition lives in CSS (`.pointer-tilt` in src/styles/hero.css).

const QUERY = "(hover: hover) and (pointer: fine)";

export function PointerTilt({ children, className, max = 4 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia(QUERY).matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rect = el.getBoundingClientRect();
    let frame = 0;
    let x = 0;
    let y = 0;
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));
    const paint = () => {
      frame = 0;
      el.style.transform = `perspective(1200px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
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
      el.style.transform = "";
    };

    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      leave();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [max]);

  return (
    <div ref={ref} className={className ? `pointer-tilt ${className}` : "pointer-tilt"}>
      {children}
    </div>
  );
}
