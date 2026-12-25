"use client";

import { useCallback, useState, type ReactNode } from "react";

// The only client JS of the "All 9 services" strip: two tiny islands that share one wrapper.
//
// ServiceStripMotion renders `.svs-motion` around the server-rendered header row and capsule
// viewport. It flips `data-entered` to "true" once, the first time the viewport (its last child)
// scrolls into view (20 % visible, 60 px above the bottom of the screen, so the visitor sees the
// empty band first), which fires the one-shot train surge of both carriages; then it stops
// observing. The flag lives in React state only (no web storage), so a reload plays the surge again
// and scrolling back and forth does not.
// Safety fallback: a viewport whose top is already above the bottom of the screen on mount (the page
// loaded scrolled down to or past the strip) enters at once, and so does one the observer first
// reports above the screen, so the band can never stay empty.
//
// ServiceStripToggle is the Pause/Play button (WCAG 2.2.2: the glide loops for longer than 5 s). It
// writes `data-paused` on the closest `.svs-motion`, the pattern SceneLoop and HeroGlassMotion use,
// which keeps the header markup on the server. It pauses the inner glides only; the carriages stay.
//
// The glide and the surge are CSS (src/styles/service-strip.css): no requestAnimationFrame, no
// scroll listeners. Under reduced motion nothing glides and the CSS ignores data-entered, so the
// toggle is hidden there (motion-reduce:hidden) and the tiers render in place.

/** `.svs-motion`: the header row, then the capsule viewport (which must stay the last child). */
export function ServiceStripMotion({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(false);

  // Stable callback ref: React attaches it once and calls the returned cleanup on unmount.
  const observeEntry = useCallback((node: HTMLDivElement | null) => {
    const viewport = node?.lastElementChild;
    if (!viewport) return;
    if (viewport.getBoundingClientRect().top < window.innerHeight) {
      setEntered(true);
      return;
    }
    // No observer (very old browsers): those also lack `@media (scripting)`, so nothing is hidden.
    if (typeof IntersectionObserver != "function") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting || entry.boundingClientRect.top < 0)) return;
        observer.unobserve(viewport);
        setEntered(true);
      },
      { threshold: 0.2, rootMargin: "0px 0px -60px 0px" },
    );
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={observeEntry} className="svs-motion" data-paused="false" data-entered={entered}>
      {children}
    </div>
  );
}

export function ServiceStripToggle({ labels }: { labels: { pause: string; play: string } }) {
  const [paused, setPaused] = useState(false);
  const label = paused ? labels.play : labels.pause;

  return (
    <button
      type="button"
      className="aud-smoke inline-flex size-11 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-brand-navy motion-reduce:hidden"
      aria-label={label}
      aria-pressed={paused}
      title={label}
      onClick={(event) => {
        event.currentTarget.closest(".svs-motion")?.setAttribute("data-paused", String(!paused));
        setPaused(!paused);
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 fill-current">
        {paused ? <path d="M5 3.2v9.6c0 .5.6.8 1 .5l7-4.8a.6.6 0 0 0 0-1L6 2.7c-.4-.3-1 0-1 .5Z" /> : <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" />}
      </svg>
    </button>
  );
}
