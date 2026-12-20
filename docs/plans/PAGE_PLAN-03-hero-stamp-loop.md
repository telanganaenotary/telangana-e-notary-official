# PAGE_PLAN · 03 Home hero: stamp-paper realism, crimson ink, live loop

Governing: docs/11 (UI and motion standard; its title still reads "09") with Amendments A2–A6, plus owner
decisions **D6–D8** (recorded in docs/11 §1 by this round) and Amendment **A7** (this plan). Prompt: "Kiro CLI
prompt 03 · Hero: stamp-paper realism, red ink, live loop". Scope: the home hero only. Outside the hero the
round touches only the token file (`--color-crimson-*`) and the docs that record the decisions.

Starting point: hero v2 (A5) plus the owner's uncommitted edits in the working tree (Noto Serif headings,
plain eyebrow, A6 maroon stamp-paper blank). Those edits are kept and built on, not reverted.

Reference material: `docs/plans/hero-ref/` holds the latest hero captures (`desktop.png`, `mobile.png`,
which predate the uncommitted edits) and two videos. **The owner's stamp-paper collage is not in the
folder**, so the artwork follows the feature list in prompt §3 (colour tint, band layout, denomination
placement) and copies no third-party image. Fresh "before" captures: `screens/03-hero/before-*.png`.

## Goal and sections (with § numbers)

§ 00 Hero only. Four changes:

1. The back sheet reads as a real non-judicial stamp paper at a glance (D8). It shows at least 40 % of its
   area at rest, measured against the agreement.
2. The `DRAFT PREPARED` stamp turns crimson with a static ink bleed (D6) and sits fully inside the agreement,
   over its signature line.
3. The intro plays once (unchanged 3.2 s storyboard from prompt 02). After it, an ambient "shuffle" loop runs
   with a Pause/Play toggle (D7).
4. Layout fixes: at least 24 px between the copy and any art, side-by-side CTAs from 640 px, and no stamp or
   art touching the viewport edge.

## Decisions taken in this plan (cited)

| # | Decision | Why |
|---|---|---|
| P1 | **D6** crimson tokens `--color-crimson-{700,300,100,50}`. 700 = `#BC2626` is sampled from the seal in `public/brand/logo.svg`; 100 = `#F6E2E2` is the logo's tint. They are used only inside `.doc-stack` (stamp, stamp-paper tint and seal, bookmark). The A6 `stamp-*` maroon tokens are retired (the hero was their only user) | D6 |
| P2 | **D7** loop is gated on the island (`[data-live]`), so without JS there is no loop and no unpausable motion | D7 (a), WCAG 2.2.2 |
| P3 | **D8** stamp paper: generic guilloche, `₹1,000`, `ONE THOUSAND RUPEES`, `NON-JUDICIAL`, seal ring, margin rule, watermark rosette, fibre pattern. No emblem, script, serials, "INDIA" / "BHARAT" / "Government" / "Revenue" | D8, prompt §3 |
| P4 | The important print (ribbon, seal, denomination, words) sits in the **left 42 %** and the top band, the parts that show beside and above the agreement | 40 % rule |
| P5 | Grid from `lg`: `minmax(28rem, 5fr) / 7fr` instead of 5/12 + 7/12. The copy column never drops below 448 px, so both CTAs fit side by side at 1024 px. At ≥ 1248 px the split equals today's 5/7 | prompt §6.2 |
| P6 | CTAs: stacked full width below 640 px; from 640 px a row with content-sized buttons that grow to fill (`flex-auto`), so they are no longer equal width (supersedes A4.7 "equal width") | prompt §6.2 |
| P7 | Scroll exit keeps 3 elements: stack lift −60 px, note linger −20 px, copy drift +20 px. The per-sheet spread and stamp turn are **dropped**: they lived on the art itself, inside what is now the loop layer, and would fight the pull-out | prompt §5 layering |
| P8 | Toggle: `aria-pressed` plus a **constant** accessible name "Pause animation" (pressed = paused). The tooltip switches to "Play animation" when paused. Switching the `aria-label` on a pressed-state button makes the screen reader say "Play animation, pressed", which contradicts itself (WAI-ARIA APG toggle button pattern). **Owner can choose** the literal prompt variant | correctness over spec |
| P9 | The loop table is implemented exactly as percentages of `--loop-period`. **Conflict:** at 8 s the act spans 50–92 %, which leaves 4.64 s of stillness against rule D7 (d) ≥ 5 s. Rule (d) holds only from 8.7 s. Default stays 8 s as specified; recommendation to the owner: 9 s | prompt §5 vs D7 (d) |

## Layout per breakpoint (320 / 768 / 1280)

The stage gains a reserved **control row** at the bottom of the desk (68 px). The Pause/Play toggle (44 px)
and the `Illustration only.` caption sit side by side at its left. No art reaches into the row's left part,
and the scroll lift moves art away from it.

- **320–430:** copy, CTAs stacked, then the stage. The agreement sits at 50 % width on the right. The stamp
  paper fans up-left (−42 %, −9 %, −6°). The note starts 30 % of the stage width lower than the agreement,
  so the stamp paper's left strip (ribbon, seal, denomination) shows above it. The stack starts 40 px into
  the stage, which leaves room for the pull-out above it (≥ 12 px clear of the CTAs). Stage ≈ 430 px, then
  the facts band and the assurances.
- **768:** same order. The stage is max 34 rem, centred. Stack 52 %. CTAs sit side by side.
- **1280 (≥ 1024):** two columns (P5). Copy pt 56 px aligns the eyebrow with the desk panel's top. The stack
  is 50 % of the stage and starts 80 px down, so the pull-out (up to ≈ 120 px above the agreement) stays
  inside the hero. The note breaks out of the desk by 4 px only (was 32), because its −2° turn swings its lower-left corner further left: copy-to-art clearance measured ≥ 30 px.
  The panel and facts band still bleed to the viewport edge, but every art element ends ≥ 24 px inside it.

## Signature devices used (SD-x) and where

SD-1 pleading margin (unchanged), SD-3 guilloche (the agreement band and field as before, plus a generic
two-tone lattice and rosettes drawn inline on the stamp paper, D8), SD-4 ink stamp (crimson, D6), SD-5
signature, SD-8 facts ledger (unchanged).

## Layer structure (prompt §5)

```
.doc-desk (perspective, fine pointers)
├─ .doc-panel                        desk, grid, numeral, guilloche field
├─ .doc-stack                        SCROLL layer: lift (translate, scroll(root))
│  └─ .doc-tilt                      POINTER layer: rotateX/Y (transform)
│     └─ .doc-settle                 intro impact dip (transform, once)
│        ├─ .doc-shadow              cast shadow (pointer light)
│        ├─ .loop-paper              LOOP layer: pull-out (translate / rotate / scale)
│        │  ├─ .paper-lift           deeper shadow, opacity (desktop)
│        │  └─ .doc-stamppaper       art: rest fan + intro sheet-in (translate / rotate), depth (transform)
│        │     ├─ <svg> stamp paper
│        │     └─ .paper-seal        seal ring: pulse (scale), an HTML layer so it composites
│        ├─ .doc-affidavit           art
│        └─ .loop-sheet              LOOP layer: agreement nudge (translate / rotate)
│           ├─ .doc-sheet            art: intro sheet-in, depth
│           └─ .doc-stamp            depth; position inside the sheet
│              ├─ .doc-ripple        intro ripple (once)
│              ├─ .loop-ripple       loop ripple (desktop)
│              └─ .stamp-press       LOOP layer: re-press (scale / opacity)
│                 └─ svg.stamp       intro stamp keyframe (transform, once)
└─ .doc-slip                         intro drop + scroll linger + tilt (unchanged; not paused)
```

Every animation owns its own element and property, so the scroll, tilt, loop and intro transforms
multiply instead of overriding each other. `transform-origin` of `.loop-paper` is the stamp paper's own
centre (18 % 36 %), so the extra −7° turns the sheet in place.

## Motion per section (primitive, range, distance, reduced-motion state)

Intro: unchanged storyboard (PAGE_PLAN-02): sheets 200/290/380 ms, lines from 700, note 1100, ticks
1400 + 300·i, signature 2000, stamp 2640, ripple and settle 2870, end 3.2 s.

Loop: `--loop-period: 8s` (owner range 6–10 s), `--loop-delay: 4.2s` (intro 3.2 s + 1 s, counted from when
the island goes live, after the intro has started). Each loop element runs one `infinite` keyframe with
per-segment easing. Fill mode is `none` and the 0 % and 100 % frames equal the rest pose, so nothing
resets.

| % | 8 s | Element | Change | Easing |
|---|---|---|---|---|
| 0–50 | 0–4.0 | all | hold | — |
| 50–64 | 4.0–5.1 | `.loop-paper` | translate (−64, −34) px desktop / (−40, −22) px below lg, rotate −7° (−6 → −13), scale 1.03 | `--ease-spring` |
| 50–56 | 4.0–4.5 | `.paper-lift` | opacity 0 → 1 (desktop) | `--ease-out` |
| 50–64 | 4.0–5.1 | `.loop-sheet` | translate (+10, +2) px, rotate +0.6° | `--ease-spring` |
| 66–76 | 5.3–6.1 | `.paper-seal` | scale 1 → 1.08 → 1 | `--ease-in-out` |
| 78–92 | 6.2–7.4 | `.loop-paper`, `.loop-sheet` | back to rest | `--ease-in-out` |
| 80–82 | 6.4–6.6 | `.stamp-press` | lift: scale 1.15, opacity 0 | `--ease-in-out` |
| 82–84 | 6.6–6.7 | `.stamp-press` | land: scale 0.97 → 1, opacity 1 (artwork at .92) | `--ease-out` |
| 84–88 | 6.7–7.0 | `.loop-ripple` | scale 1 → 1.3, opacity .25 → 0 (desktop) | `--ease-out` |
| 88–92 | 7.0–7.4 | `.paper-lift` | opacity 1 → 0 (desktop) | `--ease-in-out` |
| 92–100 | 7.4–8.0 | all | hold | — |

Concurrency: mobile at most 3 (paper, agreement, stamp at 80–84 %; no shadow fade, no ripple). Desktop at
most 4 (paper, agreement, stamp and shadow cannot overlap: the shadow fades in by 56 % and out from 88 %;
the ripple runs 84–88 %).

Control and behaviour (island `HeroStage`):
- Pause/Play toggle (44 px, bottom-left control row, visible focus ring) sets `data-paused`. Loop and intro
  animations get `animation-play-state: paused`, so the scene holds its current pose. The scroll-linked
  stack and note are never paused (pausing a scroll timeline makes it jump when resumed).
- An IntersectionObserver (thresholds 0 / 0.1 / 0.3) on the desk sets `data-off` below 10 % visible, and so
  does `document.hidden`. Both pause the same set and resume on return, unless the visitor paused manually.
  The existing start-on-view below lg (30 %) shares the observer.
- A stamp click or tap replays the intro stamp, ripple and settle once (existing `data-tap` reset). The loop
  elements are separate, so their phase is untouched.
- A change to `prefers-reduced-motion: reduce` during the visit drops `data-live`. Reduced motion means no
  island: the finished scene, no loop, no tilt, no scroll effect, toggle hidden.

## Components and files to create or change

| File | Change |
|---|---|
| `src/components/home/living-document.tsx` | New stamp-paper SVG and seal layer, loop wrappers, stamp inside the sheet, desk padding and control row, note offset, crimson bookmark |
| `src/components/home/hero-stamp.tsx` (new) | Hero-only crimson `DRAFT PREPARED` stamp with a static `feTurbulence` + `feDisplacementMap` bleed (the shared navy `ui/ink-stamp.tsx` stays untouched) |
| `src/components/home/hero-stage.tsx` | Pause/Play toggle, offscreen and hidden-tab pause, reduced-motion change. Replay removed. Icons and caption come in as server-rendered props |
| `src/components/home/hero.tsx` | P5 grid, CTA row, copy padding, toggle icons and caption props |
| `src/styles/home.css` | Loop keyframes and rules, pause rules, layer setup, reduced scroll exit (P7), retire replay rules |
| `src/app/(site)/globals.css` | `--color-crimson-*` tokens; `stamp-*` removed |
| `src/content/en/home.ts`, `src/lib/i18n/types.ts` | `motion.pause` / `motion.play`, `art.illustrationNote`, `art.stampPaper.{words, band}` |
| `tests/unit/home-hero.test.tsx` (+ snapshot) | Loop, layering, pause, crimson scope, stamp-paper limits, sizes |
| `docs/11-UI-MOTION-STANDARD.md` | D6–D8 in §1, Amendment A7 |
| `docs/02-DESIGN-SYSTEM.md` | Crimson tokens and contrast rows |
| `docs/plans/screens/03-hero/` | Capture script and evidence |

## JS islands touched (size estimate vs cap)

Hero JS today: `HeroStage` + `PointerTilt` ≈ 1.45 KB gzip. The toggle, observer and listeners add ≈ 0.35 KB,
and removing Replay saves ≈ 0.15 KB, for an estimated total ≈ 1.7 KB (cap 3 KB). Route JS for `/` must stay
≤ 15 KB. CSS ≈ +1.4 KB gzip (cap 25 KB). The stamp-paper SVG is estimated at ≈ 4–5 KB of HTML (cap 10 KB,
asserted in a unit test).

## Content sources (module/Sanity field) and Needs owner input

All strings come from `src/content/en/home.ts`. The face value is `DENOMINATIONS.at(-1)` (₹1,000); a test
ties `ONE THOUSAND RUPEES` to it. Headline and copy are unchanged.

Owner questions:
1. Caption: keep `Illustration only.` (optional), reword it, or drop it?
2. Loop period: 8 s as specified gives 4.64 s of stillness, under D7 (d). Use 9 s (5.2 s still) or accept 8 s?
3. Facts list: confirm `₹10–₹1,000 face value`, the no-markup note, and `USA · UAE · UK · Canada`.
4. Toggle naming (P8): APG pattern (constant name + `aria-pressed`) or the literal prompt variant?
5. The stamp-paper wording `NON-JUDICIAL` / `ONE THOUSAND RUPEES` (D8) and the CTA width change (P6).
6. Add the collage to `docs/plans/hero-ref/` if a closer match to it is wanted.

## Risks (budget, compliance, accessibility)

- Compositing: the loop must run on the compositor. Risky features are `linear()` easing, `var()` inside
  keyframes and individual transform properties. The trace check reads Chrome's `compositeFailed` flags;
  if any loop animation fails, its keyframes switch to plain values.
- The SVG filter on the stamp is rasterised once per layer. It must not re-rasterise per frame: check paint
  events during the loop.
- Overlap: the toggle, caption and copy against the art across the whole loop. Measured on every frame.
- Compliance: no emblem, no script, no serials, no "INDIA", and the caption is real text.

## Verification steps and expected scorecard

Gates: `typecheck`, `lint`, `check:forbidden`, `test`, `build` (`ensureStatic`), `check:forbidden:build`,
`check:budgets`, Lighthouse mobile (production server), axe. Playwright (Edge channel) evidence in
`docs/plans/screens/03-hero/`: 0.25 s frames over one 8 s loop at 1280 and 390, three consecutive cycles
(pose at the same phase), mid-loop scroll, pointer move, paused, reduced motion, `animation-timeline`
removed, 4× CPU throttle. Chrome trace of an idle window (main-thread events, paints, `compositeFailed`),
plus off-screen and hidden-tab checks (loop animations paused).


## Results (2026-12-20, production build, Edge/Chrome 159)

| Check | Result | Evidence |
|---|---|---|
| Stamp paper visible at rest (vs agreement) | 40.6–41.5 % at 320–1920 px; 58–74 % pulled out | `results.json` → `widths.*.rest.paperVisible` |
| Copy-to-art clearance (1024–1920 px, every pose) | ≥ 30.4 px (first pass: 21.9 px, fixed by the note offset) | `widths.*.poses` |
| Stamp fully inside the agreement (every pose) | yes, ≥ 9 px margin; was clipped before | `stampMargins` |
| Controls vs art / caption | no overlap at any width or pose | `controlsOverlapArt` |
| CTAs | stacked < 640 px, one row from 640 px (fits at 1024 px: 199 + 237 px) | `ctas` |
| Horizontal scroll | none at 320–1920 px | `horizontalScroll` |
| Three cycles | still pose, held pose and seam poses identical; intro strokes stay drawn | `threeCycles` |
| Mid-loop scroll | stack −24.8 px (scroll) and paper −64/−34 px, −7° (loop) at once | `midLoopScroll`, `scroll-mid-loop-260px.png` |
| Pause | pose held 1.5 s, resumes from it; `aria-pressed` true, name constant, 3 px focus ring | `pause`, `paused.png`, `toggle-focus-visible.png` |
| Off screen / hidden tab | `data-off`, loop paused, resumes on return (hidden tab simulated: headless keeps tabs visible) | `offscreenAndHidden` |
| Reduced motion | no island, no running animation, toggle hidden, caption shown | `reducedMotion` |
| No `animation-timeline` | no scroll lift, loop still time-based | `noTimeline` |
| 4× CPU | LCP = H1, CLS 0, no long task after hydration (≈ 1.5 s) | `cpu4x` |
| Trace, one cycle | 0 main-thread events in still window 1 (3.7 s) and the act (3.4 s); main-thread frames only at the cycle seam | `trace-summary.json` |
| axe (hero only) | 0 violations, live and paused, desktop and mobile | `axe-hero.json` |
| Lighthouse mobile, median of 4 | 89 / 93 / 100 / 100 (baseline commit 85 / 93 / 100 / 100) | `lighthouse-summary.json` |
| Hero JS | 1.56 KB gzip (cap 3 KB); `/` route JS 14.0 KB (cap 15 KB); CSS 16.5 KB (cap 25 KB) | `.next/budgets-report.json` |

Open items found while measuring (outside the hero, not changed): axe `definition-list` / `dlitem` in the
services section and `label-content-name-mismatch` on the header logo link (Accessibility 93 on every run,
baseline included); Lighthouse Performance under 95 on this machine for both builds; Lighthouse 13.8 + Chrome 159
fail with NO_NAVSTART unless the COOP header is stripped (measurement proxy in `lighthouse-ab.mjs`).
