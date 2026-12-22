# PAGE_PLAN · 07 Home hero typography (target 9.5 / 10)

Status: **implemented** (commit after `5dd2335`). Owner kept the H1 wording (D1 declined) and delegated D2–D5; all four applied.

Outcome vs. this draft:
- T1: the H1 size is fitted to the unchanged title (`H1_SIZE` in hero.tsx) instead of a shared token. Measured: 31 / 35 / 38.5 px at 320 / 360 / 390, 48 px on tablets, 50 px at 1024, 58 px from 1200. Three lines everywhere, "prepared remotely." never splits (before: 4 lines on phones, 58 → 38 px drop at 1024).
- T3: the lead is 16 px below 480 px (18 px from there), so the H1 stays the LCP element at 320 px.
- T6: fact values use `body-lg` (18 px), not a new 20 px `stat` token: at 20 px "USA · UAE · UK · Canada" wrapped in the two-column band at 1280. No new token.
- Known, out of scope: from 768 px the LCP element is the stamp-paper image, not the H1 (unchanged by this plan).
- 2026-12-22 (docs/11 A9): the client confirmed the H1 "Telangana legal paperwork – at your doorstep.". The highlight "at your doorstep." measures 8.06 em (was 9.09 em for "prepared remotely."), so `H1_SIZE` and `max-w-[9.5em]` stay. The shape is "Telangana legal / paperwork – / at your doorstep." at all 8 test widths, with the phrase held by `whitespace-nowrap` and the dash by U+00A0. The size curve is the same as before. Evidence: `docs/plans/screens/09-hero-h1/`.
- Known, accepted for launch (2026-12-22, docs/11 A9 §5): with the longer A9 lead, the LCP element at 320 px is the lead paragraph (5 lines, ~1.1–1.4 s locally), not the H1; the H1 is still the LCP at 360 px. CLS 0. Follow-up after launch: find why the lead paints later than the H1 (likely when the body font loads) and fix it within the docs/06 §6 preload budget, keeping the approved copy.
Scope: typography, type scale and vertical rhythm of the home hero (§ 00) only: the copy column, the
"File movement" note and the facts band. No change to motion, art geometry, colours or other sections.
Governing documents: docs/02 §2 (type scale), docs/11 (A2–A7), PAGE_PLAN-02-hero.md, PAGE_PLAN-03-hero-stamp-loop.md, docs/05 (notarisation wording).

## 1. Baseline (current build, 1258 px viewport): 6.5 / 10

| Area | Current | Problem |
|---|---|---|
| H1 size | Below lg: `clamp(2.375rem, 1.5rem + 3.4vw, 3.625rem)`. From lg: `clamp(2.375rem, -0.2rem + 3.9vw, 3rem)` | **Size inversion.** At 1023 px the H1 is ~58 px; at 1024 px it drops to ~38 px; at 1258 px it is ~46 px. A desktop hero H1 is smaller than the tablet one |
| H1 shape | 3 lines: "Telangana legal / paperwork, / prepared remotely." | Medium–short–long staircase; "paperwork," sits alone |
| Copy column | `minmax(28rem, 5fr)` ≈ 463 px at 1200 px container | Too narrow for a larger H1: "prepared remotely." would wrap |
| Eyebrow | `text-small` (14 px) sentence case, `mt-6` to H1 | Weak anchor; inconsistent with every other home section, which uses `EYEBROW` (12 px uppercase, tracked). 24 px gap detaches it from the H1 |
| Sub-line | Two 18 px paragraphs (lead + "Enquire online, take our call-back, receive your documents." + notarisation note) | Too much copy; the second sentence repeats the File movement note beside it |
| Assurances | 14 px semibold with 28 px icons | Icon-to-text ratio 2:1 looks heavy; text reads like a footnote |
| File movement note | Noto Serif 15 px heading | Second serif headline next to the H1; they compete |
| Facts band | Values 17 px (`1.0625rem`) | Off-scale size; the ₹ range does not read as a stat |
| Scale | ~9 distinct sizes in the hero (12, 14, 15, 17, 18, 46, plus stage numeral, SVG text) | No clear step system |

## 2. Target type scale for the hero (6 steps, all from tokens)

| Step | Size | Used by |
|---|---|---|
| `xs` | 12 px | Eyebrows, fact labels, ref chip (uppercase, tracked) |
| `small` | 14 px | Notarisation note, note-card steps, fact notes, "Illustration only." |
| `body` | 16 px | CTAs, assurances, note-card heading |
| `body-lg` | 18 px | Lead paragraph |
| `stat` (new, 20 px) | 20 px | Fact values (₹ range, countries) |
| `display` | 48 → 58 px | H1 only |

Decorative SVG text inside the art (sheet titles, clause numerals) and the `§ 01` stage numeral are art, not part of the scale.

## 3. Changes

### T1 · H1 (biggest effect)
- One fluid size across all widths, no lg override. Phones ~38 px, 1024 px ~48 px, 1280 px+ 58 px:
  `--text-display: clamp(2.375rem, 0.5rem + 3.9vw, 3.625rem)` with `--text-display--line-height: 1.04`.
  Tune the phone end in T8 so "prepared remotely." stays on one line at ≥ 375 px.
- Use the token (`text-display`) in `hero.tsx` instead of the two arbitrary clamps. Update docs/02 §2.
- Weight 600 (unchanged), tracking `-0.025em` (from `-0.03em`; slightly looser at the larger size).
- `text-wrap: balance` on the H1, `max-w-[17ch]` so tablets get the same three-line shape as desktop.
- Grid from lg: `minmax(28rem, 6fr) 6fr` (from `5fr 7fr`). The copy column grows to ~556 px at 1280+,
  enough for "prepared remotely." at 58 px (~532 px). The art still bleeds to the viewport edge, so its
  visible width shrinks less than the fraction suggests. Re-check the ≥ 24 px clearance from PAGE_PLAN-03
  at every loop pose.
- Optional copy change for an even line shape (owner decision D1): "Legal paperwork for Telangana, prepared remotely."
  → "Legal paperwork / for Telangana, / prepared remotely." (15 / 14 / 18 characters).

### T2 · Eyebrow
- Use the shared `EYEBROW` class (12 px, semibold, `tracking-widest`, uppercase) in `text-teal-700`
  (5.47:1 on white). Matches sections § 01–§ 08.
- Gap to the H1: `mt-4` (16 px), from `mt-6`.

### T3 · Sub-line and notarisation note
- One lead paragraph: "Stamp paper, affidavits, deeds and MeeSeva paperwork for busy professionals and NRIs who cannot visit an office."
  18 px, `text-text-secondary`, `max-w-[34rem]` (~60 characters per line). Gap from the H1: `mt-6`.
- Drop "Enquire online, take our call-back, receive your documents." The File movement note already shows these steps (owner decision D2).
- Move the notarisation note under the CTAs as a 14 px note with a small info icon, `mt-4`, `text-text-secondary`.
  It stays visible above the fold at 360 × 740, so docs/05 is still met (compliance check D3).
- LCP: with one shorter paragraph, the H1 is the largest text block at 360 px. Confirm in T8.

### T4 · Assurances
- `text-body` (16 px) `font-medium` `text-navy-900`, icons `size-6` (24 px), `gap-3`.
- Keep the vertical list (three items do not fit one row in the copy column).

### T5 · File movement note
- Heading in Noto Sans: `font-sans text-body font-semibold leading-snug`. The H1 becomes the only serif headline in the hero.
- Re-check the note's height and its overlap with the agreement (PAGE_PLAN-03 geometry). Sans at 16 px is close in width to serif at 15 px.

### T6 · Facts band
- New token `--text-stat: 1.25rem` (line-height 1.3). `FACT_VALUE` uses it, with `tabular-nums` on the ₹ range.
- If "USA · UAE · UK · Canada" wraps in the xl two-column layout at 1280 px, fall back to `body-lg` for both values (they keep one scale, per the existing comment).

### T7 · Rhythm (copy column, top to bottom)
Eyebrow → 16 → H1 → 24 → lead → 32 → CTAs → 16 → notarisation note → 28 → rule + assurances. Every gap on the 4 px grid; larger gaps between groups than within them.

### T8 · Verification
- Playwright screenshots of the hero at 320, 360, 390, 768, 1023, 1024, 1280 and 1440 px, before and after.
  At each width: H1 has no single-word line, "prepared remotely." is on one line (≥ 375 px), no horizontal scroll.
- Lighthouse (mobile, 360 px): LCP element is the H1; CLS 0.
- axe: no contrast failures in the hero.
- No new font files; preload budget unchanged (docs/06 §6).
- Gates: `typecheck`, `lint`, `check:forbidden`, `test` (with updated hero unit tests and snapshot), `build`, `check:budgets`, `test:e2e`.

## 4. Files

| File | Change |
|---|---|
| `src/app/(site)/globals.css` | `--text-display` value and line height; add `--text-stat` |
| `src/components/home/hero.tsx` | H1 classes, grid fractions, eyebrow class, single lead paragraph, notarisation note under CTAs, assurance sizes |
| `src/components/home/living-document.tsx` | Note heading to sans 16 px; `FACT_VALUE` to `text-stat` |
| `src/content/en/home.ts` | Shorter `subline` (D2); optional title (D1) |
| `tests/unit/home-hero.test.tsx` + snapshot | Assertions on the eyebrow, H1 tracking, sub-line paragraphs, grid class, `call‑back` in `subline` |
| `docs/02-DESIGN-SYSTEM.md` §2 | New `display` value, `stat` token |
| `docs/plans/PAGE_PLAN-02-hero.md` | Note that this plan supersedes its typography and grid split |

## 5. Scorecard (how 9.5 is judged)

| Criterion | Now | Target | Pass condition |
|---|---|---|---|
| Hierarchy | 6 | 9.5 | H1 : lead ratio ≥ 3.0 on desktop (58 : 18), ≥ 2.0 on phones; H1 grows monotonically with width |
| Scale discipline | 5 | 9.5 | 6 steps (§2), all tokens, no arbitrary text sizes in the hero |
| Restraint | 5 | 9.5 | One serif headline; one lead paragraph; no repeated message between copy and art |
| Rhythm | 7 | 9.5 | Gaps as in T7, on the 4 px grid |
| Line shape | 5 | 9.5 | No single-word or orphan lines at the 8 test widths |
| Readability | 8 | 9.5 | Body 45–75 characters per line; AA contrast everywhere |
| Performance | 9 | 9.5 | H1 remains LCP; CLS 0; no new font bytes |

## 6. Owner decisions

- **D1** Optional H1 rewording for an even three-line shape (T1).
- **D2** Drop the second sub-line sentence (T3).
- **D3** Notarisation note moves under the CTAs as a smaller note (T3). Compliance confirms it remains prominent enough under docs/05.
- **D4** Grid split 5/7 → 6/6 from lg (T1).
- **D5** Eyebrow becomes uppercase tracked (T2). The owner last edited this element (removed the `§ 00` numeral), so confirm.

## 7. Order of work

1. T8 baseline screenshots.
2. T1 (token, H1, grid) and re-check art clearance.
3. T2, T3, T4, T7 in the copy column.
4. T5, T6 in the art and facts band.
5. Tests, docs, T8 after screenshots and gates.

## 8. Site-wide pass (owner request, after `e837b88`)

The hero rules applied to every page. Fonts are unchanged (Noto Serif headings, Noto Sans body; already site-wide).

| Change | Where | Before ? after |
|---|---|---|
| Page title size | `--text-h1` token (all 14 interior H1s) | 28�40 px, lh 1.2 ? 30�48 px, lh 1.1, tracking -0.025em in the token |
| Section heading size | `--text-h2` token | 22�30 px, lh 1.25 ? 24�32 px, lh 1.2, tracking -0.02em in the token (H1 : H2 = 1.5) |
| Per-H1 `tracking-[-0.02em]` | 14 files | Removed; the token carries the tracking |
| Heading ? lead gap | Page headers (`gap-3` ? `gap-4`, legal `gap-2` ? `gap-3`) and the prose sections with an H2 in About, Contact, NRI and legal pages | 12 ? 16 px |
| Small serif headings ? sans | Process step titles (17 px serif 700, off-scale ? 18 px sans 600), library-hub card labels (14/16 px serif ? sans) | One serif headline per block; serif only = 20 px |
| Footer column headings | `footer.tsx` HEADING | 16 px white sans ? `EYEBROW` style in teal-300 (7.97:1 on navy), matching the hero and home section labels |

Not changed: the home section `H2`/`H3` classes (already on the new scale), body and lead sizes (already 16/18 px), buttons, the wordmark, SVG art text.
