"use client";

import { useEffect, useRef, type ReactNode } from "react";

// PointerTilt island (docs/11 §8, Amendment A5). Desktop fine pointers only, never under reduced
// motion. Writes --lx / --ly (-1..1) on its wrapper at most once per frame and sets `data-pointer`
// while the pointer is over it. CSS (src/styles/home.css) turns them into a ±5° tilt with layered
// depth, a sheen on the agreement and a moving cast shadow; `will-change` applies only while
// `data-pointer` is set. Writes CSS custom properties only, nothing else.

const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export function PointerTilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia(QUERY).matches) return;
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
      el.dataset.pointer = "";
    };
    const move = (e: PointerEvent) => {
      x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1);
      y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1);
      frame ||= requestAnimationFrame(paint);
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      delete el.dataset.pointer;
      el.style.removeProperty("--lx");
      el.style.removeProperty("--ly");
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
  }, []);

  return (
    <div ref={ref} className="pointer-tilt">
      {children}
    </div>
  );
}
