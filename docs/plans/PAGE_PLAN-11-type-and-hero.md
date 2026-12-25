# PAGE_PLAN · 11 Type system and home hero, "one line, one object, one action"

Status: implemented 2026-12-24 (Tasks 1–7 of `docs/plans/HOME-REDESIGN-2026-12.md`), owner sign-off
pending. Rules: docs/11 Amendment A10. The audit, the hero concepts that were considered and the
per-task log are in the redesign document; this plan records the result in the docs/11 §13 template.
Copy is unchanged: every visible `home.hero` string still renders on `/` (unit content guard).

## Goal and sections (with § numbers)

- Goal: lift the hero from 5.5/10 (audit) to 8–8.5/10 with the same content. One headline, one
  object, one action; a type system with real contrast between display and text.
- § 00 **First screen**: eyebrow, H1 with the teal phrase "at your doorstep." and a signature-stroke
  underline, lead, "Explore services" button with "Browse documents" as a text link, the in-person
  notarisation note (docs/05).
- § 00 **The sheet**: one drawn stamp-paper sheet under the first screen carrying every other hero
  fact: denomination box, clauses 1–3 (assurances), airmail label (NRI desk), register (request
  lifecycle, 4 steps, reference chip, Pause/Play).
- Site-wide: Fraunces + Geist, the new scale (`display`, `h1`–`h3`), the supplied logo in the header,
  the refitted footer wordmark.

## Layout per breakpoint (320 / 768 / 1280)

| Width | First screen | Sheet |
|---|---|---|
| 320 | One column. H1 36 px on 3 lines; lead 16 px; button and text link stacked; note above the fold at 360 × 740 | Stacked blocks in DOM order, no overlap; the reference chip drops under the register steps; the register header wraps below 15 rem so the caption is never squeezed by the toggle |
| 768 | One column. H1 72 px (cap) on 3 lines; button and link side by side from 480 px | Stacked, register steps 2 × 2 |
| 1280 | H1 on exactly 2 lines (104 px max); lead on the left half, actions and note from column 8. On windows ≥ 40 rem tall the first screen fills the window less the header and a 6 rem peek of the sheet | Centred, max 60 rem: clauses (7 cols) beside the denomination box (4 cols), signature and stamp beside the airmail label, register steps in 4 columns |

## Signature devices used (SD-x) and where

- SD-1 margin rules on the sheet (from `sm`). SD-3 guilloche band with service microprint (generic
  pattern). SD-4 ink stamp in crimson (D6, hero only). SD-5 signature stroke under the H1 phrase and
  the signature on the sheet. SD-8 register ruled off with a double rule; clause numerals 1–3.
- D6 crimson only on the sheet's artwork: tint, band, ribbon, stamp. Never on text.
- D8 stamp paper: no emblem, state words, Hindi or Telugu script, serials, barcodes, QR codes or
  holograms; SVG art ≤ 10 KB (unit test).

## Motion per section (primitive, range, distance, reduced-motion state)

| Element | Primitive | Range / timing | Distance | Reduced motion, print, no support |
|---|---|---|---|---|
| H1 text | none (LCP) | — | — | static |
| Signature stroke under the H1 phrase | `ink-in` (stroke-dashoffset), document timeline, once | 900 ms, 350 ms delay | — | drawn |
| Sheet | `sheet-rise`, `--sheet` view timeline | `entry 0%` → `entry 60vh`, ease-out | 40 px up, 1.2° → 0, scale 0.97 → 1 | at rest |
| Affidavit behind | `back-fan`, `--sheet` | same | 14 px, 0° → −1.6° | at rest |
| Sheet signature | `ink-in`, `--sign` view timeline | cover 10–30 % | — | drawn |
| Stamp landing | `stamp-land`, `--sign` | cover 30–40 % | scale 1.5 → 0.96 → 1 | pressed |
| Register ticks | `ink-in`, `--reg` view timeline | cover 15 % + 7 %·i → 25 % + 7 %·i | — | ticked |
| Stamp re-press loop (D7) | `sheet-repress` + `sheet-ripple`, 8 s, infinite, only with `data-live` | press at 80–86 %; 7.5 s stillness | scale 1.05 / 0.96, ±0.8° | off, toggle hidden |

Only transform (translate / rotate / scale), opacity and stroke-dashoffset animate (unit test). The
sheet only moves into place from below and nothing pins. The loop pauses with the toggle, off
screen and in hidden tabs; pausing holds only the loop layers.

## Components and files to create or change

- Created: `src/components/home/hero-sheet.tsx` (`HeroSheet`), `src/components/layout/brand-logo.tsx`
  (`BrandLogo`), `tests/e2e/{type-scale,header-logo,hero,hero-motion}.spec.ts`,
  `scripts/home-screens.mjs` (dev tool).
- Changed: `src/app/fonts.ts`, `src/app/(site)/globals.css` (scale), `src/components/home/hero.tsx`
  (first screen), `src/components/home/hero-stage.tsx` (now `HeroStageControl`),
  `src/components/home/hero-stamp.tsx` (comment), `src/components/layout/header.tsx`, the footer
  wordmark, `src/styles/home.css`, `scripts/check-budgets.mjs` (font assertion),
  `tests/unit/home-hero.test.tsx`, docs/02 §2, docs/11 §1 D3, §2.3 and A10.
- Removed (Task 7): `src/components/home/living-document.tsx` (`LivingDocument`, `DocumentFacts`),
  `src/components/home/desk-backdrop.tsx`, `LockupWordmark` / `ShortWordmark`, and every rule and
  keyframe in `home.css` only they used (living-document intro, desk backdrop, shuffle loop, scroll
  exit, `hero-bleed`, `hero-copy`, `blueprint-grid`, `guilloche-field`, `stage-numeral`, `btn-draw`,
  `trust-item`, `ledger-rule`, `seal-pop`). `.doc-band` stays (the sheet's guilloche band).

## JS islands touched (size estimate vs §8 cap)

- `HeroStageControl`: Pause/Play only (live flag, `aria-pressed` toggle, IntersectionObserver and
  `visibilitychange` pause). Source 3.3 KB, down from 5.8 KB; it shares one 1.1 KB gzip chunk with
  `SceneLoop`. Home route JS +13.2 KB gzip (Task 1 with the old island: +13.5 KB). No new libraries.

## Content sources (module/Sanity field) and Needs owner input

- All copy from `src/content/en/home.ts` (`home.hero`, unchanged); denominations from
  `src/data/stamp/denominations.ts`. No Sanity fields.
- Needs owner input:
  1. Delete `public/stamp-paper-sample.webp` and `-840.webp` now that the drawn sheet replaces them?
  2. Remove the screen recordings from `public/` (`public/mobile/screen.mp4` 28 MB and
     `public/mobile/full-page.pdf` 1.5 MB are tracked and ship to production; `public/video.mp4` is
     untracked)?
  3. Sign-off on A10 (layout, fonts, motion, loop timing) and on the traced logo, which may be
     redrawn later.

## Risks (budget, compliance, accessibility)

- Budget: home CSS 19.3 KB gzip (cap 25 KB, stop line 22 KB); fonts 94.2 KB in 2 files (cap
  120 KB); route JS within +15 KB. All in `check:budgets`.
- Compliance: the sheet is a stylised illustration, not a replica (D8 unit test); the in-person
  notarisation note stays on the first screen; no counts, ratings or superlatives.
- Accessibility: the loop has a visible toggle (WCAG 2.2.2) and is off under reduced motion; every
  art word is `aria-hidden`; the register list is labelled by its caption; axe clean.
- Browser support: scroll motion needs `animation-timeline` (Chromium-based browsers today); other
  browsers show the finished sheet and still run the loop.
- Known gap (A9 §5, narrowed): at 320 px the lead paragraph, not the H1, is the LCP element
  (0.45–0.68 s locally).

## Verification steps and expected scorecard

Run on a production build (`npm run build`, `npx next start -p 3100`, Chrome via
`PLAYWRIGHT_CHROMIUM_PATH`), 2026-12-24:

| Gate | Result |
|---|---|
| typecheck, lint, check:forbidden (source and build), check:catalogue | pass |
| check:public-content | skipped by the script: no Sanity project ID yet (T4.14) |
| Unit (vitest) | 1,540 pass; 4 failures that predate this work (3 in `components-batch3` ServiceForm delivery question and BCI gate, 1 in `emails` "no delivery status") |
| e2e (Playwright, all specs) | 67 pass (`hero`, `hero-motion`, `home-mobile`, `header-logo`, `type-scale`) |
| check:budgets | OK |
| Lighthouse 13.8 (mobile preset, local) | accessibility 93, best practices 100, SEO 100. Performance not measured: the trace fails with `NO_NAVSTART` on this machine's Chrome 159 (twice, both headless modes) |
| Accessibility 93: cause | outside this plan's scope: the home FAQ's opening-hours / email `<dl>` wraps each `dt`/`dd` pair in `div > div` (`src/components/home/home-faq.tsx`, PAGE_PLAN-09), which fails `definition-list` and `dlitem`. Reported, not fixed here. axe on the hero section is clean |
| LCP element | H1 at 360–1440 px; lead at 320 px |
| CLS | 0 at 360 and 1440 px through load, hydration and scroll |
| Reduced motion | no animation in the hero, every stroke drawn, toggle hidden |

Scorecard (self-assessment, owner review pending): creativity 8, motion 8, smoothness 9 (compositor
properties only, no layout shift), design 8.5, mobile 8.5 (no overflow 320–1440, targets ≥ 44 px,
the sheet restacks for touch). Hard gates: Lighthouse accessibility is below the ≥ 95 target until
the FAQ list above is fixed, and Lighthouse performance still needs a run on a machine where the
trace works (or on the Vercel preview). Screens: `docs/plans/screens/11-type-and-hero/task1` … `task7`
(gitignored); the Task 7 first-screen captures are byte-identical to Task 6, so the CSS removal
changed nothing visible.
