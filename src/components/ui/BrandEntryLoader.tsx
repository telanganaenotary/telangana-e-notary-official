import { Seal } from "@/components/ui/seal";

// Brand entry loader, "Notary Seal Authentication Curtain" (src/styles/motion-and-loader.css, part 2, imported by globals.css).
// Server Component with pure CSS animation: no "use client", no JS, 0 bytes of client bundle.
//
// Timeline: 0 - 1.15 s the seal embosses, the orbital arc traces 360 deg and the filament fills;
// 1.15 - 1.5 s settling lock; 1.5 - 1.95 s the curtain glides up and ends with visibility: hidden
// (fill-mode forwards), so the page underneath is fully interactive without any script.
//
// The backdrop is opaque #081422 (with the blueprint grid and the teal / crimson washes), so no hero
// text or video shows through while the seal plays. The hero waits behind it: its entrance starts at
// --hero-entry-delay (1.52 s, home.css), right as the curtain lifts.
//
// Decorative (aria-hidden): screen readers and crawlers read the server-rendered page at once.
// Never shown under prefers-reduced-motion, or when <html data-entry-seen="1"> is set (the inline
// script in the (site) layout sets it when the tab had already seen the curtain on an earlier page
// load). Render it once, as the first child of <body> in the (site) root layout.
//
// The seal is the brand mark from the header and footer (<Seal>, public/brand/logo-mark.svg).
// The wordmark is the one permitted hard-coded string (structure.md A4), spelled as in wordmark.tsx.

const ORBIT_GRADIENT_ID = "bel-orbit-gradient";

// suppressHydrationWarning on the root div: the inline entry script in the (site) layout sets its `style`
// (the fade-out) before React hydrates, which would otherwise log a hydration mismatch.
export function BrandEntryLoader() {
  return (
    <div className="brand-entry-loader" aria-hidden="true" suppressHydrationWarning>
      <div className="relative flex flex-col items-center gap-6">
        <div className="bel-medallion">
          <svg viewBox="0 0 148 148" focusable="false" className="bel-orbit">
            <defs>
              <linearGradient id={ORBIT_GRADIENT_ID} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#b91c1c" />
                <stop offset="0.5" stopColor="#ffffff" />
                <stop offset="1" stopColor="#0d9488" />
              </linearGradient>
            </defs>
            <circle cx="74" cy="74" r="59" className="bel-orbit-track" />
            {/* Starts at the top-left (crimson end of the gradient) and traces clockwise. */}
            <circle
              cx="74"
              cy="74"
              r="59"
              pathLength={1}
              transform="rotate(-135 74 74)"
              stroke={`url(#${ORBIT_GRADIENT_ID})`}
              className="bel-orbit-arc"
            />
          </svg>
          <Seal className="bel-seal" />
        </div>
        <p className="bel-wordmark font-display">
          TELANGANA <span className="text-teal-on-dark">e-NOTARY</span>
        </p>
        <span className="bel-filament" />
      </div>
    </div>
  );
}
