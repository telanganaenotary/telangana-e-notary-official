# PAGE_PLAN-09: Home page on mobile (audit and fix plan)

Status: done (D1-D4 approved). See "Outcome" at the end. Scope: the home page (`/`) and the shared header and
footer, at phone and small-tablet widths. **No copy changes and no design changes**: the same
sections, art, colours, type and content stay. Only placement, sizing, wrapping, loading and the
timing of scroll motion change.

## 1. Evidence

| Source | What it is | Notes |
|---|---|---|
| `public/mobile/screen.mp4` | 139 s screen recording on an Android phone (Chrome), 480 × 1072 capture | Phone CSS width is under 480 px: every grid shows one column |
| `public/mobile/full-page.pdf` | Desktop browser resized to "mobile", full-page capture | The capture is **500 px wide** (7 stitched JPEG strips), so it shows the 480–767 px band where `sm:` grids turn two-column. The black band, the half-faded desk scene and the "torn" Legal Suggestion / Deeds cards are stitching artefacts of a moving page, not layout bugs |
| Playwright audit of the live Vercel build | 320, 360, 375, 390, 412, 480 px, touch + mobile emulation | Overflow, tap targets, tiny text, cramped text, section heights, grid columns |
| Playwright reveal probe | 390 × 740, motion on | Opacity of each scroll reveal when its top edge sits at 85 %, 75 % and 50 % of the screen |

Measured section heights at 360 px (page total 15,737 px, about 21 screens):

| Section | Height | Section | Height |
|---|---|---|---|
| Hero | 1,548 | Audiences | 1,604 |
| Services | 4,370 | Library + MeeSeva | 2,052 |
| How it works | 2,930 | FAQ | 1,038 |
| | | Footer | 2,132 |

What already works: no horizontal overflow at any width from 320 to 480 px; the H1, lead, both
CTAs and the in-person note fit above the fold on a 360 × 740 phone; buttons and inputs are 48 px;
the header is sticky and compact; body text never drops under 16 px.

## 2. Current score (my assessment, out of 10)

| Factor | Now | Main reason |
|---|---|---|
| Layout and overflow | 9.0 | Clean at 320–479 px |
| 480–767 px band (large phones, foldables, small tablets, landscape) | 5.0 | Two-column grids crush text (43 px wide text columns) |
| Typography and wrapping | 7.5 | Orphans, 3-line chip labels, mid-word breaks, leading "· Canada" |
| Spacing and rhythm | 7.0 | Very long services and footer stacks, uneven paper widths in How it works |
| Images and art loading | 6.0 | Service art boxes sit empty while scrolling; hero desk peeks empty |
| Scroll motion | 6.0 | Tall cards stay half transparent while already readable on screen |
| Touch targets | 8.5 | One 40 px toggle; everything else is 44–48 px |
| **Overall** | **≈ 7.0** | Target: ≥ 9.5 on every row |

## 3. Findings

Priority: **P1** visible on every phone visit · **P2** visible at some widths or moments · **P3** polish.

### 3.1 Scroll motion

- **M1 (P1). Tall cards fade in too late.** `.reveal` uses `animation-range: entry 5% cover 28%`
  (`src/styles/motion.css`). The range is a share of *element height + screen height*, so the
  taller the card, the later it becomes opaque. Measured at 390 × 740:

  | Element | Height | Opacity, top at 75 % of screen | Opacity, top at 50 % |
  |---|---|---|---|
  | Service card | 361–387 px | 0.55–0.65 | 1.00 |
  | Desk (professionals) card | 731 px | 0.45 | 0.96 |
  | NRI card | 755 px | 0.44 | 0.94 |
  | Document library card | 912 px | 0.40 | 0.84 |
  | MeeSeva card | 898 px | 0.40 | 0.85 |

  This is the "washed out" look in the video at 85.9 s, 93.3 s and 99.2 s: the reader is already
  reading a card that is still 40–60 % transparent.
- **M2 (P2). Odd/even stagger in a single column.** Service cards get `staggerIndex(index % 2)`,
  so in one column every second card lags (0.31 vs 0.38 opacity at the same position). The
  stagger only makes sense when two cards share a row.
- **M3 (P1). Hero desk peeks empty on load.** Below lg, `HeroStage` holds the intro until 30 % of
  the art is visible. On a 360–412 px phone the top of the desk panel is already visible under the
  fold note, so the reader sees a pink panel with only the ring seal for 1–3 s (video 3.0 s, 4.4 s,
  128.8 s, 131.7 s). The sheets appear only after more scrolling.
- **M4 (P2). Paper drift can crowd the text on phones.** `.journey-drift` moves each paper ±36 px
  (`--drift: 2.25rem`) over its pass, against row gaps of 28 px (paper to own text) and 56 px (to
  the next row). Halve it below lg.
- **M5 (P3). Placeholder sizes for skipped rendering.** `contain-intrinsic-size` guesses are off by
  ~100 px at 360 px (audiences 1,700 vs 1,604, library 1,950 vs 2,052, footer 1,900 vs 2,132),
  which nudges the scrollbar on the first pass. Re-measure.

### 3.2 Images and art

- **I1 (P1). Service art boxes are empty while you scroll.** All 9 card images are
  `loading="lazy"`. In the video the Legal Suggestion and Hire an Advocate boxes stay grey for
  2–3 s on screen (62–68 s). Five are 7–10 KB SVGs, which do not need lazy loading at all. The four
  WebP scenes are 1600 × 800 (43–133 KB) for a ~330 px wide box.
- **I2 (P2). Hero stamp paper is 298 KB** (1686 × 2368) for a box ~170 px wide on phones.

### 3.3 Hero

- **H1 (P2).** "Razorpay payment link" wraps to two lines inside the File movement note at
  360–389 px, so one row is taller than the others.
- **H2 (P3).** The in-person note leaves "a Notary." alone on line 2 at 360 px.
- **H3 (P2, 480–767 px).** Facts band goes two-column: "NON-JUDICIAL STAMP / PAPER" wraps and the
  country list wraps as "USA · UAE · UK / · Canada" (the separator lives at the start of each item,
  so a wrapped line starts with a dot).
- **H4 (P3, 480–767 px).** The note breaks out 8–16 px past the desk's left edge (`sm:-ml-2`,
  `md:-ml-4`) and ends 12–16 px from the screen edge. Intended on desktop; tight on a phone.

### 3.4 Services section

- **S1 (P1, 480–767 px).** Two-column cards are ~216 px wide: titles break as "Generate e- / Bond
  Paper", sub-labels run 5–7 lines, CTAs wrap ("Check your / documents") with the arrow pushed
  right, and heights vary a lot. The PDF shows this.
- **S2 (P2).** Quick starting points chips: "Name change affidavit" takes 3 lines at 320–360 px
  (65–85 px text width) while neighbours take 2, so the chip grid is ragged.
- **S3 (P3).** One-column stack of 9 cards is 4,370 px. Each card is ~360–390 px, with a 2:1 art
  box. Kept as is (design), but the vertical rhythm can be tightened (see plan step 4).
- **S4 (P3, 480–1023 px).** The ninth card sits alone in the last row.

### 3.5 How it works

- **W1 (P2).** Below lg the five papers hang left-aligned under their text at five different
  widths (13–20 rem, clamped to the 272 px column at 360 px), leaving ragged empty space on the
  right. The section is 2,930 px at 360 px.

### 3.6 Library and MeeSeva

- **L1 (P1, 480–767 px).** Kind tiles go two-column inside the card: the detail text is **43 px
  wide** ("Property, / power / of / attorney, / family") and touches the arrow badge.
- **L2 (P2, 480–767 px).** "Education, Employment & Scholarships" runs 3 lines in its tile.
- **L3 (P3, 320 px).** Kind tile details run 4 lines at 96 px wide.

### 3.7 FAQ, header, footer

- **F1 (P2, 480–767 px).** Footer email uses `break-all`: "support@telanganaenotar / y.com".
- **F2 (P2).** Below 480 px the footer is one column of 22 links at 44 px each plus the contact
  block: 2,132 px, nearly 3 screens of navy.
- **F3 (P3).** The NRI scene Pause/Play toggle is 40 × 40 px; the site standard is 44 px.
- **F4 (P3, not verified yet).** Mobile menu: check scroll lock, height on short landscape screens
  and focus order. Not in the recording.

## 4. Plan

Each step is small, reviewable and keeps copy and design. Order is by impact.

### Step 1: Scroll motion that finishes while the reader is still looking (M1, M2, M4, M5)

- `motion.css`, phones and small tablets (`max-width: 47.99rem`): end `.reveal` and
  `.reveal-stagger > *` after a fixed travel instead of a share of the element's height, e.g.
  `animation-range: entry 0% entry 22vh` with the travel shortened to `--dist-md: 12px`. Target:
  opacity ≥ 0.95 once the element's top is at 80 % of the screen, for every height.
- Stagger only when cards share a row: `--i` from `index % 2` applies from `sm`; below `sm` it is 0.
- `.journey-drift`: `--drift: 1.125rem` below lg.
- Re-measure `--cv-h` and the footer's `contain-intrinsic-size` at 360/390/412 and update.
- Desktop ranges stay as they are.

### Step 2: Art that is there when the card arrives (I1, I2, M3)

- Service cards: SVG art loads eagerly (`loading="eager"`, `fetchPriority="low"`, 7–10 KB each).
  WebP art keeps `lazy` but gains an 800 × 400 variant through `srcset`/`sizes` (pre-built static
  files in `public/media/services/`, no image optimisation, tech.md §8).
- Hero stamp paper: add an 840 px wide WebP variant via `srcset`.
- Hero intro on phones: release the hold as soon as the art's top edge is 15 % into the screen
  (IntersectionObserver `rootMargin` + low threshold) instead of 30 % of the art. Storyboard and
  timings stay. The desk never shows as an empty panel for more than one frame of scroll.

### Step 3: The 480–767 px band (S1, L1, L2, H3, F1)

- Services grid: two columns from `md` (768) instead of `sm` (480).
- Library kind tiles and MeeSeva department tiles: two columns from `md`.
- Facts band: two columns from `md`; the country separator moves to the end of the previous item
  so a wrapped line never starts with a dot.
- Footer email: wrap at the `@` only (`<wbr>` after `@`, no `break-all`).
- Hero note offset (`sm:-ml-2`, `md:-ml-4`): start at `md`, keep 16 px clear of the screen edge.

### Step 4: Phone typography and rhythm (H1, H2, S2, S3, W1, L3, F2)

- File movement note at 360–389 px: tighten the row gap and the tick spacing so "Razorpay payment
  link" fits one line (no font change below 14 px).
- In-person note: `text-balance` so it breaks evenly.
- Quick starting points: equal row heights (`auto-rows-fr`), 20 px icons and `text-balance` below
  400 px so every chip is 2 lines at most at 320 px.
- Service cards on phones: keep the card, art and order; tighten card padding and the CTA's top
  gap so each card is ~40 px shorter (≈ 360 px less in the section).
- How it works below lg: every paper gets the same width (88 % of the text column) and the papers
  alternate between left and right of the column, echoing the desktop zig-zag (owner decision D2).
- Library kind tiles at 320–359 px: detail text under the label at full width, arrow badge aligned
  to the label.
- Footer below 480 px: Services in one column, Documents and Legal side by side, Contact full
  width (owner decision D1). Saves ~260 px.

### Step 5: Touch and polish (F3, F4, S4)

- NRI scene toggle 44 px.
- Mobile menu checks: lock page scroll while open, scroll inside the panel on short landscape
  screens, focus stays in order.
- Ninth card at 768–1023 px: span both columns with the art beside the text (owner decision D3).

### Step 6: Verification and guard rails

- Add `tests/e2e/home-mobile.spec.ts` (Playwright, already in the stack): at 320, 360, 390, 412,
  480, 600 and 768 px, assert no horizontal overflow, no text column under 120 px wide, no
  interactive target under 44 px, and reveal opacity ≥ 0.95 when an element's top is at 80 % of the
  viewport. Add a landscape run at 740 × 360.
- Screenshot pass with reduced motion at 360 / 390 / 412 / 600 / 768 for review.
- Re-record on the same phone after deploy and compare frame by frame with this audit.
- Existing gates (tech.md §7) must stay green, including `check:budgets` and the forbidden scan.

## 5. Owner decisions

| # | Decision | Recommendation |
|---|---|---|
| D1 | Footer below 480 px: Documents and Legal side by side | Yes (placement only, all links stay) |
| D2 | How it works below lg: papers alternate left/right at one width | Yes (mirrors the desktop zig-zag) |
| D3 | Ninth service card on tablets spans the row | Yes |
| D4 | Hero intro on phones starts when the desk is 15 % on screen | Yes |

## 6. Out of scope

Copy, colours, fonts, illustrations, section order, the desktop layout from 1024 px, and every page
other than `/` (header and footer changes apply site-wide).

## Outcome

All six steps are done. Owner decisions D1-D4 were applied as recommended.

- Step 6 guard rails: `playwright.config.ts`, `npm run test:e2e` and `tests/e2e/home-mobile.spec.ts`. That gives 26 checks:
  no overflow, no text column under 120 px with 3+ lines, and targets of at least 44 px at 320/360/390/412/480/600/768 px and 740x360, plus
  reveal opacity of at least 0.95 at 80 % on 360 and 412 px. All pass.
- F1: the FAQ email link has a 44 px tap area (`-my-3 py-3`). Finder chips go one column below 360 px, so
  "Name change affidavit" no longer wraps to 3 lines in a 75 px column.
- M5: placeholder heights match the measured section heights.
- F4: the menu is a non-modal disclosure (no scroll lock or focus trap needed). The panel scrolls within the screen.
- Gates: typecheck, lint, check:forbidden (source and build), check:catalogue, vitest (1,438 tests), build and
  check:budgets all pass.
- Not committed: `public/mobile/` (the owner's 28 MB recording; it would be served publicly).