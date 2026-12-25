# Home redesign (December 2026): audit, decisions and phase plan

This document holds the full context of the home page redesign so that any new chat session can continue the work. Read it together with `docs/11-UI-MOTION-STANDARD.md`, `docs/06-SEO-AND-PERFORMANCE.md` and `.kiro/steering/{product,tech,structure}.md`.

Status: **Phase 1 (typography system + hero) Tasks 1–7 committed; Task 8 (hero redesign, Option A) implemented but uncommitted, waiting for owner approval.** Result: `docs/plans/PAGE_PLAN-11-type-and-hero.md` and docs/11 Amendment A10. See "Resume here" and the Progress log at the end.

### Resume here (next session)

1. **In progress: Task 8, hero redesign "Option A" (owner asked 2026-12-24 after rating the Phase 1 hero ~7/10). Implemented and verified, NOT committed: waiting for owner approval of the screenshots.** On approval: revise docs/11 A10 items 3–8 (composition, sheet contents, stamp moment, numbers), update `PAGE_PLAN-11-type-and-hero.md`, add a Task 8 row to the Progress log, then commit. If the owner asks for changes, make them first.
   - What changed (uncommitted): `src/components/home/hero.tsx` (H1 full width; under it the copy block `hero-intro`, sticky from lg, beside the `hero-stage` sheet column; no full-height centring), `hero-sheet.tsx` (rewritten: only the face-value box as real text; band, AGREEMENT title, placeholder lines, signature, stamp with `.sheet-stamp-shadow` / `.sheet-impact`, foot row with the Pause/Play control and ref chip; `@container` so the title and box sit side by side only on a wide paper), new `hero-strip.tsx` (assurances, NRI desk, register with ticks), `src/styles/home.css` (paper light, grain mask, lifted corners; `stamp-land` / `stamp-shadow` / `stamp-impact` on the `--sign` timeline, cover 16–34 % signature, 34–50 % stamp, contact at 48 %; `.hero-register` owns `--reg`; airmail and `.hero-first` min-height removed), tests (`tests/unit/home-hero.test.tsx`, `pages-batch2.test.tsx`, snapshot, `tests/e2e/hero.spec.ts`, `hero-motion.spec.ts` incl. stamp-moment and pinned-copy tests).
   - Also uncommitted: the FAQ `<dl>` fix in `src/components/home/home-faq.tsx` and the same fix in `src/views/service-detail.tsx` (icon moved inside each `dt`). Lighthouse accessibility 93 → 100.
   - Verified on a production build: typecheck, lint, unit (hero 70 + pages), all 70 e2e pass, check:budgets OK (home CSS 19.6 KB gzip, route JS +13.2 KB, fonts 94.2 KB), Lighthouse a11y / best practices / SEO 100, LCP = H1 at 360–1440 px and the lead at 320 px (unchanged). Screens: `docs/plans/screens/11-type-and-hero/task8/` (`<width>-1-first`, `-2-stamp-air`, `-3-stamp-landed`, `-4-strip`, gitignored). Self-rating ~8/10; possible next polish: a longer stamp moment, richer placeholder lines.
2. Current state: `HomeHero` (`src/components/home/hero.tsx`) renders the H1, the copy block and `HeroSheet` (`src/components/home/hero-sheet.tsx`, Server Component) inside the `.hero-stage` sheet column, then `HeroStrip`. The only hero client island is `HeroStageControl` (`hero-stage.tsx`), the Pause/Play button at the foot of the sheet; it finds its `.hero-stage` with `closest()` and sets `data-live`, `data-paused`, `data-off`. Motion is CSS in `src/styles/home.css`. Unit tests: `tests/unit/home-hero.test.tsx`; e2e: `tests/e2e/hero.spec.ts`, `hero-motion.spec.ts`.
3. Lighthouse performance could not be measured locally (`NO_NAVSTART` with Chrome 159); run it on the Vercel preview.
4. Local verification: `npm run build`, then `npx next start -p 3100`; e2e with `E2E_BASE_URL=http://localhost:3100` and `PLAYWRIGHT_CHROMIUM_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"` (the bundled Playwright Chromium does not launch on this machine). Screens: `node scripts/home-screens.mjs <step> http://localhost:3100 /`.
5. Known pre-existing unit failures (not from this work, not to fix here): 3 in `tests/unit/components-batch3.test.tsx` (ServiceForm delivery question / BCI gate) and 1 in `tests/unit/emails.test.tsx` ("no delivery status").
6. Open owner questions are listed under "Open owner questions" in §E.
4. Local verification: `npm run build`, then `npx next start -p 3100`; e2e with `E2E_BASE_URL=http://localhost:3100` and `PLAYWRIGHT_CHROMIUM_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"` (the bundled Playwright Chromium does not launch on this machine). Screens: `node scripts/home-screens.mjs <step> http://localhost:3100 /`.
5. Known pre-existing unit failures (not from this work, not to fix here): 3 in `tests/unit/components-batch3.test.tsx` (ServiceForm delivery question / BCI gate) and 1 in `tests/unit/emails.test.tsx` ("no delivery status").
6. Open owner questions are listed under "Open owner questions" in §E.

---

## A. Context

- On a call, the client described the home page as "moderate". His tone suggested he was not satisfied but did not want to say so directly. The developer reviewed the page and agreed.
- Goal: an award-level home page that keeps the same content. **No text content may be removed from the home page.** Layout, typography, art and motion may all change.
- Audit sources:
  - The developer's screen recording `public/video.mp4` (107 s, 1000 × 800 px, a localhost dev window in Firefox). Frames were sampled every 2 s, giving 46 distinct frames.
  - The source code: `src/views/home.tsx`, `src/components/home/*`, `src/content/en/home.ts`, `src/app/(site)/globals.css`, `src/app/fonts.ts`, `src/components/layout/{header,wordmark}.tsx`.
- The recording covers desktop only. A mobile recording exists at `public/mobile/screen.mp4` but was not part of this audit (the developer chose to proceed without extra research input).

## B. Audit findings

### Scores (creative director's judgement, out of 10)

| Dimension | Score | Reason |
|---|---|---|
| Information architecture | 8 | Clear, complete and honest. The strongest part of the page |
| Typography | 5 | Everything is medium-sized. No contrast in scale |
| Visual consistency | 4 | Five different illustration styles on one page |
| Layout originality | 5 | Template rhythm; the same two-card layout twice in a row |
| Hero impact | 5.5 | Busy, many small elements, weak headline |
| Colour | 5.5 | Cold grey-blue sections, and a pink hero that matches nothing else |
| Motion (from frames) | 5–6 | No signature moment. Hard to judge fully at 2 s sampling |
| **Overall** | **~6** | "Moderate" is accurate |

### Core diagnosis

The page follows the "don'ts" of `docs/11` but skipped most of its expressive "dos". `docs/11` sets 9.5/10 targets and specifies a bento services grid, oversized clause numerals, numbered section labels (`01 · Services`), paper grain and a pinned desk scene. The build has a uniform two-column services grid, a short red rule instead of numbered labels, no visible numerals or grain, and a "How it works" section that scrolls past as a zigzag list. What remains is the safe half of the spec, and the safe half looks average.

### Global problems

1. **Flat type scale.** The H1 peaks at 48–58 px, the H2 at 32 px, body at 16 px. Award-level sites pair 80–140 px display type with quiet body text. Here everything sits in the middle, so the page literally looks moderate.
2. **Neutral heading font.** Noto Serif at weight 600 is the plainest serif available. At medium sizes it looks like a word-processor heading.
3. **Five illustration languages, so no brand.**
   - Hero: realistic stamp-paper collage.
   - Some service cards: soft 3D raster renders (envelope, NOTARY sign with bell, briefcase).
   - Other service cards: flat SVG (MeeSeva, PAN).
   - How it works: flat paper props on navy.
   - Audiences: generic flat clip-art desk, and a glowing globe.
4. **Colour without a story.** The hero's pink tint is never reused. The alternate sections are cold slate (`#F8FAFC` against white), so section boundaries are barely visible. Teal CTAs, red rule markers, the crimson logo and navy all compete; no colour owns the brand.
5. **The same promises repeat 4–5 times** (Razorpay link, call-back, Speed Post or courier, soft copy): hero assurances, process steps, process highlights strip, audience bullets, FAQ. The text stays, but each repeat uses the same icon-plus-grey-line treatment, so it reads as filler.
6. **Identical section recipe everywhere:** red rule, serif H2, grey paragraph, cards with a light shadow. No airy sections next to dense ones, no full-bleed moments.

### Section notes

- **Hero (0–3 s).**
  - About 13 elements compete above the fold: eyebrow, H1, subline, two CTAs, notarisation note, three assurances, collage art, the File Movement card, a pause button and two fact panels.
  - The File Movement note covers the stamp paper, which is the best object on the page. The pink guilloche wash lowers contrast. The pause button floats with no anchor.
  - Ragged bottom edge: about 150 px of dead white space under the assurances while the fact strip hangs off the right column.
  - Three CTA labels in one viewport ("Start a request", "Explore services", "Browse documents") with almost equal weight.
  - The thin left hairline (the "pleading margin", SD-1) reads like a rendering bug.
- **Services (8–18 s).** Nine identical cards take about 8 s of scrolling with no change of pace. Pastel, low-contrast, small card art. The icon chip overlapping the image edge adds clutter. The document finder (one of the most useful features) is buried as a sidebar widget. "Compare all 9 services and fees" floats at the bottom of the sticky column, cut off from the cards.
- **How it works (18–25 s).** The best concept on the page (telephone message, fee memo, affidavit, Speed Post props) with weak execution: props about 150 px wide with large gaps, small grey step text, a hairline rail, a small heading, and the intro paragraph tucked in the top right where nobody reads it.
- **Audiences (25–28 s).** The "Who we work with" heading is `sr-only`, so sighted visitors get two cards with no introduction. The white card's art is generic clip-art; the globe card is the nicest visual on the site. The navy process section runs straight into a navy NRI card, which feels heavy.
- **Library + MeeSeva (29–31 s).** The same two-card layout as the section before, which breaks `docs/11` §3 ("no two consecutive sections share a layout"). Small tiles with about five text sizes per card. "MeeSeva Guidance and Support" is Title Case while every other heading is sentence case.
- **FAQ and footer.** The FAQ is a standard template accordion. The footer's giant outlined wordmark is a good idea but almost invisible.
- **Demo hygiene.** The recording is a 1000 px localhost dev window with the Next.js badge, bookmarks bar, a pink find bar and the taskbar visible. At 1000 px the 12-column layouts are cramped. Always demo from a production build, full screen, at 1440 px, plus a real phone.

### Why reference sites look better

References: Stripe, Mercury, Wise, Linear; the [Awwwards law category](https://www.awwwards.com/websites/law/) (for example [Ario Law Firm](https://www.awwwards.com/sites/ario-law-firm)); serif-led product sites on [A1 Gallery](https://www.a1.gallery/websites/serif-software). The difference is rarely more effects. These sites consistently:

1. Put one idea per screen at very large scale. The headline is the hero; supporting facts sit in a quiet band.
2. Use one visual language everywhere.
3. Show the real product. (Our real product is the paper and the request; we currently show abstractions of both.)
4. Pace the page deliberately: dense next to airy, a full-bleed moment every 2–3 sections, no repeated layouts.
5. Have one memorable signature motion moment; everything else stays calm.

Award-winning legal sites earn it through bold editorial type and restraint, not decoration. (Content from these sources was rephrased for compliance with licensing restrictions.)

### Fix list for all phases (no text removed)

1. **One art direction, "ink on paper":** flat paper props in navy, teal and cream, crimson only on seals. The How it works props are the model. Replace the 3D raster card art.
2. **A real type scale:** large, lighter display type; quiet body text.
3. **Hero rebuild** (Phase 1, below).
4. **Services as a bento grid** (DOM order fixed), oversized numerals 01–09, larger titles, folded-corner lift on hover. Pull the finder into its own full-width search band.
5. **How it works as the signature moment:** pinned desk (CSS `position: sticky`), props about twice the size landing one per step, huge step numerals, a rail that fills on scroll (CSS scroll-driven animation with a static fallback). The highlights strip becomes a torn "receipt" at the end of the journey.
6. **Break repeated layouts:** audiences as a full-bleed split on warm paper with the "Who we work with" heading visible; the library as four filing-cabinet folder tabs; MeeSeva as one wide clipboard checklist with departments in a row; fix the heading case.
7. **Warm the palette:** replace cold `#F8FAFC` alternates with a warm paper tone; crimson for seals only; add the allowed 4 % paper grain.
8. **Polish:** legible footer wordmark, remove or strengthen the left hairline, number the sections `01 · Services` and so on.

Not allowed even though award sites use them (banned by `docs/11` D2 or the ₹0 budget, and unsuited to a legal service): full-screen video, 3D or WebGL, scroll-jacking, text scramble effects, custom cursors, preloader screens.

## C. Hero discussion and decisions

### Why drop the split hero

The traditional split hero (text one side, art the other) caps the headline: `H1_SIZE` in `src/components/home/hero.tsx` is fitted to half the container, so the H1 tops out at 58 px before the art even loads. Decision: **drop the split.**

### Concepts considered

| Concept | Idea | Outcome |
|---|---|---|
| A. The page is the document | The whole hero is one sheet of legal paper; every content item is printed on it as title, clauses, margin note, signature blocks, register, denomination box, airmail label | Rated 6.5/10 after the developer pointed out it still felt full of information: it gives all 13 elements a costume instead of reducing them |
| B. Typographic hero | 120–160 px headline with small objects inline between words; facts in a ledger band below | Viable runner-up; less warm and less "legal" |
| C. Desk from above | Centred H1 framed by papers at the edges, which slide away on scroll | Crowds the text; loses the idea on mobile |
| D. The file in motion | A paper travels along a rail of the 4 File Movement stations | Duplicates How it works one scroll later |
| E. Envelope reveal | Scroll opens an envelope and the document slides out | Rejected: gimmicky, and the H1 cannot hide inside the envelope (LCP) |

### Chosen: "one line, one object, one action" (developer answer 1-a)

Ratings: current hero **5.5/10**; target **8–8.5/10** if executed well. 9+ needs the other sections and illustration and motion craft as well.

- **First screen holds only five things:** the eyebrow, the H1 (full width, two lines on desktop), the subline, the primary CTA "Explore services" with "Browse documents" as a quieter text link, and the notarisation note. The top edge of one stamp-paper sheet peeks in from the bottom as a scroll hint.
- **On scroll, the sheet rises and settles.** Everything else is on that one sheet:
  - guilloche band with the `deskStamp` microprint;
  - denomination box: ₹10–₹1,000 face value plus its note;
  - clauses 1–3: the three assurances;
  - airmail label: USA · UAE · UK · Canada plus the NRI services link;
  - register: the File Movement label, caption, 4 steps and the ref chip, with the pause toggle;
  - the ink stamp "DRAFT PREPARED", which is the ambient loop.
- The sheet is a drawn, D8-compliant inline SVG. The owner's photographic stamp-paper sample contains "INDIA" and Devanagari text; it was acceptable small but reads as a real government instrument at hero scale.

### Typography audit

- **The header logo is not the supplied artwork.** `LockupWordmark` in `src/components/layout/wordmark.tsx` retypes "TELANGANA" and "e-NOTARY" as SVG `<text>` in `font-display` and stretches each line with `textLength`/`lengthAdjust="spacing"`. Its comment says Roboto Slab, but `src/app/fonts.ts` loads only Noto Serif, so the logo changed font silently when the heading font changed. In the recording the "TELANGANA" line is about 8 px tall.
- **Four uncoordinated type voices:** the logo (heavy, high-contrast caps serif); the stretched wordmark (Noto Serif 700–800); headings (Noto Serif 600, sentence case); UI (Noto Sans with tracked teal caps for labels).
- **About 9 text styles in the hero.** Target: at most 4 per screen (display, lead, UI label, small-caps label).

### Font decision (developer answers 1-a and 2-a)

- The developer does not want the site tied to the current logo's font. He wants a modern, sharp, non-traditional font for the website and may redraw the logo in it later.
- **Chosen: Fraunces (display: H1–H3 and SVG art text) + Geist (body and UI). Whole site in one step. No italic accent.**
- Rejected: Instrument Serif + Instrument Sans (one weight only, widely used on AI/SaaS sites); paid GT Sectra or PP Editorial New (breaks the ₹0 budget); Playfair Display and DM Serif (dated); Noto Serif Display (still plain); Bricolage Grotesque (too playful for legal).
- Constraints: self-hosted via `next/font` (CSP `font-src 'self'`), OFL licence, variable fonts, 2 preloaded WOFF2 files ≤ 120 KB total (docs/06), the ₹ sign (U+20B9) must render. Telugu (Phase 2) keeps Noto Serif Telugu and Noto Sans Telugu.

### Logo decision (developer answer 3: "you choose")

- First proposal: a plain `<img>` of `public/brand/logo.svg`. **Reversed**, because `docs/06` requires the logo to be inline SVG ≤ 6 KB and allows no images above the fold.
- **Final: inline an SVGO-optimised copy of the supplied `public/brand/logo.svg`** in a `BrandLogo` component. A redrawn logo later is a one-component swap. If it cannot get under 6 KB, stop and ask before amending docs/06.

### Research input

The developer chose to proceed without reference sites from the client or a phone recording (answer 3-c).

## D. Phase roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Fonts, type scale, header logo, hero (Tasks 1–7 below) | In progress |
| 2 | Services bento grid + full-width finder band | Not started |
| 3 | How it works as the signature pinned moment | Not started |
| 4 | Audiences | Not started |
| 5 | Library + MeeSeva | Not started |
| 6 | FAQ | Not started |
| 7 | Footer polish | Not started |
| 8 | Palette warm-up and art-direction unification | Not started |

Each later phase runs in its own session, one step at a time, after the developer reviews the previous one.

## E. Phase 1 task list

### Hard requirements

1. **No visible text removed.** Every visible string in `home.hero` still renders on the home page: eyebrow, title, subline, notarisationNote, primaryCta, secondaryCta, the 3 assurances, lifecycle.label, lifecycle.caption, the 4 steps, art.refChip, facts.stampPaper (label, unit, note and the denomination range), facts.nriDesk (label, countries, link). Copy in `src/content/en/home.ts` does not change. Decorative `art` keys (`sheetTitle`, `affidavitTitle`, `stampText`, `stampPaper`, `deskStamp`) stay in use on the sheet art.
2. The H1 text is the LCP element (360 px and up) and never animates. The notarisation note stays above the fold on a 360 × 740 phone. Keep `id="home-hero"` and every other section id tested in `tests/unit/pages-batch2.test.tsx`.
3. D7 ambient loop: visible pause/play toggle with `aria-pressed`; off under `prefers-reduced-motion`; paused off screen and when the tab is hidden; ≥ 5 s stillness; no hard reset; compositor-only properties.
4. CSS-first motion, no new JS libraries, the hero island's client JS must not grow. CSS ≤ 25 KB gzip. Fonts: 2 preloaded variable WOFF2 files ≤ 120 KB total. No `next/image`. Crimson only on sealed artefacts (D6). D8 rules on the sheet: no emblem, no "INDIA", "BHARAT", "Government", "Revenue", no Hindi or Telugu script, no serials, barcodes, QR codes or holograms; sheet SVG ≤ 10 KB.
5. Run the relevant gates after each task, and the full gates (tech.md §7) at the end.
6. Commit after each task once its tests pass. Update the Progress log below.
7. Report unrelated gate failures instead of fixing them. Stop and ask at every "stop and ask" point and for any owner decision.

### Task 1: Swap the site fonts to Fraunces + Geist and verify

- `src/app/fonts.ts`: Fraunces (`subsets: ["latin"]`, `axes: ["opsz"]`, swap, preload) and Geist (latin, preload). Keep the CSS variables wired to `@theme inline` in `globals.css`. `src/app/global-not-found.tsx` must keep working.
- Gates: preloaded `.woff2` total ≤ 120 KB after `npm run build` (if over, drop `opsz`; if still over, stop and ask). ₹ renders in both fonts (if Geist lacks it, switch the UI font to Inter and record it). No "wonky" alternates in Fraunces.
- Tests: a `check:budgets` assertion for the preloaded font count (2) and total size.

### Task 2: New type scale and heading tokens

- `globals.css`: re-derive `--text-display` (about `clamp(2.75rem, 1rem + 6vw, 6.5rem)`), `--text-h1`, `--text-h2`, `--text-h3`, heading weight and tracking for Fraunces (lighter at larger sizes). Body ≥ 16 px.
- `FooterWordmark`: font sizes so the natural width is within ±3 % of its box (no visible `textLength` stretch).
- Check SVG art text that uses `font-display` for overflow. Update `docs/02` A2 and `docs/11` §2.3.
- Tests: typecheck, lint, unit; e2e no horizontal overflow on `/`, `/services`, one service page, `/documents`, `/nri-services` at 320/768/1440.

### Task 3: Header shows the real supplied logo

- SVGO-optimise `public/brand/logo.svg` into `src/components/layout/brand-logo.tsx` (≤ 6 KB, else stop and ask). Replace `Seal` + `LockupWordmark`/`ShortWordmark` in `header.tsx`. Below 360 px: the full lockup at ≥ 140 px wide if it fits beside the menu button, otherwise the seal only (record the decision). The link keeps its `aria-label`; the SVG is `aria-hidden`. Remove `LockupWordmark`/`ShortWordmark` once unreferenced; keep `FooterWordmark`; fix the stale Roboto Slab comment. Amend `docs/11` D3.
- Tests: unit header renders `BrandLogo` with one accessible name; update `tests/unit/chrome-motion.test.tsx`; e2e header at 320/360/1440 without overflow.

### Task 4: First screen of the new hero

- `HomeHero`: one full-width column: eyebrow → H1 with teal "at your doorstep." and a static `aria-hidden` signature-stroke underline (replaces the marker band) → subline → primary CTA button + "Browse documents" as a text link → notarisation note. Replace `H1_SIZE` with a measured clamp: 2 lines from 1024 px, ≤ 4 lines at 320 px. Keep `splitTitle`. Temporarily render the existing stage, facts and assurances as a stacked band underneath. Max 4 text styles on the first screen.
- Tests: a unit "content guard" for every string in Hard requirement 1; update `tests/unit/home-hero.test.tsx`; e2e one H1, notarisation note in the viewport at 360 × 740, H1 on 2 lines at 1440, LCP = H1 at ≥ 360 px, axe.

### Task 5: The stamp-paper sheet (static)

- New Server Component `src/components/home/hero-sheet.tsx` (`HeroSheet`): inline SVG paper ≤ 10 KB, D8-compliant (guilloche band with `deskStamp` microprint, `stampPaper` band and words, `sheetTitle`, an `affidavitTitle` back-sheet edge, margin rules, the ink stamp with `stampText`). HTML overlay in DOM order: denomination box, clauses 1–3, airmail label, register. Desktop: centred, max width about 960 px, top edge peeking into the first screen. Phones: stacked, no overlap.
- Owner input: the photographic `public/stamp-paper-sample*.webp` leaves the hero; the files stay in `public/` until the owner confirms deletion.
- Tests: content guard; sheet SVG ≤ 10 KB and free of INDIA, BHARAT, Government, Revenue, Devanagari (U+0900–U+097F) and Telugu (U+0C00–U+0C7F); a `HeroSheet` snapshot replaces the living-document snapshot; e2e no overlap/overflow at 320/360/768/1024/1440; axe.

### Task 6: Scroll motion and the ambient loop

- `src/styles/home.css`, inside `@supports (animation-timeline: view())`: the sheet rises and settles; register steps tick across the scroll range; the signature stroke under "at your doorstep." draws once on load. Compositor-only. Ambient loop: the stamp re-press with ≥ 5 s stillness and no hard reset.
- `HeroStage` rewired around `HeroSheet`: keep the pause toggle, off-screen and hidden-tab pausing, the reduced-motion switch; remove the below-lg `data-hold` logic and anything unused. Static final state without support or under reduced motion. The sheet must never trap scrolling or cover the CTAs (check 360 × 640).
- Tests: e2e reduced motion (all content visible, no animation); pause toggle stops the loop; CLS = 0; island JS ≤ current size; CSS ≤ 25 KB gzip.

### Task 7: Remove dead code, docs, final verification

- Remove `LivingDocument`, `DocumentFacts`, `desk-backdrop.tsx`, and `hero-stamp.tsx` if unused, plus their CSS; grep first and keep anything other sections import.
- Write `docs/plans/PAGE_PLAN-11-type-and-hero.md` in the docs/11 §13 template. Add Amendment A10 to `docs/11` (hero composition, D3 logo change, font change); update `docs/06` if font numbers changed.
- Full gates; screenshot set at 320/360/768/1024/1440; demo from a production build.

### Open owner questions

- Delete `public/stamp-paper-sample*.webp` once the drawn sheet replaces it?
- ~~Any font fallback from Task 1~~ Resolved: none needed (Geist has ₹; `opsz` kept within budget).
- ~~Logo below 360 px~~ Resolved: the full lockup fits at 320 px; the logo is 5.3 KB, so docs/06 is unchanged.
- What to do with screen recordings in `public/`: `public/video.mp4` (untracked) and `public/mobile/screen.mp4` + `public/mobile/full-page.pdf` (tracked, 28 MB + 1.5 MB). Anything in `public/` ships to production.
- Sign-off on docs/11 A10 (layout, fonts, motion and the 8 s loop).
- Fix the home FAQ `<dl>` markup (Lighthouse accessibility 93 → target ≥ 95) as a small follow-up?

---

## Progress log

| Date | Step | What changed | Gates | Notes / open questions |
|---|---|---|---|---|
| 2026-12-24 | Step 0 | Committed the pending form, content, docs and test changes (`a79b516`) | `typecheck` passed | `public/video.mp4` left untracked. `public/mobile/screen.mp4` and `full-page.pdf` are already tracked and ship from `public/` |
| 2026-12-24 | Step 1 | Added this document | — | — |
| 2026-12-24 | Task 1 | `fonts.ts`: Fraunces (opsz + wght) and Geist replace Noto Serif and Noto Sans; `--font-display`/`--font-sans` point at `--font-fraunces`/`--font-geist`. `check-budgets.mjs` now asserts ≤ 2 preloaded fonts and ≤ 120 KB per page. New dev tool `scripts/home-screens.mjs` | typecheck, lint pass; check:budgets OK (preloaded fonts 94.2 KB: Fraunces latin 65.6 + Geist latin 28.6; home CSS 21.0 KB gzip, route JS +13.5 KB). Unit: 1514 pass, **4 fail that predate this work** (3 in `components-batch3` ServiceForm delivery/BCI gate, 1 in `emails` "no delivery status"); confirmed failing on `a79b516` without the font change | ₹ (U+20B9) is in both fonts' latin-ext file, loaded on demand like before. No WONK axis in the served files, so no wonky alternates. Screens: `docs/plans/screens/11-type-and-hero/task1/` |
| 2026-12-24 | Task 2 | New scale in `globals.css`: `display` 44 → ~96 px (1.0 lh, −0.035em), `h1` 32 → 60 px, `h2` 28 → 44 px, `h3` 22 px; H1/H2 weight 500, H3 600, `font-optical-sizing: auto`. Home `H2` class now uses the shared `text-h2` token; `SectionHeading size="panel"` keeps the old 24 → 32 px. `FooterWordmark` font sizes fitted to Fraunces (natural widths 992/992/999 of 1000 units, stacked viewBox 1000 × 302). docs/02 §2 and docs/11 §2.3 updated. New e2e `tests/e2e/type-scale.spec.ts` | typecheck, lint pass. e2e `type-scale` (15) + `home-mobile` (26) all pass on a production build. Unit: same 4 pre-existing failures only | The `sr-only` "Who we work with" H2 is excluded from the overflow check (1 px box by design). Screens: `…/task2/` |
| 2026-12-24 | Task 3 | New `BrandLogo` (`src/components/layout/brand-logo.tsx`): the owner's seal-only mark (same drawing as `<Seal>`) + the wordmark and teal-bar outlines from `public/brand/logo.svg` (a VTracer trace of logo.png), SVGO precision 1, viewBox `4 4 630 192`. Header shows it at 44 px tall (144 px wide) at every width; `LockupWordmark`/`ShortWordmark` removed. docs/11 D3 amended | typecheck, lint, check:forbidden pass. Unit: new logo tests pass (no `<text>`, 6 KB cap); same 4 pre-existing failures. e2e `header-logo` 320/360/1440 pass | **Logo: 5.3 KB in the page HTML** (≤ 6 KB, no docs/06 change). Full lockup fits beside the Menu button at 320 px, so no seal-only fallback was needed. The trace is from a raster, so a redraw (for example in Fraunces) remains a future option. Screens incl. 3× header crops: `…/task3/` |
| 2026-12-24 | Task 4 | `HomeHero` rewritten as one full-width column: eyebrow, H1 (Fraunces 500, −0.02em, fitted: `(100vw − 2rem)/8` below lg, `(min(100vw,1200px) − 3rem)/11` from lg, max 104 px), static signature-stroke SVG under "at your doorstep.", lead (16 px below 480, 18 px above), "Explore services" button + "Browse documents" underlined text link, notarisation note. From lg the lead sits on the left half and the actions + note from column 8. The old assurances, stage and facts sit below as a temporary band. Unit hero tests rewritten; new content guard (27 checks) for every visible `home.hero` string; new e2e `tests/e2e/hero.spec.ts` | typecheck, lint pass. Unit: hero 69/69; same 4 pre-existing failures elsewhere. e2e hero 8/9: note above the fold at 360 × 740, H1 ≤ 4 lines at 320/360/768 and exactly 2 at 1024/1440, axe clean, LCP = H1 at 360. **Interim failure: LCP at 1440** is the old desk-stamp's circular SVG text in the temporary band (153k px² vs the H1's 143k px²); Task 5 removes it | Tracking −0.035em made the display letters touch, so −0.02em. Screens: `…/task4/` |
| 2026-12-24 | Task 5 | New Server Component `HeroSheet` (`src/components/home/hero-sheet.tsx`) replaces the temporary band: one drawn stamp-paper sheet with the guilloche band + service microprint, NON-JUDICIAL band and face-value words, AGREEMENT title, the affidavit edge behind, margin rules, ribbon, signature and crimson ink stamp (all aria-hidden), and in DOM order the denomination box, clauses 1–3, the airmail label (NRI desk) and the register (lifecycle, 4 ticked steps, ref chip, control slot). From lg (≥ 40 rem tall) the first screen fills the window less a 6 rem peek. Static CSS in `home.css`. The photographic stamp paper is no longer used (files kept) | typecheck, lint, check:forbidden pass. Unit: home-hero 74 + pages-batch2 86 pass; same 4 pre-existing failures. e2e: **all 53 pass** plus 5 new sheet-overlap checks (320–1440); LCP = H1 at 360 and 1440; axe clean after darkening two decorative labels. check:budgets OK (home CSS 21.7 KB, route JS +13.0 KB) | Owner: delete `public/stamp-paper-sample*.webp`? The old `LivingDocument`/`DocumentFacts`/desk-backdrop code and CSS are now unused; removed in Task 7. Screens: `…/task5/hero-*-section.png` |
| 2026-12-24 | Task 6 | `HeroStage` replaced by `HeroStageControl`, a single Pause/Play island in the sheet's register that wires its closest `.hero-stage` (the sheet track): `data-live` without reduced motion, `data-paused` from the toggle, `data-off` off screen or in a hidden tab. Removed the `data-hold`, restart and tap-to-replay logic and the old shuffle loop CSS and keyframes. New CSS: the H1 signature stroke draws once on load (900 ms, 350 ms delay); with `animation-timeline: view()` the sheet rises 40 px and turns 1.2° into place by 60 vh of entry, the affidavit fans out, the signature is written (cover 10–30 %), the stamp lands (30–40 %) and the 4 ticks draw in turn (cover 15–46 % of the register). Loop: `sheet-repress` (lift 1.05, land 0.96, no fade) and a ripple, 8 s period, 7.5 s stillness between presses, first press 4 s after start; paused state holds only the loop layers. `.sheet-paper` is now `overflow-clip` so its view timelines track the page. The register header wraps below 15 rem so the caption is never squeezed by the toggle (480 px). New e2e `tests/e2e/hero-motion.spec.ts` | typecheck, lint, check:forbidden pass. Unit: home-hero 78 pass; same 4 pre-existing failures. e2e: all 67 home/hero specs pass (reduced motion static and complete at 360/1440, H1 never animates, rise and ticks follow scroll, toggle pauses and resumes, off screen and hidden tab pause, sheet clear of the note at 360 × 640 over 5 scroll positions, CLS 0 at 360 and 1440). check:budgets OK: home CSS 21.6 KB gzip (was 21.7), route JS +13.2 KB (Task 5 without the island: +13.0; Task 1 with the old island: +13.5) | Browsers without `animation-timeline` support show the static finished sheet with the loop. Screens incl. motion frames: `…/task6/motion-*.png` |
| 2026-12-24 | Task 7 | Removed `living-document.tsx` (`LivingDocument`, `DocumentFacts`) and `desk-backdrop.tsx`, and every `home.css` rule and keyframe only they used (living-document intro and print rules, desk backdrop, shuffle-loop leftovers, scroll exit, `hero-bleed`, `hero-copy`, `blueprint-grid`, `guilloche-field`, `stage-numeral`, `btn-draw`, `trust-item`, `ledger-rule`, `seal-pop`); `.doc-band` kept for the sheet. A script confirmed every remaining `home.css` class is rendered and every keyframe is used. Old unit tests removed; the checks that still apply (microprint words, one static filter, unique ids, no sample image) moved onto the sheet; obsolete snapshot pruned. Stale comments fixed in `types.ts` and `hero-stamp.tsx`. Wrote `PAGE_PLAN-11-type-and-hero.md` and docs/11 Amendment A10; docs/06 already matched (2 fonts, ≤ 120 KB) | typecheck, lint, check:forbidden (source and build), check:catalogue pass; check:public-content skipped by the script (no Sanity project ID). Unit 1,540 pass; same 4 pre-existing failures. e2e: all 67 pass on a production build. check:budgets OK: **home CSS 19.3 KB gzip** (21.6 before), route JS +13.2 KB, fonts 94.2 KB. LCP = H1 at 360–1440, lead at 320 (0.45–0.68 s). Lighthouse (local): a11y 93, best practices 100, SEO 100; performance not measured (`NO_NAVSTART`) | a11y 93 comes from the home FAQ `<dl>` (`div > div` around `dt`/`dd`), outside this phase: reported, not fixed. Screens `…/task7/` match Task 6 byte for byte |
