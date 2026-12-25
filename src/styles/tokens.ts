// Design tokens, TypeScript side (docs/02 §1.4). One source for every place that cannot read CSS
// variables (SVG art, the web app manifest, tests) and for the class recipes that components share.
//
// The CSS side is the @theme block in src/app/(site)/globals.css (Tailwind v4 is CSS-first: there is
// no tailwind.config.*). tests/unit/design-tokens.test.ts asserts that every hex below matches its
// `--color-*` token, and that every text pair in `ui` passes WCAG 2.1 AA.
//
// Colour roles:
// - Heritage Navy: structure, text and the dark hero.
// - Legal Crimson: signature and heritage accent (seal, eyebrows, active and verified badges).
// - Tactical Teal: actions, interactive states and success only. Never a section background.
//   `brand.teal` (#0D9488) is 3.74:1 with white, so it is never a text colour or a background behind
//   text. Text-bearing teal uses `brand.tealDark` (5.47:1) and hovers to `brand.tealDeep` (7.58:1).

/** Brand palette. Keys mirror the CSS tokens: `navyDark` is `--color-brand-navy-dark`. */
export const brand = {
  navyDark: "#081422",
  navy: "#0f2942",
  navySlate: "#1e3a5f",
  navyMuted: "#334155",
  crimson: "#b91c1c",
  crimsonDark: "#881337",
  crimsonLight: "#fef2f2",
  crimsonLine: "#fecaca",
  teal: "#0d9488",
  tealDark: "#0f766e",
  tealDeep: "#115e59",
  tealLight: "#f0fdfa",
  tealLine: "#99f6e4",
} as const;

/** Architectural neutrals and glass surfaces. Keys mirror `--color-<kebab-key>`. */
export const neutral = {
  canvasLight: "#f4f6fa",
  surfaceGlassLight: "rgb(255 255 255 / 0.72)",
  borderGlassLight: "rgb(255 255 255 / 0.85)",
  borderSubtleLight: "rgb(15 41 66 / 0.06)",
  surfaceGlassDark: "rgb(15 41 66 / 0.45)",
  borderGlassDark: "rgb(255 255 255 / 0.08)",
  /** Headings on the deep navy bands (16.3:1 on navyDark). */
  inkOnDark: "#eaf1ff",
  /** Body copy on the deep navy bands (8.0:1 on navyDark). */
  slateOnDark: "#a8b6c8",
  /** The "You" role pill text on its brand-teal/15 tint over navyDark (9.1:1). */
  tealOnDark: "#7bd7bd",
  /** Italic display tails on the deep navy cards (6.7:1 on navyDark). Never body copy, never on light. */
  crimsonOnDark: "#f87171",
} as const;

/** Glass specification. The CSS utilities in src/styles/design-system.css implement these values. */
export const glass = {
  light: {
    background: neutral.surfaceGlassLight,
    backdropFilter: "blur(16px) saturate(140%)",
    border: "1px solid rgb(255 255 255 / 0.9)",
    ring: "0 0 0 1px rgb(15 41 66 / 0.05)",
    shadow: "0 12px 32px -10px rgb(15 41 66 / 0.08), 0 4px 12px -4px rgb(15 41 66 / 0.04)",
  },
  dark: {
    background: neutral.surfaceGlassDark,
    backdropFilter: "blur(20px) saturate(120%)",
    border: `1px solid ${neutral.borderGlassDark}`,
    shadow: "0 20px 40px -12px rgb(0 0 0 / 0.4)",
  },
} as const;

/** Ambient glows: decorative background images only. */
export const glow = {
  teal: "radial-gradient(circle at top right, rgb(13 148 136 / 0.08) 0%, transparent 60%)",
  crimson: "radial-gradient(circle at bottom right, rgb(185 28 28 / 0.07) 0%, transparent 60%)",
} as const;

/** Architectural grid on canvas-light (the bg-grid-architectural utility): 1 px lines, 48 px module. */
export const grid = { line: "rgb(15 41 66 / 0.035)", size: "48px" } as const;

/** Blueprint grid on the deep navy bands (the bg-grid-architectural-dark utility): same module. */
export const gridDark = { line: "rgb(234 241 255 / 0.035)", size: "48px" } as const;

/** Font stacks. The first entry is the next/font CSS variable set on <html> (src/app/fonts.ts). */
export const fonts = {
  display: "var(--font-fraunces), Georgia, ui-serif, serif",
  sans: 'var(--font-jakarta), Inter, ui-sans-serif, system-ui, sans-serif',
  mono: "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
} as const;

/**
 * Class recipes. Components compose these instead of repeating colour classes, so a role change is
 * one edit here. Only token utilities: Tailwind's default palette is removed in globals.css.
 *
 * Each group is its own export so a Client Component bundles only the group it imports (the header
 * chunk ships on every page and counts against the docs/06 route-JS budget). `ui` collects them for
 * Server Components and tests.
 */
export const typeRecipe = {
  /** Fraunces: page titles, hero headers, service card titles. */
  display: "font-display font-medium tracking-[-0.02em] text-brand-navy",
  /** Plus Jakarta Sans: sub-headers, pills, navigation, forms, body copy. */
  body: "font-sans text-brand-navy-muted",
  /** JetBrains Mono: stamp duty, fees, face values and other figures. */
  figure: "font-mono tabular-nums tracking-tight",
  /** Eyebrow on light surfaces: crimson, 6.0:1 on canvas. */
  eyebrow: "font-sans text-xs font-semibold tracking-widest uppercase text-brand-crimson",
  /** Eyebrow on navy: crimson text fails there (2.85:1), so it is white on a crimson chip. */
  eyebrowOnDark:
    "inline-flex items-center rounded-full bg-brand-crimson px-3 py-1 font-sans text-xs font-semibold tracking-widest uppercase text-white",
} as const;

// Button recipes are separate exports (not one object) so the header chunk, which imports only the
// primary action through <ButtonLink>, does not carry the link and search strings.

/** Shape shared by the filled buttons: 48 px high, 44 px wide minimum. */
export const buttonBase =
  "inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-control px-5 font-sans text-body font-semibold no-underline transition-colors";

/** Primary action: solid teal, white label, subtle teal glow. */
export const buttonPrimary = `${buttonBase} bg-brand-teal-dark text-white shadow-action-glow hover:bg-brand-teal-deep active:bg-brand-teal-deep`;

/** Secondary action as a text link with an icon slot. */
export const buttonLink =
  "inline-flex min-h-11 items-center gap-1 font-sans font-semibold text-brand-teal-dark underline-offset-4 transition-colors hover:text-brand-teal-deep hover:underline";

/** Compact search submit: teal at rest, navy when hovered or pressed. */
export const buttonSearch =
  "inline-flex min-h-12 min-w-11 items-center justify-center gap-1.5 rounded-control bg-brand-teal-dark px-4 font-sans text-small font-semibold text-white no-underline transition-colors hover:bg-brand-navy active:bg-brand-navy-dark";

export const buttonRecipe = { primary: buttonPrimary, link: buttonLink, search: buttonSearch } as const;

export const surfaceRecipe = {
  /** Light services section: cool canvas with both ambient glows. */
  canvas: "bg-canvas-light bg-glow-ambient",
  glassLight: "glass-card-light rounded-card",
  glassDark: "glass-card-dark rounded-card",
} as const;

/** Badge tones are CSS utilities (design-system.css); `<Badge tone>` adds the shape. */
export const badgeTone = { crimson: "badge-crimson", teal: "badge-teal", glass: "badge-glass" } as const;

export const ui = { type: typeRecipe, badge: badgeTone, button: buttonRecipe, surface: surfaceRecipe } as const;

export type BrandColor = keyof typeof brand;
