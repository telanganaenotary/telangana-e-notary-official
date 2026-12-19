# PAGE_PLAN · 01 Foundation + global chrome

Governing document: `docs/11-UI-MOTION-STANDARD.md` (the file calls itself "09" internally; every "09 §x" below means docs/11 §x). Steps 1 and 2 of docs/11 §12.

## Goal and sections (with § numbers)

No page sections. This step delivers:

1. Motion tokens and CSS primitives (`src/styles/motion.css`): docs/11 §4, §5.1, §5.2 (reading progress only), §5.4, §5.5, §5.6 (button ink sweep, nav ink underline), §5.7, §9 safety net.
2. Server components: `Reveal`, `SectionLabel`, `Seal`, `GuillocheDivider` (+ `GuillocheCorner`), `ScrollProgress`, `PleadingMargin` (SD-1).
3. Static patterns in `public/brand/pattern/`: `guilloche-divider.svg`, `guilloche-corner.svg`, `grain.svg` (each ≤ 8 KB, navy, generic).
4. Global chrome: white sticky header with the supplied lockup, the non-affiliation strip (unchanged), the navy footer with the oversized wordmark reveal, the scroll-driven seal-text ring and the signature stroke.

## Layout per breakpoint (320 / 768 / 1280)

| Piece | 320 | 768 | 1280 |
|---|---|---|---|
| Strip | Unchanged: amber-50 / amber-800, 14 px, wraps to 2 lines | 1 line | 1 line |
| Header (64 px, sticky) | Seal 40 px + short wordmark `eNOTARY` (< 360 px), Menu button | Full lockup (seal 46 px + 2-line wordmark, 145 px wide), Menu button | Full lockup, nav with ink underline, `Start a request` with ink sweep |
| Footer | Ring + seal centred, link groups 1 column, disclaimer, signature + ©, stacked 2-line wordmark | Ring centred, link groups 2 columns, stacked wordmark | 12-col: ring col 1–3, 4 link groups col 4–12; disclaimer col 1–8, signature + © col 9–12; 1-line wordmark |

## Signature devices used (SD-x) and where

- SD-1 Pleading margin: `PleadingMargin` wrapper, opt-in, `lg`+ only. Not mounted on any page in this step.
- SD-2 § label: `SectionLabel` component, not mounted yet (no page sections in scope).
- SD-3 Guilloche: divider band along the top edge of the footer (on-dark tone); corner and divider assets ready for later steps.
- SD-5 Signature stroke: footer, beside the copyright line.
- SD-4 stamp and SD-6 folded corner: CSS primitives only (`.stamp`, `.card-fold`), used from step 3.

## Motion per section (primitive, range, distance, reduced-motion state)

| Element | Primitive | Timeline / range | Travel | Reduced motion / no `animation-timeline` |
|---|---|---|---|---|
| Header | none on load (above the fold) | shadow layer `opacity` 0→1 on `scroll(root)` 0–120 px | 0 | No shadow; border only |
| Header nav links | ink underline `scaleX` 0→1 | hover / focus-visible, `--dur-base` | — | Instant |
| Header CTA | navy ink sweep `translateX`, `:active` `scale .98` | hover / focus-visible | — | Instant |
| Mobile menu panel | `@starting-style` fade + 8 px drop | on open | `--dist-sm` | Instant |
| Footer wordmark | rise (`translateY` 100 %→0) inside an `overflow: clip` mask | named `view-timeline` on wrapper, `entry 0% entry 85%` | own height | Fully shown |
| Footer seal ring | `rotate` 0→1 turn | `scroll(root)` | — | Static |
| Footer signature | `.draw` (`stroke-dashoffset`) | `view()`, `entry 10% cover 40%` | — | Fully drawn |
| Reading progress | `scaleX` 0→1 | `scroll(root)` | — | Hidden |

Max simultaneous animations in the footer: 3 (ring, signature, wordmark), within the mobile cap of 3.

## Components and files to create or change

Create:
- `src/styles/motion.css`
- `src/components/ui/reveal.tsx`, `section-label.tsx`, `seal.tsx`, `guilloche.tsx`
- `src/components/layout/scroll-progress.tsx`, `pleading-margin.tsx`, `wordmark.tsx`, `seal-ring.tsx`, `signature-stroke.tsx`
- `public/brand/pattern/guilloche-divider.svg`, `guilloche-corner.svg`, `grain.svg`
- `tests/unit/chrome-motion.test.tsx`

Change:
- `src/app/(site)/globals.css` (import motion.css, move the reduced-motion safety net there)
- `src/components/layout/header.tsx`, `footer.tsx`, `mobile-nav.tsx` (class names only, no logic)
- `docs/02-DESIGN-SYSTEM.md` (one-line banner only), `.gitignore` (`docs/plans/screens/`)

Path note: `structure.md` has no `src/styles/` folder; docs/11 §4 names `src/styles/motion.css`. structure.md is silent, so the docs/11 path is used. Components go in the existing `components/ui` (primitives) and `components/layout` (chrome) folders.

## JS islands touched (size estimate vs §8 cap)

None. New JS: 0 KB. `MobileNav` keeps its logic; only class strings change (a few bytes).

## CSS size estimate

Current CSS: 7.2 KB gzip. motion.css ≈ 3–4 KB raw, ≈ 1.2 KB gzip; new utilities in chrome ≈ 0.5 KB gzip. Expected total ≈ 9 KB gzip, well under 25 KB (stop threshold 22 KB). Patterns are referenced by URL (CSS `mask`), not inlined.

## Content sources and Needs owner input

- Header/footer copy: `src/content/en/common.ts` (unchanged). Address: `SITE_ADDRESS_LINES`. Email: `SITE.email.support`.
- Seal ring text: built from `SITE.legalName` and `SITE.address.locality`, which gives exactly `SHREE KRISHNA NON JUDICIAL STAMP · SIRPUR KAGAZNAGAR · ` (owner-approved factual text).
- Wordmarks: brand wordmark `TELANGANA eNOTARY` (the one permitted hard-coded string, structure.md §4).
- Needs owner input: none for this step. Stamp texts (docs/11 §10.3) are needed from step 3.

## Decisions

- **View Transitions (docs/11 §5.8):** the installed Next docs (`app/guides/view-transitions.md`) describe React 19.3 `<ViewTransition>` as working with no configuration. Route transitions are not in the scope list of this step, so they are deferred to step 7 (cross-page polish). Nothing is added now.
- **Folded corner (§5.7):** the snippet's `clip-path` keeps only the top-right triangle, which is the background colour, so the navy-100 flap never shows. The primitive keeps the same tokens and transition but draws the classic dog-ear (cut triangle in the section colour, flap in navy-100) and covers the 1 px card border.
- **Guilloche colour:** patterns are applied as CSS `mask-image` with `background-color: currentColor`, so the same navy file works on white (navy-900 at 7 %) and on navy (navy-100 at 8 %).
- **`content-visibility: auto`:** applied to the footer (below the fold on every page, not sticky, no sticky descendants), with `contain-intrinsic-size: auto <height>`.

## Risks (budget, compliance, accessibility)

- Footer wordmark is decorative navy-800 on navy-900 (1.27:1), `aria-hidden`, SVG text. Not a text pairing; listed in the report.
- Footer body text navy-100 on navy-900 (12.56:1) is an existing pairing that is not in docs/02 §1.2. Unchanged by this step; reported, not edited (docs 01–08 frozen except the banner).
- The ring and wordmark are SVG `<text>`; fallback fonts would change glyph widths, so `textLength` pins their widths (no layout shift).
- No crimson outside the seal. No "Government", "Official" or "Department" near the logo.

## Verification steps and expected scorecard

1. `npm run typecheck`, `lint`, `check:forbidden`, `check:catalogue`, `npx vitest run --coverage`, `build` (ensureStatic), `check:forbidden:build`, `check:budgets`.
2. Playwright screenshots of `/` and `/services` at 320 / 390 / 768 / 1280: default, `reducedMotion: 'reduce'`, 4× CPU throttle. Saved to `docs/plans/screens/01-foundation/` (gitignored).
3. Automated probes in the same run: horizontal overflow, CLS, long tasks, header height, touch-target sizes in the chrome.
4. No-`animation-timeline` simulation: rewrite the `@supports (animation-timeline…)` conditions in the served CSS so they fail, then assert every animated element shows its final state.
5. LHCI and axe scripts do not exist in `package.json` yet (Phase 10, T10.14). Reported as pending.

Expected chrome scores: honest, below 9.5 on dimensions that depend on page sections (layout, creativity) because only the chrome exists.
