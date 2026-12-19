// The 2 px crimson editorial rule above a section heading (docs/11 Amendment A2): the home page's
// "bookmark". 40 px wide, decorative, never next to the logo.

export function SealRule({ className }: { className?: string }) {
  return <span aria-hidden="true" className={["block h-0.5 w-10 bg-seal", className].filter(Boolean).join(" ")} />;
}
