# PAGE_PLAN · 02 Home hero (docs/11 §12 step 3)

Governing documents: docs/11 §1–§8, §10, §11 and docs/02 where not superseded. "09 §x" in docs/11 means docs/11 §x.

## Goal and sections (with § numbers)

§ 00 Hero only, on a white canvas (docs/11 D1). Sections § 01–§ 08 keep their current markup.

- Left: static H1, sub-line and the two existing CTAs from `src/content/en/home.ts`.
- Right: a paper stack of three generic sheets (affidavit, agreement, stamp paper) with a navy ink stamp (SD-4), and the overlapping Quick actions card (SD-6 folded corner, SD-8 ledger numerals).
- Branding: the hero says **Telangana eNotary** only. It never shows the business legal name or the street address (client rule).

## Layout per breakpoint (320 / 768 / 1280)

| Breakpoint | Layout |
|---|---|
| 320–430 | One column. H1 (display scale), sub-line, CTAs (wrap, 48 px) all above the fold at 320 × 760. Then a compact paper stack (full container width, ≈ 0.82 aspect) and the Quick actions card overlapping the bottom of the stack by 48 px. No tilt, no parallax |
| 768 | One column. Text at `max-w-prose`; stack capped at 30 rem and centred; card overlaps the stack |
| 1280 (lg+) | 12-col grid, 7/5 split, items centred. Right column: stack (max 30 rem) with the card overlapping its lower left edge, pulled 2 rem into the column gap. `PointerTilt` on the right column |

## Signature devices used (SD-x) and where

- SD-1 pleading margin: the hero opts in (`PleadingMargin as="section"`), lg+ only. Step 4 can lift it to page level.
- SD-3 guilloche: the band on the stamp-paper sheet (CSS mask, navy at 8 %), and a divider under the hero.
- SD-4 ink stamp: navy double ring, −8°, vector distress (an SVG mask with fixed specks and dashed ring gaps). **No `feTurbulence` or any SVG filter**, so nothing re-rasterises on touch devices.
- SD-5 signature stroke: deponent signature on the affidavit sheet.
- SD-6 folded corner: Quick actions card (`.card-fold`).
- SD-8 ruled ledger: Quick actions rows with serial numerals `01 02 03` (decorative, hidden from AT).

## Motion per section (primitive, range, distance, reduced-motion state)

All hero motion is time-based after first paint, runs once, and is gated by `prefers-reduced-motion: no-preference` **and** `@supports (animation-timeline: view())`. Without either, the art renders in its final state (sheets fanned, lines drawn, stamp placed).

| t (ms) | Element | Primitive | Concurrent |
|---|---|---|---|
| 120–640 | back + middle sheets | `fan-in` (transform from the front sheet's position to their own) | 2 |
| 650–1550 | affidavit placeholder lines | `draw` (`stroke-dashoffset`), 280 ms each, 110 ms stagger | ≤ 3 |
| 1500–1950 | affidavit signature | `draw` | 1 |
| 1950–2470 | ink stamp | `stamp` keyframe (`--dur-slow`) | 1 |
| on pointer | right column | `PointerTilt`: ≤ 4° rotateX/Y, rAF-throttled, `transform` only, desktop fine pointer only | — |
| hover / focus | Quick actions rows | arrow `translateX(4px)`; fold `scale(1.35)` | — |
| hover / focus | primary CTA | `.btn-ink` navy sweep | — |

At most 3 elements animate at once (mobile cap 3, desktop cap 6). H1, sub-line and CTAs never animate (LCP is the H1 text).

## Components and files to create or change

Create:
- `src/components/home/hero.tsx` (Server): section wiring.
- `src/components/home/paper-stack.tsx` (Server): three sheets + stamp, all `aria-hidden`.
- `src/components/home/quick-actions-card.tsx` (Server): `<nav>` with the three links.
- `src/components/ui/ink-stamp.tsx` (Server): reusable SD-4 stamp (also needed later for the form success view).
- `src/components/ui/pointer-tilt.tsx` (Client island).
- `src/styles/hero.css` (imported by `globals.css`).
- `tests/unit/home-hero.test.tsx`.

Change:
- `src/views/home.tsx`: hero section only.
- `src/content/en/home.ts` + `HomeDictionary` in `src/lib/i18n/types.ts`: add `hero.art` (sheet titles and stamp text). Not legal copy.
- `src/components/ui/icons.tsx`: add `ArrowRightIcon`.

## JS islands touched (size estimate vs §8 cap)

`PointerTilt`: estimate ≈ 0.4–0.7 KB gzip including its chunk wrapper. Cap 1 KB. Site-wide new-JS cap 8 KB (0 used so far).

## Content sources and Needs owner input

- H1, sub-line, CTAs, Quick actions: `home.hero.*` (unchanged).
- New `home.hero.art`: sheet titles `AFFIDAVIT`, `AGREEMENT` (generic document-type labels), stamp text `READY FOR NOTARY`.
- **TODO(owner):** confirm the stamp text `READY FOR NOTARY` (docs/11 §10.3 lists it as proposed).
- **TODO(owner):** confirm the stamp-paper sheet treatment. It is deliberately generic: a guilloche band and an empty frame, with no "India Non Judicial" heading, no emblem, no value, no serial number.

## Risks (budget, compliance, accessibility)

- Compliance: illustration sheets carry only placeholder lines and two generic titles. No serial numbers, QR codes, holograms, emblems, "Government" or "Official". The stamp text avoids the banned words in §10.3.
- Accessibility: all art is `aria-hidden`; the card is a labelled `<nav>`; links ≥ 48 px with the global focus ring; teal-700 on white 5.47:1.
- CLS: the stack has a fixed `aspect-ratio`; motion is transform/opacity/stroke only.
- CSS budget: hero.css ≈ 0.6–0.9 KB gzip (current 9,136 B of 25 KB).

## Verification steps and expected scorecard

1. typecheck, lint, check:forbidden, check:catalogue, `vitest run --coverage`, build (ensureStatic), check:forbidden:build, check:budgets.
2. Playwright on `/` at 320/390/768/1280 × default / reduce / 4× CPU / no-`animation-timeline`, saved to `docs/plans/screens/02-home-hero/`, with probes for overflow, CLS, LCP element, long tasks, target sizes and final-state art.
3. Lighthouse and axe: scripts not in `package.json` yet (Phase 10). Reported as pending.
