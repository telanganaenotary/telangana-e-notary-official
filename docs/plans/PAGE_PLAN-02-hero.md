# PAGE_PLAN · 02 Home hero v2 "One request, sealed"

Governing: docs/11 (UI and motion standard) with Amendments A2–A4, plus a new Amendment **A5** (this plan,
owner sign-off pending). Prompt: "Kiro CLI prompt 02 · Hero banner v2". Decisions taken with the
requester on 2026-12-19: **1a** facts stay on the tinted band joined to the stage, now as a ruled ledger
with serials; **2a** the headline stays "prepared remotely." until the owner chooses; **3a** where the
prompt's numbers exceed docs/11 (tilt ±5°, −60 px scroll lift, ±24 px spread, `§ 00` numeral and SD-2
label, ledger serials on the home page), the prompt wins and A5 records it.

> Update 2026-12-22: decision **2a** is settled. The client confirmed the H1 "Telangana legal paperwork – at your doorstep." (docs/11 Amendment A9).

Starting point (already in the tree, uncommitted, from A4): once-played 3.2 s sequence, Replay button, no
crimson in the hero, three sheets, equal CTAs, trust list, tinted facts band, non-affiliation strip on `/`.
The reference captures in `docs/plans/hero-ref/` show this state; the prompt's §2 describes the older loop.

## Goal and sections (with § numbers)

§ 00 Hero only. One satisfying, once-played scene (sheets fan in, the agreement is written, the file
note drops and is ticked, the agreement is signed, a navy stamp lands), then the scene holds and rewards
interaction (Replay, stamp tap, pointer depth on desktop, scroll exit). No other section is touched.
The only change outside the hero is the header's scroll-state rule (hairline + shadow after 8 px).

## Layout per breakpoint (320 / 768 / 1280)

- **320–430 (mobile-first):** pleading margin hidden. Eyebrow (`§ 00` + drawn rule + text), H1,
  sub-line, two full-width stacked CTAs (48 px). Then the **compact stage (≈ 290–320 px)**: agreement at
  44 % width on the right, file note overlapping its left edge (as on desktop, not in its own row),
  Replay in the panel's free bottom-left corner. The facts band (ledger) joins the stage. Then the trust
  list (3 lines with icons, balanced, no break inside "call‑back"). The trust list is in the left column
  in DOM order; below `lg` the column wrapper is `display: contents` and the list takes `order: 3`, so it
  sits after the stage without duplicating markup. It holds no focusable content.
- **768:** same order; the stage is wider, CTAs sit side by side once each gets 16 rem.
- **1280 (≥ 1024):** 5 / 7 grid, top-aligned. Left: eyebrow, H1, sub-line, CTAs, trust row (3 columns
  from `xl`). Right: the stage **bleeds to the viewport's right edge** (panel and band extend by
  `max(1.5rem, 50vw − 600px + 1.5rem)`; right corners square). Oversized `§ 00` slab numeral in
  navy-100 behind the sheets, guilloche field at 6 % opacity behind the stack, three fanned sheets, the
  file note overhanging the panel's left edge (not clipped), stamp on the agreement. SD-1 pleading margin
  in the left gutter.

## Signature devices used (SD-x) and where

- SD-1 pleading margin: the hero section (`.pleading-margin`, lg+).
- SD-2 § label: the eyebrow becomes `§ 00` (decorative, `aria-hidden`) + drawn rule + the eyebrow text in
  SD-2 style (slab, teal-700). The eyebrow text itself is unchanged.
- SD-3 guilloche: the agreement's security band (same file as the field behind the stack,
  `public/brand/pattern/guilloche-divider.svg`, 1.1 KB, used as a CSS mask) and the field at ≤ 6 %.
- SD-4 ink stamp: navy, `DRAFT PREPARED` (approved text), lands as the climax with one ring ripple.
- SD-5 signature stroke: drawn on the agreement.
- SD-8 ruled ledger: the two facts, serials `01` / `02`, hairlines that draw.
- Typography §2.3: the `§ 00` stage numeral (slab 800, navy-100).

## Motion per section (primitive, range, distance, reduced-motion state)

Base styles are the **finished scene**. Every entrance animation uses `animation-fill-mode: backwards`
(hidden only during its own delay, no effect after it ends), so scroll-linked and pointer transforms
take over cleanly. Individual transform properties keep the layers apart: entrance and scroll use
`translate` / `rotate`, the pointer tilt uses `transform`.

Storyboard (desktop, starts at first paint, CSS only):

| t (ms) | Element | Primitive | Duration |
|---|---|---|---|
| 0 | Eyebrow rule | `scaleX` 0→1 | 400 |
| 200 | Desk panel | opacity | 400 |
| 200 / 290 / 380 | Stamp-paper sheet / affidavit / agreement (+ cast shadow with the agreement) | translate + rotate from flat, spring | 520 |
| 700 + 70·i | 8 agreement lines | `stroke-dashoffset` write | 180 |
| 700 / 820 | 2 ledger hairlines | `scaleX` | 400 |
| 1100 | File note | drop from −40 px, 2° rotate-settle, spring | 520 |
| 1400 + 300·i | 4 ticks + 4 teal row bars | `stroke-dashoffset` + `scaleY` | 260 |
| 2000 | Signature | `stroke-dashoffset` | 600 |
| 2640 | Navy stamp | §5.4 `stamp` keyframe | 420 |
| 2870 | Ring ripple (impact) | scale 1→1.4, opacity .25→0 | 330 |
| 2870 | Whole stack settle | `translateY` 2 px | 160 |
| 3200 + | Hold. No loop, no reset | — | — |

Concurrency check (desktop ≤ 6): 200–900 ms panel + 3 sheets + shadow = 5; ~1100 ms ≤ 3 lines + 1
hairline + note = 5; ticks ≤ 2 rows (tick + bar) + signature = 5; impact stamp + ripple + settle = 3.

Below `lg` (mobile ≤ 3): the panel, the shadow and the settle do not animate; lines write in 140 ms
(≤ 2 at once); ledger hairlines draw on their own view (`animation-timeline: view()`, entry 10 % → cover
30 %), not with the stage. The storyboard starts when the stage is 30 % in view: the island resets and
pauses the entrance animations on hydration if the stage is less than 30 % visible, then plays them from
zero via IntersectionObserver (CSS alone cannot start a time-based animation on view). Without JS the
scene plays on load and is finished by the time it is seen.

Interaction:
- **Replay** (44 px, `aria-label` "Replay animation", bottom-left of the panel at every width, never over
  art): fades the stack and note out (220 ms), restarts the storyboard, fades them back. **Stamp tap**
  restarts the stamp, ripple and settle only.
- **Pointer** (`(hover: hover) and (pointer: fine)`, desktop): the stack and note tilt ±5° (`rotateX/Y`,
  shared `perspective: 1200px` on the stage), depth `translateZ` 0 / 20 / 40 for the sheets, 70 for the
  note, 90 for the stamp, each with a compensating `scale` so the resting size is unchanged; a sheen
  follows the pointer on the agreement; the cast shadow moves away from the pointer. `will-change` only
  while the pointer is on the stage. Resets on leave (600 ms ease-out).
- **CTAs:** primary navy ink sweep (`.btn-ink`, white on navy 14.8:1) + arrow nudge; secondary border
  draw (`clip-path` reveal of a navy-900 2 px ring). Both on `:hover` and `:focus-visible`; `:active`
  scale .98. Trust icons lift 2 px on hover (decorative, no information).
- **Scroll exit** (desktop `lg` + hover, `@supports (animation-timeline: scroll())`, `scroll(root)`
  0 → 70 vh, 6 elements): stack lifts −60 px, stamp-paper sheet −24 px and affidavit +24 px apart, stamp
  rotates 3°, file note lifts only −20 px (it lingers), left column drifts +20 px (moves slower than the
  page). At scroll 0 every element is at its resting position.
- **Header:** hairline + soft shadow fade in over the first 8 px of scroll (`scroll(root)`); without
  support or under reduced motion they are always shown.

Reduced motion: the finished scene, no entrance, no tilt, no scroll effects, Replay hidden (the island
never goes live). docs/11 §9 safety net stays.

## Components and files to create or change

| File | Change |
|---|---|
| `src/components/home/hero.tsx` | 5/7 grid, pleading margin, `§ 00` eyebrow, left wrapper `contents` below lg, trust list order, CTA classes |
| `src/components/home/living-document.tsx` | Affidavit sheet, fan via CSS vars, settle + depth layers, guilloche band and field, `§ 00` numeral, navy reference chip, row bars, ripple, ledger with serials and hairlines, bleed classes, compact mobile layout |
| `src/components/home/hero-stage.tsx` | Replay (stack + note fade), stamp tap, start-on-view below lg |
| `src/components/home/pointer-tilt.tsx` (new) | `PointerTilt` client island: pointer vars, `data-pointer` |
| `src/styles/home.css` | Storyboard, bleed, tilt/depth/sheen, scroll exit, CTA border draw, icon lift, mobile reductions |
| `src/styles/motion.css` | Header scroll-state range 120 px → 8 px with a hairline; fallback visible |
| `src/components/layout/header.tsx` | The bottom border moves into the scroll-state layer (the one allowed header change) |
| `src/content/en/home.ts`, `src/lib/i18n/types.ts` | `art.affidavitTitle`, `art.refChip` (`Ref · TEN-YYMMDD-XXXXX`); non-breaking hyphen in "call‑back" (visually identical) |
| `tests/unit/home-hero.test.tsx` (+ snapshot) | Updated for the new scene, storyboard order, budgets of motion, island limits |
| `docs/11-UI-MOTION-STANDARD.md` | Amendment A5 |
| `docs/plans/screens/02-hero/` | Evidence captures |

## JS islands touched (size estimate vs §8 cap)

`HeroStage` (Replay, stamp tap, start-on-view) ≈ 0.8 KB gzip; `PointerTilt` ≈ 0.5 KB gzip. Total ≈ 1.3 KB,
under the prompt's 2 KB. Route JS for `/` is 13.4 KB of the 15 KB budget today (the current island is
≈ 1 KB of it), so the round must add < 1.6 KB net. CSS ≈ +2.5 KB gzip (14.3 → ≈ 16.8 KB of 25 KB).

## Content sources (module/Sanity field) and Needs owner input

All copy from `src/content/en/home.ts` (`hero`). Stamp text `DRAFT PREPARED`. Reference chip is the
placeholder format itself. Needs owner input:
1. Headline: keep "prepared remotely." or choose an alternative (options in the report).
2. Verify every factual claim visible in the hero (list in the report).
3. Sign off Amendments A4 and A5 (they supersede owner-approved A2/A3 items).

## Risks (budget, compliance, accessibility)

- Route JS headroom 1.6 KB: two islands must stay small; measured after build.
- 3D transforms on touch devices: tilt and depth exist only under fine pointers.
- Overlap at 320 px (note vs sheet, Replay vs note): verified by measured rectangles.
- Mobile reorder (CSS `order`): only non-focusable text moves; DOM order stays meaningful.
- Header change affects every page: visible hairline is preserved when scroll timelines are unsupported.

## Verification steps and expected scorecard

Gates: `typecheck`, `lint`, `check:forbidden`, `test`, `build` (ensureStatic), `check:budgets`, Lighthouse
mobile (production server), axe (`@axe-core/playwright`). Playwright (Edge channel), saved in
`docs/plans/screens/02-hero/`: 320/390/430/768/1280 screenshots; frames at 0–3.5 s (0.5 s steps) on
desktop and mobile; pointer capture; scroll at 0/20/40/60/80 % of the hero; reduced motion; scroll and
view timelines removed from the CSSOM; 4× CPU throttle with long-task and CLS observers. Scorecard filled
honestly in the report.
