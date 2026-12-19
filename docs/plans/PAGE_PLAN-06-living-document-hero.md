# PAGE_PLAN · 06 Living-document hero (docs/11 Amendment A3)

Branch: `feat/living-document-hero`. Snapshot before this work: commit `ceb40cf` on `main`.
Undo: `git switch main` (the branch can be deleted with `git branch -D feat/living-document-hero`).

## Goal

Replace the request-lifecycle flowchart on the right of the home hero with one physical object that
tells the same story: a drafted document on a desk, with an office routing slip clipped to it. The
slip is the lifecycle (real HTML text, an ordered list). The document is drawn, signed and stamped
once on load; afterwards the slip and the stamp quietly replay the cycle, with a pause control.

Owner decisions (2026-12-20): an idle loop is allowed with a pause control; one small client island
on `/` is allowed; the flowchart is retired.

## Design direction: made by a designer, not generated

Things that read as "AI hero" and are **not used**: floating glass chips around the art, glowing
gradient blobs, orbiting or spinning rings, pulsing dots, a traveling baton on a stepper, bobbing
or floating objects, 3D card tilt, icon-in-rounded-tile repeated four times, everything in one
rounded card with a soft shadow, sparkles.

What is used instead:

- **Real material and real office artefacts.** An A4 sheet (1 : 1.414) with an engraved micro-line
  band, letter-spaced title and a double rule; a second page underneath; a wire paper clip; an
  amber office routing slip ("file movement slip") with ruled rows and pen ticks; a worn navy ink
  stamp. All are objects people in a notary office or stamp-vendor shop handle every day.
- **Breaking the frame.** The desk panel is a quiet surface; the sheet rises above the panel's top
  edge and the slip hangs over the sheet's left edge. Asymmetric, not centred.
- **Editorial caption** instead of info chips: two short facts set as a figure caption under the
  panel, separated by a hairline, beside the pause control.
- **Motion with physical intent.** Lines are written at hand speed, the signature is drawn, the
  stamp is pressed with an approach, impact and a 1.5 px give of the paper. Ticks are written on the
  slip in the order of the story. Nothing bobs or glows.
- **Light, not tilt.** On a desktop pointer the sheet's cast shadow shifts away from the pointer, as
  if the reader were a light source. The object itself never rotates.

## Layout per breakpoint (320 / 768 / 1280)

| Breakpoint | Layout |
|---|---|
| 320–639 | Below the CTAs. Panel full width; sheet 74 % wide on the right, rising 24 px above the panel; slip 62 % wide over the lower left of the sheet. Caption row wraps under the panel. Total ≈ 360 px |
| 640–1023 | Same composition, capped at 34 rem and centred |
| 1024+ | Right half of the 6/6 split. Sheet 60 % of the column, slip 46 %, stamp over the sheet's lower right |

## Signature devices

SD-3 guilloche (engraved micro-line band on the sheet, inline SVG lines, navy at low opacity),
SD-4 ink stamp (`InkStamp`, text `DRAFT PREPARED`), SD-5 signature stroke, SD-8 ruled ledger (the
slip rows, no serial numerals per A2 §5). One crimson ribbon bookmark on the sheet (A2 §2).

## Motion

Entrance (once, CSS only, after first paint, `prefers-reduced-motion: no-preference`):

| t (ms) | Element | Primitive | Concurrent |
|---|---|---|---|
| 250–1400 | 6 body lines on the sheet | `draw`, 340 ms each, 160 ms stagger | ≤ 3 |
| 600 / 1050 / 1500 | slip ticks rows 1–3 | `draw`, 260 ms | ≤ 3 |
| 1450–1950 | signature | `draw` | 2 |
| 2000–2520 | stamp | `stamp` keyframe; paper `give` at impact | 2 |
| 2350 | slip tick row 4 | `draw` | 1 |

Idle loop (14 s, only after the island sets `data-live`, paused by the control or while offscreen):
ticks fade and are rewritten in order; the stamp lifts and is pressed again with the paper give.
Rest state is the finished document for about 9 s of every cycle.

Pointer light (desktop fine pointer only): the shadow layer translates ≤ 10 px, 600 ms ease-out.

Reduced motion: the finished document, no loop, no pointer light, the pause control is hidden.
No JS: the entrance plays, no loop, no pause control.

H1 column never animates (LCP stays the H1 text). The highlight phrase gets a static marker band.

## Files

Create: `src/components/home/hero-stage.tsx` (client island), `src/components/home/living-document.tsx`
(server). Change: `hero.tsx`, `home.ts`, `types.ts`, `home.css`, `ui/icons.tsx` (pause/play),
`tests/unit/home-hero.test.tsx`, docs/11 (Amendment A3), `motion.css` header comment.
Delete: `remote-lifecycle-diagram.tsx`.

## JS island

`HeroStage`: sets `data-live`, pause/play state, IntersectionObserver offscreen pause, pointer
light variables (rAF-throttled). Estimate ≤ 1 KB gzip. Site-wide new-JS cap 8 KB.

## Needs owner input

- **TODO(owner):** stamp text `DRAFT PREPARED` (docs/11 §10.3 lists it as proposed). `READY FOR
  NOTARY` is avoided here because the hero says "handled remotely".
- **TODO(owner):** sheet title `AGREEMENT` (generic document type).

## Risks

- WCAG 2.2.2: the loop runs longer than 5 s, so the pause control is mandatory and visible.
- Compliance: no values, serials, emblems or legible legal text on the sheet; no "official" words.
- CLS: fixed aspect ratios on the panel and sheet; motion is transform, opacity and stroke only.

## Verification

typecheck, lint, check:forbidden, check:catalogue, unit tests, build (`ensureStatic`),
check:forbidden:build, check:budgets; Playwright screenshots at 320 / 390 / 768 / 1280, reduced
motion, and a mid-animation frame, saved to `docs/plans/screens/06-living-document-hero/`.
