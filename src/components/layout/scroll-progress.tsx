// Reading-progress bar (docs/11 §5.2) for long pages (service, NRI, legal). Server Component:
// a fixed 3 px teal-700 bar scaled by `animation-timeline: scroll(root)` in src/styles/motion.css.
// It renders nothing visible without scroll-timeline support or under reduced motion.
// Decorative: the scroll position is already conveyed by the browser.

export function ScrollProgress() {
  return <div aria-hidden="true" className="scroll-progress" />;
}
