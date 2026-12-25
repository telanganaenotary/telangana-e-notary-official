"use client";

import type { CSSProperties, ReactNode } from "react";

// One-way scroll reveal for the home page (src/styles/motion-and-loader.css, part 4, imported by globals.css). One shared
// IntersectionObserver for every instance; each element gets data-revealed="true" once and is
// unobserved at once, so there is no exit motion. No animation library.
//
// The content is server-rendered. It starts hidden only when scripts run and motion is allowed
// (`@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`), so no-JS and
// reduced-motion readers see it at once. Elements already inside or above the viewport on mount
// reveal immediately and never stay invisible. Use it for below-the-fold content: above-the-fold
// text does not animate (docs/11 A4 rule 7).

type RevealVariant = "fade-up" | "fade-left" | "fade-right" | "scale-subtle";
type RevealTag = "div" | "section" | "article";

interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  /** Stagger delay, clamped to 0-400 ms. */
  delayMs?: number;
  className?: string;
  as?: RevealTag;
}

let sharedObserver: IntersectionObserver | undefined;

function reveal(target: Element) {
  target.setAttribute("data-revealed", "true");
}

function getObserver(): IntersectionObserver {
  sharedObserver ??= new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal(entry.target);
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -60px 0px" },
  );
  return sharedObserver;
}

// Module-level callback ref: stable identity, so React attaches it once per element. React 19 calls
// the returned cleanup on unmount.
function observe(node: HTMLElement | null) {
  if (!node) return;
  if (typeof IntersectionObserver === "undefined" || node.getBoundingClientRect().top < window.innerHeight) {
    reveal(node);
    return;
  }
  const observer = getObserver();
  observer.observe(node);
  return () => observer.unobserve(node);
}

export function ScrollReveal({ children, variant = "fade-up", delayMs = 0, className, as: Tag = "div" }: ScrollRevealProps) {
  const delay = Math.min(400, Math.max(0, Math.round(delayMs)));
  const style = delay > 0 ? ({ "--sr-delay": `${delay}ms` } as CSSProperties) : undefined;
  return (
    <Tag
      ref={observe}
      data-reveal={variant}
      className={className ? `scroll-reveal ${className}` : "scroll-reveal"}
      style={style}
    >
      {children}
    </Tag>
  );
}
