# 09 · UI, Motion and Creative Standard (v1)

> **Business positioning amendment (2026-12-19, owner-confirmed).** Telangana e-Notary is a **remote-assisted legal documentation and service-support platform** for working professionals across Telangana (Hyderabad and every district) and NRIs abroad. Flow: online enquiry → instant admin email + business WhatsApp alert → phone call-back in India, WhatsApp call or message for NRIs (requirements, documents, transparent price) → documents shared securely with the team and payment through a **secure Razorpay Payment Link** sent to the registered email and mobile → end-to-end handling by the team and legal professionals → **soft copy** (email/WhatsApp) and/or **hard copy by India Speed Post or courier** (delivery charges extra). Notarisation stays in person before a Notary (Notaries Act, 1952); no online notarisation, no e-stamp downloads, no government affiliation. Brand spelling is **`Telangana e-Notary`** (wordmark `TELANGANA e-NOTARY`); domain and code identifiers are unchanged. The legal name appears only on `/legal/*`, and the street address only on `/contact` and `/legal/*` (never on the home page, header or footer). "Facts you can check" lives on `/about`; the full disclaimer lives on `/legal/disclaimer`.

> **Amendment A11 (2026-12-24, revised 2026-12-25): "The Illuminated Pavilion", deep navy glass hero and dark glass header, matched to the Concept 3 reference. Status: implemented on `feat/living-document-hero`, owner sign-off pending.** Reference: `docs/plans/hero-preference.png` ("Concept 3: The Deep Navy & Crimson Cinematic Stage / Illuminated Pavilion"). Withdraws Amendment A10 for the home hero (its "text-only first screen", "no crimson in the hero", "no load motion" and "no printed stamp paper" rules, the drawn `HeroSheet`, the quiet `HeroStrip` and the scroll-linked sheet motion) and the A2 §2 / A4 §2 limits on crimson in the hero. Also supersedes, for the hero only, A3 §2 (glass cards, glow and 3D tilt are now allowed there) and A10 §7 (island). Evidence: `docs/plans/screens/12-glass-pavilion-hero/` (gitignored). The rest of the page body stays crisp `#FFFFFF` / `#F8FAFC`; A9's H1 and lead, D6–D8 for drawn art, and the in-person notarisation note are unchanged. Every hero string is rendered verbatim from `src/content/en/home.ts`.
>
> 1. **Header (every page).** Sticky dark navy glass (`bg-navy-950/88`, `backdrop-blur-md`, `border-white/10`), 64 px, 72 px from `lg`, `data-surface="dark"`. Same `BrandLogo` geometry, seal and teal bar; only the wordmark letters turn white (`tone="dark"`). Nav links `font-medium` `text-navy-100` (the reference sets them in a regular weight), hover `bg-white/10`, focus `teal-300`; "Start a request" teal-700 with a `teal-300/30` hairline and a soft teal glow from `lg`. Below `lg` a 44 × 44 px icon Menu button opens a near-opaque navy drawer with 48 px rows. There is still no top non-affiliation strip on any page (product guardrail 1); the footer keeps the full disclaimer.
> 2. **Hero surface.** Full-bleed deep navy: `navy-950` across the copy side (0–45 %) rising to `#0D2338` behind the stage; a Brand Crimson flood from the bottom-right corner (`rgb(185 28 28 / 0.5)` plus a 0.2 pool at 82 % 78 %); a cooler navy-teal rim glow (`rgb(13 148 136 / 0.13)`) behind the tray's upper left; a 1 px architectural grid (`rgb(255 255 255 / 0.04)`, 56 px) masked towards the edges and strongest behind the stage; faint concentric rings and a soft disc behind the tray (inline SVG); and a crimson light pool under the tray that lights its lower rim at every width. It ends on a `white/10` hairline above the white page and slides up under the sticky header (−64 / −72 px, padded back). Gradients and inline SVG only: no image file, no LCP candidate.
> 3. **Colour discipline and tokens.** The hero uses only Brand Crimson, deep navy (`#0A1C2E` / `#0F2942`), Brand Teal and white. `#F87171` (coral) and the `--color-seal-light` token are removed. `--color-seal: #B91C1C` (the logo red) paints the eyebrow pill (`bg-seal/70`, `border-seal`), the calligraphic underline stroke, the silk bookmark ribbon (shaded with black and white alpha only), the big stamp, the ripple, and every crimson glow. New `--color-seal-bright: #DC2626` is the same hue with no pink tint, used only for the italic H1 phrase "at your doorstep.": **3.57:1 on navy-950 `#0A1C2E`**, which passes WCAG AA for large text (≥ 3:1). The H1 is always at least 34 px, so it is always large text, and the copy side of the hero is kept on navy-950 so the phrase never sits on a lighter navy (on navy-900 it would be 3.07:1). Never body text, never on white, never on a control. Glass rims and highlights are white alpha only (`rgb(255 255 255 / 0.16–0.45)`); no grey or off-brand hues.
> 4. **Left column.** Crimson glass eyebrow pill (`rounded-lg`, `px-4 py-1.5`, 11 px semibold, `tracking-[0.12em]` from 400 px, uppercase, white text, a small four-point star) reading ACROSS TELANGANA & FOR NRIS WORLDWIDE. The H1 in Fraunces 500 (`leading-[1.06]`, `-0.025em`, 3 lines, static: no entrance motion, it is the LCP element) with "at your doorstep." in `seal-bright` italic. **Underline fix:** the brushstroke SVG (`#B91C1C`, `pathLength` 1) is the first child of the inline `<em>` at its static position, `mt-[1.12em]`, `h-[0.2em]`: it runs 1.12–1.32 em below the last line's top, clear of the Fraunces descenders, and the H1 reserves `pb-[0.32em]` (box ends at 1.38 em), so the stroke always ends inside the H1's own box and the lead starts 20 px further down. Measured gap from the stroke to the lead: 22–24 px at 360–1440 px; an E2E test holds it at ≥ 16 px at 360, 390, 768, 1024, 1280 and 1440 px. Then the lead (unchanged), the actions (48 px, `rounded-xl`): teal-700 "Explore Services →" with a `0 0 28px rgb(13 148 136 / 0.45)` glow, and a frosted "Browse 650+ Documents" (`bg-white/[0.06]`, `border-white/25`, `backdrop-blur-md`); the in-person note with an info icon; and a single horizontal glass assurance dock (`rounded-xl`, `bg-white/[0.05]`, `border-white/15`, `backdrop-blur-md`, `divide-white/12` from `sm`) with an icon tile on the left of each two-line label: Phone & WhatsApp / Call-Back, Secure Razorpay / Payment Link (new `card` icon), Speed Post / Doorstep Delivery. The line break is a `\n` in the copy rendered with `white-space: pre`.
> 5. **Right column (`HeroGlassStage`, Server Component).** An angled, top-loading frosted glass display tray in pure CSS 3D: `--tilt: perspective(1200px) rotateX(30deg) rotateY(-12deg) rotateZ(27deg)` from `md`, a gentle `rotateX(8deg) rotateY(-6deg) rotateZ(3deg)` below it. Layers in paint order: a thickness slab offset under the floor with a crimson-lit lower rim; the frosted floor and walls with a double specular edge (1 px `white/45` outer rim, an inner `white/16` ring, a top highlight, crimson bleed inside the lower rim); three white sheet edges under `public/stamp-paper-sample-840.webp` (840 × 1180, plain `<img>`, explicit `width`/`height`, `decoding="async"`, `fetchpriority="low"`, `alt=""`); the crimson silk bookmark draped over the sheet's top-right edge (back end in shade above the edge, crease, front end with a notched tail); the big `CrimsonStamp` (44 % of the sheet width, double ring, DRAFT PREPARED · TELANGANA e-NOTARY, scales motif) on the sheet's lower right; a clear glass retainer ledge across the bottom 17 %; and the sheen on top. The paper width `--paper-w` (min(60vw, 15rem) on phones, 15 rem on tablets, `clamp(12.75rem, 15.6vw + 2.75rem, 15.25rem)` from `lg`) keeps the image's LCP size under the H1's. Three frosted glass cards (`.hg-glass`: white 10 % tint, 1 px `white/28` rim, over 70 % navy glass so their white text stays ≥ 4.5:1 even where a card crosses the white paper; `backdrop-blur-md` from `md`) carry the facts as real HTML: **4-STEP DOORSTEP WORKFLOW** (heading that names an ordered list of four nodes on one wire, with Online Enquiry, Callback, Razorpay Link, Speed Post Delivery under them; no numbers on the nodes) over the tray's upper-left rim; **₹10–₹1,000 / Stamp Face Value** (range from `src/data/stamp/denominations.ts`) over its right rim; and **NRI DESK / USA · UAE · UK · Canada →** (one link to `/nri-services`, with "NRI services" for screen readers) over its lower-right rim. No card covers the printed band (top 34 % of the sheet) or the stamp: the E2E test drops probes into the tilted sheet's own plane and hit-tests them. Below `md` the cards stack under the tray (face value and NRI side by side from 400 px). The stage footer keeps "Illustration only" and the Pause/Play toggle. Touch screens (`hover: none`) drop every live `backdrop-filter` and use near-opaque navy glass. Retired from the stage: the FILE MOVEMENT caption, the tick list, the reference chip and the no-markup note on the face-value card (the no-markup rule still shows on /legality, on /legal/service-delivery and in the home services intro).
> 6. **Motion (CSS, `prefers-reduced-motion: no-preference`, never behind `@supports (animation-timeline)`).** Load, 0–1.9 s: underline 80 ms (700 ms); tray glide 120 ms (from `--tilt-from`, a flatter angle with the same function list, plus `translateY(28px) scale(.95)`, 900 ms spring) and sheen at 450 ms; cards rise at 400/480/560 ms; the workflow wire draws left to right 550–1150 ms (`scaleX`, linear) and lights nodes 1 → 4 at 550/750/950/1150 ms; the stamp press at 1150 ms (`scale(1.9) rotate(−20°)` → thud at 55 %, `0.92, −7°` → spring `1.03` → `1, −8°`, 560 ms), with the crimson ripple and a 1.5 px tray recoil at 1460 ms; the stamp then stays on the paper. Entrances fill `backwards` only, so the resting styles are the finished state; without JS the same CSS intro plays and ends in that state. Breathing loop (only while the island is live): every 8 s a sheen sweep, then a gentle press with one ripple and recoil; 5.8 s of stillness; paused by the toggle, off screen and in hidden tabs. Pointer parallax on fine pointers that hover only, rAF-throttled: tray ±4 px / ±1.5°, stamp ±8 px, cards ±10 px, on dedicated `.hg-par-*` layers. Only `transform` (incl. `translate` / `rotate` / `scale`), `opacity` and `stroke-dashoffset` animate. Reduced motion and print: finished state, no loop, no parallax, toggle hidden.
> 7. **Island.** `HeroGlassMotion` (`src/components/home/hero-glass-motion.tsx`, unchanged) is the only hero client JS: Pause/Play toggle (44 px, `aria-pressed`, one name "Pause animation", tooltip "Play animation" while paused; WCAG 2.2.2), `data-live` / `data-paused` / `data-off` on `.hg-stage`, an IntersectionObserver, `visibilitychange`, and rAF-throttled `--px` / `--py`. Retired: `HeroSheet`, `HeroStrip`, `HeroStageControl`, `HeroStamp` and all `hero-sheet` / `sheet-*` / `hero-strip` / `reg-*` CSS.
> 8. **Numbers (production build, 2026-12-25).** See the revision note in `docs/plans/HOME-REDESIGN-2026-12.md` for the current build figures (CSS gzip per page, `/` route JS, LCP element per width). LCP element: the H1 at 320, 360, 390, 768, 1024, 1280 and 1440 px; the tilted image's LCP size is about 86 % of the H1's at 1280–1440 px (90 k vs 104 k px²).
> 9. **Owner questions.** (a) The stamp-paper sample shows printed Hindi script, "INDIA NON JUDICIAL", a sample notary seal naming "TELANGANA STATE" and an "ATTESTED NOTARY" box, all marked SAMPLE / DUMMY. D8 forbids these in drawn art; this amendment authorises the photo as an illustration only. Confirm, or supply a cleaner sample. (b) **"Browse 650+ Documents"** reverses the owner decision of 2026-12-23 (no catalogue counts anywhere, product.md). It is shown because the Concept 3 brief asks for it, and it is true (654 titles on 2026-12-25; a unit test fails if the catalogue drops below 650). Confirm, or revert the label to "Browse documents". (c) The dock's third item now reads "Speed Post Doorstep Delivery"; the hero no longer says "or courier" or "charged extra" there (the lead still names courier, and the delivery charge stays on /legal/service-delivery and in the call-back quote). Confirm.

> **Amendment A10 (2026-12-24): type system and hero, "one line, one object, one action". Status: withdrawn for the home hero by A11 (2026-12-24); item 1 (fonts) and item 2 (logo) still apply.** Plan: `docs/plans/HOME-REDESIGN-2026-12.md` (audit, decisions, task log) and `docs/plans/PAGE_PLAN-11-type-and-hero.md`; evidence: `docs/plans/screens/11-type-and-hero/` (gitignored). Supersedes, for the home hero: A2 §5 item 1 and the A2 §6 hero motion, all of A3, A4 (except §8, the hidden non-affiliation strip, which stays), A5 (except §9, the header hairline), A6's stamp-paper roundel and its Noto Serif / Noto Sans fonts, A7 §1 and §3–§7, and A9 §1's `H1_SIZE` and §5 checks. A9's copy, D6–D8 and the in-person notarisation note are unchanged.
>
> 1. **Fonts (site-wide).** Fraunces (variable, `opsz` + `wght`) for display and headings, Geist for text and UI, both latin subsets, `display: swap`, 2 preloaded WOFF2 files, 94.2 KB together (docs/06 §6 cap: 2 files, 120 KB). Scale and weights in §2.3 and docs/02 §2. `FooterWordmark` font sizes are refitted to Fraunces, so no `textLength` stretch shows.
> 2. **Logo (D3, amended in §1).** The header shows the supplied artwork (`BrandLogo`, 5.3 KB inline SVG, 44 px tall) at every width; the full lockup fits beside the Menu button at 320 px.
> 3. **First screen.** One full-width column with five items and four text styles: eyebrow, H1, lead, one filled button ("Explore services") with "Browse documents" as an underlined text link, and the in-person notarisation note. No split layout, no art beside the H1. H1 in Fraunces 500 at −0.02em, fitted to the container: 3 lines below `lg` (36 px at 320, 41 px at 360, at most 72 px on tablets), exactly 2 lines from 1024 px (89 px at 1024, 104 px max). From `lg` on windows at least 40 rem tall, the first screen fills the window less the header and a 6 rem peek of the sheet.
> 4. **The one object.** Below the first screen, one drawn stamp-paper sheet (`HeroSheet`, Server Component, SVG art ≤ 10 KB, D8-compliant) carries every other hero fact as real HTML in DOM order: the denomination box (stamp-paper fact), clauses 1–3 (the assurances), the airmail label (NRI desk) and the register (request lifecycle, 4 steps, reference chip, Pause/Play). Decorative and `aria-hidden`: the guilloche band with service microprint, `NON-JUDICIAL` band and face-value words, `AGREEMENT` title, the affidavit edge behind, margin rules, ribbon, signature and the crimson ink stamp. The photographic stamp-paper sample is no longer used (files kept in `public/` until the owner confirms deletion).
> 5. **Motion.** The H1 text never animates (it is the LCP element from 360 px; see item 8 for 320 px). The teal signature stroke under "at your doorstep." draws once on load (900 ms). With `animation-timeline: view()` only: the sheet rises from 40 px below its rest with a 1.2° turn and settles by 60 vh of entry, the affidavit fans out, the signature is written and the stamp lands as that row crosses the screen, and the four register ticks draw in turn. The sheet only moves into place from below: it never covers the CTAs, nothing pins, nothing follows the root scroller. Without support, under reduced motion and in print, the sheet is the finished static state.
> 6. **Ambient loop (D7).** The stamp re-presses once per `--loop-period` (8 s): lift to 1.05, land at 0.96, settle, one ripple. It never fades or disappears (no hard reset). 7.5 s of stillness between presses, so D7 (d) holds at 8 s (this resolves the A7 §3 owner question). Two movers; `will-change` only on the press layer while live.
> 7. **Island.** `HeroStageControl` (`src/components/home/hero-stage.tsx`) is only the Pause/Play button in the register. It sets `data-live` (no reduced motion), `data-paused` (toggle, `aria-pressed`, one name "Pause animation", tooltip "Play animation" while paused) and `data-off` (stage fully off screen or tab hidden) on its `.hero-stage`. Pausing holds only the loop layers; the scroll-linked sheet keeps following the scroll. It shares one 1.1 KB gzip chunk with `SceneLoop`. Retired: the living-document scene and facts band, the desk backdrop, the intro storyboard, Replay and stamp tap, the start-on-view hold, the shuffle loop and the scroll exit.
> 8. **Numbers (production build, 2026-12-24).** Home CSS 19.3 KB gzip (21.6 KB before the Task 7 dead-code removal; §11 stop line 22 KB). Home route JS +13.2 KB gzip on 131.0 KB shared. CLS 0 at 360 and 1440 px through load, hydration and scroll. axe clean on the hero. LCP element (3 local runs each): the H1 at 360, 390, 768, 1024 and 1440 px (0.37–0.65 s); at 320 px the lead paragraph (0.45–0.68 s). That narrows the A9 §5 known gap (lead at 1.1–1.4 s) but does not close it; the follow-up stays open.

> **Amendment A2 (2026-12-19): editorial home page, controlled crimson, local photos.** Where this amendment conflicts with §1 D5, §2.1, §6 or §8 below, the amendment wins.
>
> 1. **Colour ratio 60 / 33 / 7.** 60 % canvas (`#FFFFFF`, `#F8FAFC`); 33 % brand (navy-950/900/800/100/50 and teal-800/700/brand/300/50) for headings, CTAs, icons and the navy showcase; ≤ 8 % visual weight (target 7 %) Logo Crimson.
> 2. **Logo Crimson as an editorial accent (partly supersedes D5).** `--color-seal` `#B91C1C` (6.47:1 on white) may be used, decoratively and `aria-hidden`, as: 2 px × 40 px rules above section headings, ≤ 6 px squares or dots (hero eyebrow mark, rail milestone cores, card hover dot), one ribbon bookmark per stage, thin corner accents on media frames, small details inside illustrations, and a single micro dot inside some dual-tone icons. **Never** as a CTA or button fill, link or body-text colour, hero banner, large fill, form error state (`--color-danger` stays `#B42318`), or stamp/ink effect (stamps stay navy). Opacity modifiers on tokens (`bg-seal/10`, `border-seal/30`) are allowed.
> 3. **Local editorial photos.** Pre-optimised WebP files in `public/media/`, below the fold only, rendered with a plain `<img loading="lazy" decoding="async">` with explicit `width`/`height` and real `alt` text inside a fixed aspect-ratio frame (`src/components/home/media-frame.tsx`). Slots are declared in `src/data/home-media.ts`; while a slot is `null`, a bespoke inline SVG scene fills the same frame, so adding a photo is a one-line change with no layout shift. No external image URLs (CSP), no `next/image`, no `/_next/image`. §10.7 still applies: no legible fake legal text, emblems, judges, police or government buildings. Suggested size: 1600 × 900, ≤ 200 KB each.
> 4. **Dual-tone icons.** Inline 32-unit SVG glyphs with a teal back shape at 15 %, 1.75 navy-900 strokes and teal-700 accents (`src/components/ui/duo-icon.tsx`, colours in `src/styles/duo-icons.css`). One distinct glyph per core service (`src/components/services/service-icon.tsx`, also used on `/services`). No icon library.
> 5. **Home page blueprint (supersedes the §6 table for `/`).** Six sections: 1 editorial split hero with the request-lifecycle diagram; 2 sticky document finder beside the 8 service cards; 3 navy "How it works" showcase with a five-station rail; 4 two audience cards (Telangana professionals, NRIs abroad) with media frames; 5 document library and MeeSeva checklist hub; 6 split FAQ. No `01/02` serials or numbered badges on the home page (SD-2 numerals and SD-8 serials are not used there). Facts and the disclaimer stay off `/`.
> 6. **Motion.** The hero diagram plays once on load in every browser (no `animation-timeline` gate) but only under `prefers-reduced-motion: no-preference`; the H1 column never animates. The process rail grows with the scroll where `animation-timeline: view()` is supported and is fully drawn otherwise. The five-station rail is horizontal from `lg` (vertical below), because five columns at `md` leave no room for readable text. The `PointerTilt` island (§8) is retired with the paper-stack hero: `/` ships no page-specific client JS.
>
> **Amendment A3 (2026-12-20): living-document hero (owner-approved).** Supersedes A2 §5 item 1 (the request-lifecycle diagram), A2 §6 (hero motion and "no page-specific client JS"), §4 rule 4 and the §9 note on looping, for the home hero only.
>
> 1. **Hero art.** The flowchart is retired. The right column is one physical scene: an A4 agreement on a drafting desk (generic micro-line band, document-type title, placeholder lines, signature), a second page under it, a wire paper clip, an amber office routing slip and the SD-4 ink stamp. The routing slip carries the request lifecycle as a real ordered list. Two short facts sit under the desk as a figure caption, not as floating chips. Plan: `docs/plans/PAGE_PLAN-06-living-document-hero.md`.
> 2. **Designer standard.** No generic "AI hero" devices: no floating glass chips, glow blobs, orbiting or spinning rings, pulsing dots, travelling batons, bobbing objects, 3D card tilt or repeated icon tiles. Use real office artefacts, asymmetric composition that breaks the frame, editorial captions and motion with physical intent.
> 3. **Idle loop.** One 14 s loop on the hero only: the slip is re-ticked in order and the stamp is pressed again. It starts only when the `HeroStage` island is live, never under reduced motion, pauses while offscreen, and always has a visible pause control (WCAG 2.2.2). The finished document is at rest for about 9 s of each cycle. Never on text.
> 4. **`HeroStage` island** (`src/components/home/hero-stage.tsx`, ≤ 1 KB gzip): live flag, pause / play, offscreen pause, and pointer light on fine pointers (the sheet's cast shadow shifts ≤ 10 px away from the pointer; the object never rotates). It is the only client JS on `/`.
>
> **Amendment A4 (2026-12-19): hero v2 from the external design review. Status: implemented, owner sign-off pending.** Supersedes, for the home hero only: A2 §2 (crimson eyebrow mark and ribbon), A2 §5 "no serials" (the eyebrow mark only), A3 §1 (two sheets, facts caption), A3 §2 (the "3D card tilt" ban), A3 §3 (idle loop) and A3 §4 (island scope). If the owner rejects any item, revert that item and its test only.
>
> 1. **Copy.** H1 phrase "prepared remotely." (was "handled remotely."); the eyebrow drops "Remote assistance"; the sub-line adds "Any notarisation is done in person before a Notary." (docs/05). Wording awaits owner confirmation (`TODO(owner)` in `src/content/en/home.ts`).
> 2. **No crimson in the hero.** The eyebrow mark is a teal slab `§`; the ribbon bookmark is navy-800. Crimson stays in the logo and the sections below the hero (A2 §2).
> 3. **Scene.** Three sheets (the agreement, a page, and a generic stamp-paper blank turned the other way), darker navy ink on the placeholder lines and signature, a 6.5 % desk grid. The slip overhangs the desk's left edge from `sm` and the stamp its right edge. Smaller sheet below `sm`.
> 4. **Motion plays once and holds.** Lines, three ticks, signature, the stamp as the climax (paper gives at impact), then the "Delivered" tick: about 3.2 s, so no pause control is needed (WCAG 2.2.2). Nothing loops. A **Replay** control (visible only when motion is allowed) fades the ink out over 220 ms and restarts the entrance.
> 5. **Desktop depth.** Pointer tilt on fine pointers: at most 3° (Y) and 2° (X), `transform` only, on `.doc-tilt`. Scroll hand-off from `lg` with hover: `.doc-stack` lifts 24 px as the hero exits (`animation-timeline: view()`, §5.2). Neither runs on touch or under reduced motion. The two motions use separate layers.
> 6. **Facts.** The two facts sit on their own surface: a tinted band (linear gradient Teal-50 → Navy-100) that continues the desk panel, so the art and its facts read as one card. The panel has square bottom corners and no bottom border; a navy-900/10 seam hairline joins them, and the band carries the rounded bottom corners. Two facts side by side with a vertical divider at `sm`–`lg` and from `xl`, stacked with a horizontal divider below `sm` and between `lg` and `xl`. No icons: the assurances keep the icon-and-text pattern on plain white. Contrast pairs are in docs/02 §1.2.
> 7. **Layout.** Both hero columns are top-aligned from `lg`, and the left column starts at the desk panel's top edge, so the eyebrow is level with it. No SD-1 pleading margin in the hero. CTAs are equal width: side by side only when each gets 16 rem, otherwise stacked full-width. Assurances are one per row until `xl`.
> 8. **Non-affiliation strip** is hidden on `/` by owner decision (requested twice; an earlier pass wrongly re-added it). Every other page keeps it, and the home page keeps the full disclaimer in the footer. Do not re-add the strip on `/`.
> 9. **`HeroStage` island:** live flag, Replay, pointer light and tilt variables. No IntersectionObserver, no timers other than the 240 ms replay fade. Still the only client JS on `/`.
>
> **Amendment A9 (2026-12-22): client-confirmed hero H1 "at your doorstep". Status: implemented and client-approved (2026-12-22).** Supersedes A4 §1 (the H1 phrase "prepared remotely.") and PAGE_PLAN-02 decision 2a. Evidence: `docs/plans/screens/09-hero-h1/` (`measure.mjs`, screenshots).
>
> 1. **H1.** "Telangana legal paperwork – at your doorstep." The client wrote it in Title Case; it is set in sentence case like every other heading on the site. Teal highlight phrase: "at your doorstep.", kept on one line by `whitespace-nowrap`. A U+00A0 before the en dash keeps the dash off the start of a line. Shape at every width: "Telangana legal / paperwork – / at your doorstep.". `H1_SIZE` is unchanged (longest line 8.06 em, under the 9.09 em it was fitted to).
> 2. **Meaning of "doorstep".** Delivery only: finished documents and stamp paper by India Speed Post or courier, charged extra. Signing and notarisation stay in person at a place and time agreed with the customer; the notarisation note is unchanged (docs/05). No home visits are offered or implied.
> 3. **Hard copies within India only**, as in `legal/service-delivery.ts` and `nri.ts`. NRIs get soft copies, and hard copies go to an address in India. Lift this only if the client confirms international courier.
> 4. **Supporting copy.** Lead: "Stamp paper, affidavits, deeds and agreements, arranged over a call and sent to you by India Speed Post or courier." (MeeSeva left out: it is not delivered). The client suggested a sub-line "Professional, trustworthy and customer-friendly"; it was not used because it is unverifiable self-description (BCI Rule 36, product guardrail 4). The earlier ending ", with the price confirmed before you pay" was removed at the client's request. The client's "Across Telangana & for NRIs worldwide" is already the eyebrow. Third assurance: "Speed Post or courier delivery, charged extra". "How it works" heading: "From online enquiry to your door" (no longer repeats the H1). NRI audience point: "Razorpay payment link; hard copy to an address in India".
> 5. **Checks.** At 320, 360, 390, 768, 1023, 1024, 1280 and 1440 px: three lines, the teal phrase in one piece, no line starting with the dash, no orphan, no horizontal scroll. H1 31 / 35 / 48 / 50 / 58 px at 320 / 360 / 768 / 1024 / 1280. Art clearance from the copy column ≥ 31 px through the loop at 1024–1440 (rule: ≥ 24 px). At 360 px the LCP element is the H1 and CLS is 0. Known gap: at 320 px the LCP element is the lead paragraph (5 lines; it was already the LCP with the first A9 lead, which had no price ending), painted at about 1.1–1.4 s against about 0.6 s for the H1 at 360 px in local runs; CLS 0. From 390 px the desk-stamp art text is the LCP, as before. Decision (2026-12-22): accepted for launch. Follow-up after launch: find out why the lead paints later than the H1 (likely when the body font loads) and fix it inside the docs/06 §6 preload budget, without changing the approved copy.
>
> **Amendment A8 (2026-12-21): How it works, "The file moves". Status: implemented, owner sign-off pending.** Plan and evidence: `docs/plans/PAGE_PLAN-08-how-it-works.md`, `docs/plans/screens/08-how-it-works/`. Supersedes A2 §5 item 3 (navy showcase with a five-station rail) and the A2 §6 rail motion, and implements §5.3 (pinned journey scene) with the remote flow's five steps.
>
> 1. **Composition.** Full-bleed navy band with 4 % grain, no rounded card or glow. Left: the steps as an order sheet, each naming who acts (You / Our team), punched on the margin and threaded with a treasury-tag cord. Right: an aria-hidden desk where one paper per step lands (enquiry slip, telephone-message slip, fee memo with no amounts, affidavit with treasury tag and navy `CHECKED` stamp, dispatch envelope with a soft-copy tag).
> 2. **Motion.** Scroll-linked only. From `lg` on windows at least 720 px tall the steps and desk pin for 220 svh; each step lights up as its paper lands. Elsewhere the desk assembles on its own view. Reduced motion, print and no-`animation-timeline` show the finished desk. No JS.
> 3. **Copy.** The intro names the Notaries Act, 1952 (docs/05). The stamp text `CHECKED` and the generic paper labels need owner confirmation.

> **Amendment A7 (2026-12-20): hero stamp paper, crimson ink, ambient loop. Status: implemented, owner sign-off pending.** Owner decisions D6–D8 (§1). Plan, storyboard and layer structure: `docs/plans/PAGE_PLAN-03-hero-stamp-loop.md`; evidence: `docs/plans/screens/03-hero/`. Supersedes, for the home hero only: A4.2 and the A5.2 navy stamp (now crimson, D6), A6 (the maroon `stamp-*` tokens and the "no non-judicial wording" limit, D8), A4.4 / A5.5 Replay (now Pause/Play), A5.6 (scroll exit reduced to three elements), A4.7 "equal-width CTAs", and A3.2 "pulsing" for the one seal pulse inside the loop.
>
> 1. **Stamp paper (D8).** Inline SVG (≈ 4 KB, test cap 10 KB): crimson `NON-JUDICIAL` band, rose and crimson guilloche lattice with two rosettes, `₹1,000` and `ONE THOUSAND RUPEES`, a crimson seal ring with the face value (its own HTML layer so its pulse composites), a dashed margin rule, a faint watermark rosette and a static fibre pattern. Rest fan −32 %, −14 %, −6°: 40.6–41.5 % of the sheet shows beside the agreement at rest (measured at 320–1920 px), 58–74 % while pulled out. Real-text caption `Illustration only.` in the stage's control row (optional, owner to confirm).
> 2. **Ink stamp (D6).** Crimson `DRAFT PREPARED`, two rings, text on an arc, a dotted inner ring, two strokes, a static `feTurbulence` + `feDisplacementMap` bleed, −8°, .92. Hero-only component (`src/components/home/hero-stamp.tsx`); the shared navy stamp is unchanged. It sits fully inside the agreement over the signature line, inside the sheet's loop layer.
> 3. **Loop (D7).** The 3.2 s intro plays once; then `--loop-period` (default 8 s, owner range 6–10 s) cycles start 4.2 s after the island goes live: stillness 0–50 %, the stamp paper slides out (−64, −34 px desktop, −40, −22 px below lg; −6° → −13°; scale 1.03; `--ease-spring`) while the agreement nudges (+10/+6 px, +2 px, +0.6°), hold with one seal pulse, glide back (`--ease-in-out`) with the stamp re-press at 80–84 % and one ripple (desktop), stillness 92–100 %. At 8 s the stillness is 4.64 s, under D7 (d); rule (d) holds from 8.7 s (owner question). Max 3 movers on phones, 4 on desktop. The loop runs only while the `HeroStage` island is live, so nothing loops without JS.
> 4. **Layers.** `.doc-stack` (scroll exit) > `.doc-tilt` (pointer) > `.doc-settle` (intro) > `.loop-paper` / `.loop-sheet` / `.stamp-press` (loop) > sheets. Each owns its own element; `will-change: transform` only on the three loop transform layers while live.
> 5. **Control.** Pause/Play toggle (44 px, bottom-left control row the desk reserves, never over art). `aria-pressed` with one constant name "Pause animation" (APG toggle button pattern); the tooltip switches to "Play animation". Pausing holds the pose (`animation-play-state`). The island also pauses below 10 % visibility and in hidden tabs, and resumes unless the visitor paused. A stamp click or tap replays the intro stamp once. Reduced motion: no loop, tilt or scroll effect, toggle hidden.
> 6. **Layout.** Copy column `minmax(28rem, 5fr)` against `7fr` from lg, so the CTAs sit side by side from 640 px (stacked below) and fit at 1024 px. The note breaks out of the desk by 4 px only; art keeps ≥ 30 px from the copy at every loop pose (measured 1024–1920 px) and ≥ 13 px from the viewport edge.
> 7. **Islands:** `HeroStage` + `PointerTilt` 1.56 KB gzip together (cap 3 KB). Still the only client JS on `/`.

> **Amendment A6 (owner request): stamp paper in the hero, Noto Serif headings.** The back sheet of the hero stack is a stylised non-judicial stamp paper: muted maroon printed header (`stamp-*` tokens, hero art only), a guilloche band and one face-value roundel showing the highest denomination from `src/data/stamp/denominations.ts`. It fans further out than before so the header shows. It is deliberately not a replica: no emblem, no "India Non Judicial" or government wording, no serial, no vendor details. This supersedes A3/A5 "no values" for that one roundel and the "no crimson" rule for the muted maroon only (`seal` red stays logo-only). The blueprint grid is lighter (4 %) and the `§ 01` stage numeral is smaller so the fanned sheet clears it. Headings site-wide use Noto Serif 600 with slight negative tracking; small labels, eyebrows, ledger serials and FAQ questions use Noto Sans.
>
> **Amendment A5 (2026-12-19): hero v2 "One request, sealed". Status: implemented, owner sign-off pending.** Plan and storyboard: `docs/plans/PAGE_PLAN-02-hero.md`; evidence: `docs/plans/screens/02-hero/`. Supersedes, for the home hero only: A4 items 4, 5, 6, 7 and 9, A2 §5 "no serials" (the `§ 00` label, the `§ 00` stage numeral and the two ledger serials only), §5.2 "max travel 24 px" (hero scroll exit only) and the "3D card tilt" ban in A3 §2 (desktop fine pointers only). If the owner rejects an item, revert that item and its test only.
>
> 1. **Layout.** 5/7 split from `lg`, top-aligned, SD-1 pleading margin on the hero section. The stage (desk panel and facts band) bleeds to the viewport's right edge. Oversized `§ 01` slab numeral in navy-100 behind the sheets (from `sm`; changed from `§ 00` by the owner), guilloche field at 6 % behind the stack, and the same pattern as the security band on the sheets.
> 2. **Scene.** Three fanned sheets (generic stamp-paper blank, affidavit, agreement), the file note overlapping the agreement at every width (no separate row on phones) with a navy reference chip showing the placeholder format `Ref · TEN-YYMMDD-XXXXX`, a teal bar per checklist row, a navy `DRAFT PREPARED` stamp with one ring ripple.
> 3. **Eyebrow.** Plain eyebrow text in slab teal-700 only. The owner removed the `§ 00` numeral and the drawn rule; no § sign in any eyebrow or section label.
> 4. **Storyboard, once, ≤ 3.2 s, then hold.** Rule 0 ms; panel 200; sheets 200/290/380 (spring); lines 700 + 70·i; ledger hairlines 700/820; note drop 1100; ticks and bars 1400 + 300·i; signature 2000; stamp 2640; ripple and stack settle at impact 2870. Entrance animations fill backwards only; the resting styles are the finished scene. Below `lg` at most three elements animate at once (no panel, shadow or settle animation; ledger hairlines draw on their own view), and the storyboard starts when 30 % of the stage is in view.
> 5. **Interaction.** Replay (44 px, bottom-left of the panel) fades the stack and note out and restarts the storyboard; tapping the stamp restarts only the stamp, ripple and settle. Desktop fine pointers: ±5° tilt with translateZ depth 0/20/40 (sheets), 70 (note), 90 (stamp), each scale-compensated, a sheen and a moving cast shadow; `will-change` only while the pointer is on the stage. Primary CTA navy ink sweep and arrow nudge; secondary CTA border draw; assurance icons lift 2 px.
> 6. **Scroll exit** (`lg` + hover, `scroll(root)` 0 → 70 vh, six elements): stack −60 px, sheets ±24 px apart, stamp +3°, note −20 px (it lingers), left column +20 px (slower than the page). At scroll 0 everything is at rest.
> 7. **Facts.** The A4 band stays and becomes an SD-8 ruled ledger: serials `01` / `02` (decorative), a hairline per fact.
> 8. **Assurances** are one per row at every width; below `lg` they follow the stage via CSS `order` (no focusable content moves).
> 9. **Header** (all pages): the bottom hairline and soft shadow fade in over the first 8 px of scroll where scroll timelines are supported; otherwise they are always shown.
> 10. **Islands:** `HeroStage` (live flag, Replay, stamp tap, start-on-view) and `PointerTilt` (pointer variables), 1.45 KB gzip together. Still the only client JS on `/`.

Applies to: every public page of telanganaenotary.com. This document **supersedes parts of docs/02** (listed in §1). Everything not listed there still holds: contrast tokens, WCAG 2.1 AA checklist, conversion UX rules, legal/compliance rules (docs/05), SEO and the performance budgets (docs/06 §6).

If a file path below conflicts with `structure.md`, `structure.md` wins.

## 0. Quality targets (owner benchmark)

| Dimension | Target |
|---|---|
| Creativity | 9.5 / 10 |
| Motion | 9.5 / 10 |
| On-scroll animation | 9.5 / 10 |
| Design | 9.5 / 10 |
| Smoothness | 9.5 / 10 |
| Unique layout | 9.5 / 10 |
| New design trends | 9.5 / 10 |
| Mobile responsive view | 9.8 / 10 |

Scores are subjective, so §13 converts each one into evidence that must be shown before a page counts as done.

The site must still read as a **legal-services site**: calm, trustworthy, plain white background. Creative, not a flashy product site.

## 1. Decisions locked (owner-approved) and what they supersede

| # | Decision | Supersedes |
|---|---|---|
| D1 | **White canvas.** Navy is used as "ink": headings, rules, stamps, and at most **two** full-bleed navy sections per page plus the footer | docs/02 §4.2 item 1 (navy hero). Hero is now white. docs/02 §1.1 "Navy: header/hero/footer backgrounds" becomes "header is white; footer and ink sections are navy" |
| D2 | **CSS-first motion. JS budget unchanged** (docs/06 §6: shared 140.3 KB gzip limit, route JS ≤ +15 KB content pages, CSS ≤ 25 KB gzip). No GSAP, Framer Motion, Lenis, Lottie, anime.js, three.js | — |
| D3 | **Logo is supplied as SVG** and goes in `public/brand/` (full lockup + seal-only). Header uses inline SVG. **Amended 2026-12-24 (docs/plans/HOME-REDESIGN-2026-12.md Task 3):** the header shows the supplied artwork itself (`BrandLogo`, `src/components/layout/brand-logo.tsx`): the seal-only mark plus the wordmark and teal-bar outlines from `logo.svg`, SVGO-optimised (5.3 KB in the HTML, ≤ 6 KB per docs/06). The full lockup shows at every width (44 px tall, 144 px wide). It is no longer retyped as SVG `<text>`; only the decorative footer wordmark is set in the display font | docs/02 §3 "assets required from the owner" is now satisfied |
| D4 | Hero art and illustrations are **inline SVG/CSS**, not raster. This confirms docs/02 §3 (no hero raster, LCP = H1 text) | — |
| D5 | Crimson stays **logo-only**. Stamp and "ink" effects use navy (`--color-navy-900`), never crimson | — |
| D6 | **Crimson for sealed artefacts (owner, prompt 03).** `--color-crimson-{700,300,100,50}` (700 `#BC2626` and 100 `#F6E2E2` sampled from the logo seal) are allowed **only for stamped/sealed artwork inside the hero stage**: the ink stamp, the stamp-paper tint and seal, and the bookmark ribbon. Never for text, buttons, links, borders, icons or backgrounds elsewhere. Contrast rows in docs/02 §1.2 | D5, for those hero artefacts only |
| D7 | **One ambient loop in the hero art (owner, prompt 03).** Allowed for the hero stage only when: (a) a visible pause/play control exists, (b) it is off under `prefers-reduced-motion: reduce`, (c) it pauses while the hero is off screen or the tab is hidden, (d) at least 5 s of stillness between acts, (e) no hard reset (nothing disappears and rebuilds), (f) compositor-only properties | §4 rule 4, for the hero stage only |
| D8 | **Real-look stamp paper illustration (owner, prompt 03).** The hero's back sheet may look like a non-judicial stamp paper (guilloche band, face value and its words, `NON-JUDICIAL` band, seal, margin rule, watermark, fibre), inline SVG ≤ 10 KB. Still forbidden: any emblem or lion capital, Hindi/Telugu script, the words "INDIA", "BHARAT", "Government", "Revenue", serial numbers, barcodes, QR codes, holograms, e-stamp certificate layouts, and tracing or copying any photo | SD-3 "generic patterns only" and A6 "no non-judicial wording", for the hero stage only |

Unchanged and non-negotiable: no carousels, no autoplay media, no testimonials/ratings/counts, no countdowns or scarcity, no pre-ticked boxes, no `next/image`, no state emblem / Ashoka motifs, never the words "Government", "Official" or "Department" near the logo.

## 2. Creative concept: "The document is the hero"

Every visual idea comes from the life of a legal document: paper, ruled lines, clause numbers, folios, stamp, seal, signature. The vocabulary is consistent across all pages so the site feels designed, not decorated.

### 2.1 Signature devices (each used on every page type, in the sizes given)

| ID | Device | Spec |
|---|---|---|
| SD-1 | **Pleading margin** | Desktop (`lg`+): a vertical double hairline (`--color-border-subtle`, 1 px + 1 px, 3 px apart) in the left gutter of the content container, full section height. Hidden below `lg`. Decorative, `aria-hidden` |
| SD-2 | **§ section label** | Small label above every H2: `01 · Services` (no § sign, owner decision), slab numerals, `small` size, `--color-teal-700` text. Numbering is per page, in DOM order. Component `SectionLabel` |
| SD-3 | **Guilloche divider** | Security-print style SVG pattern, navy at 5–8 % opacity, used as section dividers and card corner marks. Stored as static files in `public/brand/pattern/*.svg` (**not** inlined in CSS, so they do not count against the 25 KB CSS budget). Generic pattern only: never replicate a real stamp paper, e-stamp certificate or government instrument |
| SD-4 | **Ink stamp** | Navy double-ring stamp, rotated −6° to −10°, slight ink-bleed edge made with an SVG `feTurbulence` + `feDisplacementMap` filter (static, applied once, not animated). Lands with the `stamp` keyframe (§5.4). Text options must come from the approved list in §10 |
| SD-5 | **Signature stroke** | SVG path drawn with `stroke-dashoffset` (§5.5). Used in the footer and NRI band, decorative |
| SD-6 | **Folded corner** | `clip-path` triangle corner fold on cards, brightens on hover/focus-visible (§5.7) |
| SD-7 | **Margin note** | The existing `StatutoryNote` restyled as a handwritten-margin annotation: same amber tokens and text, with a connector line. **Colours and copy rules in docs/02 §5 unchanged** |
| SD-8 | **Ruled ledger** | Rows with a bottom hairline and a leading serial numeral, used for facts, fees and checklists |

### 2.2 Palette usage on the white canvas

- Canvas `#FFFFFF`; alternating sections `#F8FAFC`. Paper sheets are white with `--shadow-card` and a 1 px `--color-border-subtle` edge.
- Navy ink sections: background `--color-navy-900`, text white / `--color-teal-300` for links, per the contrast table in docs/02 §1.2. Max two per page (plus the footer).
- Teal: icons, rules, large display text; CTA is `--color-teal-700` as before.
- Subtle paper grain is allowed as one small static SVG file (`public/brand/pattern/grain.svg`) at ≤ 4 % opacity. No noise generated at runtime.

### 2.3 Typography expression (fonts: Fraunces display + Geist text, 2026-12-24; replaces Noto Serif 600 + Noto Sans. See docs/plans/HOME-REDESIGN-2026-12.md)

- Oversized numerals (clause numbers, step numbers) at `clamp(3rem, 2rem + 5vw, 6rem)` in Fraunces, weight 800, `--color-navy-100` fill with a navy hairline outline on hover/active.
- Headings keep the fluid scale in docs/02 §2: large and light (H1/H2 at 500 with tight tracking), with Fraunces' optical sizing sharpening the contrast at large sizes. The home hero H1 uses the `display` token (44 → ~96 px). Body never below 16 px.
- At most 4 text styles per screen in hero-type compositions (display, lead, UI label, small-caps label).
- Use `font-variant-numeric: tabular-nums` for fees, times and ledgers.

## 3. Layout system

- Container `max-w-[1200px]`, 12-column grid at `lg`, 4-column below `md`.
- **Asymmetric editorial layouts** are expected: offset columns, a text column of 5–6 cols against a 6–7 col visual, overlapping sheets. Vary the composition from section to section so no two consecutive sections share a layout.
- Services use a **bento grid** at `md`+ (mixed 1×1, 2×1, 1×2 cells), 1 column below 480 px. **DOM order stays the fixed order in docs/02 §4.2** so reading order and tab order do not depend on the visual layout.
- Section rhythm `py-14 md:py-24` (slightly more air than docs/02), 4 px base spacing.

## 4. Motion tokens (`src/styles/motion.css`, imported by `globals.css`)

```css
:root {
  /* durations */
  --dur-instant: 100ms;
  --dur-fast: 180ms;
  --dur-base: 280ms;
  --dur-slow: 520ms;
  --dur-stage: 900ms;       /* one-off set-piece, runs once */

  /* easings */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --ease-spring: linear(0, 0.55 12%, 0.95 28%, 1.06 42%, 1.02 58%, 0.995 75%, 1); /* gentle overshoot; refine if needed */

  /* travel distances */
  --dist-sm: 8px;
  --dist-md: 20px;
  --dist-lg: 40px;
}
@media (max-width: 767px) {
  :root { --dist-md: 12px; --dist-lg: 24px; }   /* shorter travel on touch */
}
```

Rules:
1. Animate **only** `transform`, `opacity`, and small `clip-path` / `filter` changes. Never `width`, `height`, `top`, `left`, `margin`, `box-shadow` blur radius or font properties.
2. No more than **three** elements animating at the same moment in the viewport on mobile, **six** on desktop.
3. One choreographed "moment" per section, plus micro-interactions on controls. Do not stack effects.
4. Nothing loops forever. Looping is allowed only for a ≤ 3-cycle attention cue on the first view, and never on text.
5. `will-change` only on elements that animate continuously with scroll (parallax layers, journey scene), set in CSS, never in bulk.
6. **Content is visible by default.** Scroll-linked animation is a progressive enhancement. If the browser lacks the feature, the user sees the finished state.
7. **Above-the-fold content (H1, sub-line, CTAs) is never animated in opacity or position.** LCP must be the H1 text. Decorative hero art may animate after first paint.

## 5. Motion primitives (CSS, no JS)

### 5.1 Scroll reveal

```css
@keyframes reveal-up { from { opacity: 0; transform: translateY(var(--dist-md)); } to { opacity: 1; transform: none; } }

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .reveal {
      animation: reveal-up linear both;
      animation-timeline: view();
      animation-range: entry 5% cover 28%;
    }
    /* stagger: set style={{ '--i': index }} on each child */
    .reveal-stagger > * {
      animation: reveal-up linear both;
      animation-timeline: view();
      animation-range: entry calc(5% + var(--i, 0) * 4%) cover calc(28% + var(--i, 0) * 4%);
    }
  }
}
```

`<Reveal>` is a **server component** (no `'use client'`) that renders a wrapper with the class. It must not hide content before hydration.

### 5.2 Scroll progress and parallax (limited use)

- Reading-progress bar on long pages (service, NRI, legal): fixed 3 px bar at the top, `animation-timeline: scroll(root)`, `scaleX` 0→1, `transform-origin: left`. Decorative, `aria-hidden`.
- Parallax: only on hero paper sheets and the footer wordmark. Max travel 24 px desktop, **disabled on touch** (`@media (hover: none)`).

### 5.3 Pinned journey scene ("How it works")

- Desktop `lg`+: a container of `~320vh` (`min-height`) with an inner `position: sticky; top: 0; height: 100svh` stage. Named view timeline on the container (`view-timeline-name: --journey`), children animate against it with `animation-range: contain Xa% contain Xb%`.
- Ancestors of the sticky stage must **not** use `overflow: hidden`. Use `overflow: clip` when clipping is needed.
- The 5 steps come from docs/02 §4.2 item 3 (Choose a service → Share your details → We call you back → Visit the office or pay by secure link → Collect your document). One sheet of paper travels through them: fields fill, a call-back marker appears, a stamp lands, the sheet is handed over.
- Below `lg` (and when `animation-timeline` is unsupported): a **vertical timeline**, each step a card, a line that draws as it enters view. No pinning on mobile.
- The step text is real HTML in DOM order and fully readable without the animation.

### 5.4 Stamp

```css
@keyframes stamp {
  0%   { opacity: 0; transform: scale(1.6) rotate(-14deg); }
  55%  { opacity: 1; transform: scale(0.96) rotate(-8deg); }
  100% { opacity: 1; transform: scale(1) rotate(-8deg); }
}
.stamp { animation: stamp var(--dur-slow) var(--ease-out) both; }
```

Triggered once on first view (scroll-linked via `view()` or on load for the hero, after first paint with a short delay). Under reduced motion it is simply present, with no animation.

### 5.5 Line and signature draw

SVG paths get `pathLength="1"`, then:

```css
.draw { stroke-dasharray: 1; stroke-dashoffset: 1; }
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .draw { animation: draw linear both; animation-timeline: view(); animation-range: entry 10% cover 40%; }
  }
}
@keyframes draw { to { stroke-dashoffset: 0; } }
/* default (no support or reduced motion): fully drawn */
@media (prefers-reduced-motion: reduce) { .draw { stroke-dashoffset: 0; } }
@supports not (animation-timeline: view()) { .draw { stroke-dashoffset: 0; } }
```

### 5.6 Buttons and controls (micro-interactions)

- Primary button: on hover, a navy-ink fill sweeps in using a transformed pseudo-element (`translateX`), label colour stays AA-passing. On `:active`, `scale(0.98)` with `--dur-instant`.
- Focus ring unchanged (3 px `--color-focus`, 2 px offset). Motion never removes or delays it.
- Cards: hover/focus-visible lifts 4 px (`translateY`) and brightens the folded corner. No hover-only information (docs/02 §7, SC 1.4.13).
- Form fields: error summary appears with a short fade (`--dur-fast`). Validation is never delayed by animation. Success view: the stamp lands next to the `TEN-…` reference.
- `@starting-style` for entering dialogs/accordion content where supported. The native `<details>` accordion stays JS-free.

### 5.7 Folded corner

```css
.card-fold { position: relative; }
.card-fold::after {
  content: ""; position: absolute; top: 0; right: 0; width: 28px; height: 28px;
  background: linear-gradient(225deg, var(--color-surface-alt) 50%, var(--color-navy-100) 50%);
  clip-path: polygon(0 0, 100% 0, 100% 100%);
  transition: transform var(--dur-base) var(--ease-out);
  transform-origin: top right;
}
.card-fold:is(:hover, :focus-within)::after { transform: scale(1.35); }
```

### 5.8 Route transitions

Use View Transitions for page changes if (and only if) the Next 16 docs in `node_modules/next/dist/docs` describe a supported, stable setup for the installed version. Keep it to a short cross-fade (≤ 250 ms) plus the header staying fixed. Honour `prefers-reduced-motion` (no transition). Do not add a library for this. If support is experimental or unclear, skip it and record the decision in the plan.

## 6. Set-piece specifications (home page)

| § | Section | Layout and moment |
|---|---|---|
| 00 | **Hero** (white) | 7/5 split. Left: H1 (static), sub-line, CTAs `Explore services` and `Check MeeSeva documents`. Right: **paper stack** of three SVG sheets (affidavit, agreement, stamp-paper sheet, all generic). Sheets fan out on load (transform only), affidavit lines draw (SD-5 style), navy stamp lands (SD-4). Desktop pointer-tilt on the stack (§8). The "Quick actions" panel (Stamp paper request · Book notarisation · Find an affidavit) is a white elevated card overlapping the stack, folded corner |
| 01 | **Services** | Bento grid of the 8 cards, folder-tab styling, icon draws in on reveal, staggered `reveal-stagger` |
| 02 | **How it works** | Pinned journey scene (§5.3), **first navy ink section** |
| 03 | **Facts you can check** | Ruled ledger (SD-8). Rows reveal in sequence. Only verifiable facts per docs/02 §4.2 item 4 |
| 04 | **What you pay, and who gets it** | Animated split bar (width via `transform: scaleX` on segments). **Data comes from Sanity fee guidance; nothing is invented.** Hide the section for any service with no fee data |
| 05 | **NRI band** | Meridian-line SVG strip with local times for IST plus a small set of NRI time zones. Time-zone island (§8). Signature stroke draws on reveal. Copy follows docs/06 §8 NRI content |
| 06 | **Document finder** | Large search field styled as a command bar. Placeholder text cycles through example titles **via CSS only** (`@keyframes` on a pseudo-element label, stopped on focus and for reduced motion). Real search behaviour unchanged (docs/02 §5 `CatalogueSearch`) |
| 07 | **FAQ** | `<details>`, plus an icon that rotates (`transform`). No JS |
| 08 | **Disclaimer block** | Calm. No motion beyond `reveal`. Text from the static legal module |
| — | **Footer** (navy) | Oversized wordmark reveal, rotating seal-text ring driven by `scroll(root)` (not time), signature stroke. All footer legal text unchanged |

Other page types reuse the same devices at smaller scale: service page (docs/02 §4.3) keeps the 7/5 layout with a sticky fee panel, a reading-progress bar and a `reveal` for each block. Catalogue, MeeSeva and legal pages get SD-1, SD-2, SD-8 and `reveal` only, with legal pages staying calm.

## 7. Mobile rules (target 9.8)

1. Design **mobile-first** at 320, 390 and 430 px, then enhance at 768 and 1024.
2. Touch targets ≥ 44 × 44 px, `font-size ≥ 16 px` on inputs.
3. No hover dependency. Every hover effect has a `:focus-visible` and `:active` equivalent.
4. Shorter travel (`--dist-*` already smaller), no parallax, no pinned scenes, no pointer-tilt on touch.
5. Use `svh`/`dvh` (not `vh`) for full-height pieces. Respect `env(safe-area-inset-*)`.
6. The service-page bottom action bar and fixed elements follow docs/02 §4.3 rules and never cover form controls.
7. No horizontal page scroll at 320 px. Wide content scrolls inside its own container.
8. Test on a **4× CPU throttle** and on at least one real mid-range Android device in Chrome.
9. Below-the-fold sections use `content-visibility: auto` with `contain-intrinsic-size` to reduce main-thread work.

## 8. JavaScript islands (hard cap: 8 KB gzip **new** JS across the whole site)

| Island | Purpose | Cap | Rules |
|---|---|---|---|
| `TimeStrip` | Local times for NRI band | 1.5 KB | Client component, rendered with fixed-width `tabular-nums` placeholders to avoid hydration mismatch and CLS. Uses `Intl.DateTimeFormat`. Updates on minute boundaries and pauses when the tab is hidden |
| `PointerTilt` | Desktop tilt on hero stack and quick-actions card | 1 KB | Only under `(hover: hover) and (pointer: fine)` and not reduced motion. `requestAnimationFrame` throttled, `transform` only |
| `RevealFallback` | One-time class toggle via IntersectionObserver for browsers without `animation-timeline` | 1 KB | Loaded only when `!CSS.supports('animation-timeline: view()')`. Content is visible without it |

Everything else is CSS or Server Components. **Forbidden:** GSAP, Framer Motion/motion, Lenis or any smooth-scroll hijack, Lottie, anime.js, three.js, any icon library, any new third-party script. Existing form islands keep their own budget (docs/06 §6).

## 9. Accessibility and reduced motion

- `prefers-reduced-motion: reduce`: no transforms, no parallax, no draw/stamp animation, no pinned scene. Stamps and drawn paths show their final state. Opacity fades ≤ 150 ms are allowed.
- Add a global safety net:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- Nothing flashes more than 3 times per second.
- Anything that moves for more than 5 seconds and runs automatically needs a pause control (SC 2.2.2). The design avoids such motion, so there is no marquee for document chips: use a wrapped chip grid with staggered reveal instead.
- All decorative SVG is `aria-hidden="true"`. Scroll-driven content remains in logical DOM order for keyboard and screen-reader users.
- Contrast: every new surface or text colour must be one of the tokens in docs/02 §1.2. If a new pairing is needed, compute the ratio and add it to the table first.

## 10. Content, legal and honesty guardrails

1. **Do not invent facts.** All copy comes from the existing content modules and Sanity. If copy is missing, leave a clearly marked placeholder and list it in the plan under "Needs owner input".
2. **No claims of online notarisation.** The site says notarisation is in person. No UI element may imply remote or video notarisation, instant legal validity, or government approval.
3. Stamp text options (all **proposed, need owner confirmation before launch**): `READY FOR NOTARY`, `DRAFT PREPARED`, `CHECKED`. Do not use `NOTARISED`, `APPROVED`, `VERIFIED`, `OFFICIAL` or `CERTIFIED`.
4. No real-looking serial numbers, QR codes or holograms on illustrated sheets. Illustrated sheets carry only generic placeholder lines.
5. No testimonials, ratings, user counts, press logos or "as featured" blocks. No countdowns or scarcity cues.
6. Nothing derived from or copied from enotary.tech: no assets, no copy, no layout cloning. It is an inspiration for energy only.
7. Any new image (if ever needed) is pre-optimised WebP with explicit `width`/`height`, below the fold, and contains no legible fake legal text, no emblem and no depictions of judges, police or government buildings.

## 11. Performance guardrails (unchanged budgets, restated)

- Lighthouse mobile in CI ≥ 95 / 100 / ≥ 95 / 100. LCP ≤ 2.0 s, INP ≤ 200 ms, CLS ≤ 0.05.
- Shared JS ≤ 140.3 KB gzip. Content-page route JS ≤ +15 KB. CSS ≤ 25 KB gzip. Do **not** run `budgets:record-baseline`.
- Static rendering preserved: `ensureStatic = 'navigation'` must keep passing. No `proxy.ts`, no request-time APIs in public routes.
- Pattern, grain and illustration assets live in `public/brand/`, are SVG, are individually ≤ 8 KB, and are referenced rather than inlined in CSS.
- If CSS nears 22 KB gzip, stop adding and refactor (shared classes, remove unused keyframes) before continuing.

## 12. Build order and model assignment

| Step | Scope | Suggested model |
|---|---|---|
| 1 | Foundation: tokens, `motion.css`, `Reveal`, `SectionLabel`, `Seal` (from the supplied SVG), pattern assets, doc cross-references | Opus 5.5 |
| 2 | Global chrome: non-affiliation strip, white header, navy footer with wordmark/seal ring | Opus 5.5 |
| 3 | Home hero (paper stack, stamp, quick actions, `PointerTilt`) | Opus 5.5 |
| 4 | Home: services bento, journey scene, ledger, fee split, NRI band, finder, FAQ | Opus 5.5 for journey and NRI; Sonnet 5.5 for the rest |
| 5 | Service page template, catalogue, MeeSeva | Sonnet 5.5 |
| 6 | NRI page, About, Contact, legal pages (calm) | Sonnet 5.5 |
| 7 | Cross-page polish, mobile pass, reduced-motion pass, performance pass | Opus 5.5 audit, Sonnet 5.5 fixes |

Each step follows the loop in §13. Do not start step N+1 until step N meets its gates.

## 13. Verification loop and scorecard

For every step:

1. Write `PAGE_PLAN.md` (template below) and get it approved.
2. Implement.
3. Run the repository's existing checks (lint, typecheck, unit/e2e, `ensureStatic` build, budgets, Lighthouse CI, axe). Read `package.json` for the real script names; do not invent scripts.
4. Capture **Playwright screenshots** at 320, 390, 768 and 1280 px, plus one run with `reducedMotion: 'reduce'` and one run at 4× CPU throttle.
5. Fill the scorecard with evidence, and fix anything below target before reporting.

**Scorecard (what "9.5" has to show):**

| Dimension | Evidence required |
|---|---|
| Creativity / unique layout | Each section uses a different composition. SD-1…SD-8 appear as specified. No section looks like a default card grid |
| Motion / scroll animation | Every section has one choreographed moment (§4 rule 3) and the controls have micro-interactions. Reduced-motion version reads completely |
| Smoothness | No long task > 50 ms caused by animation, only compositor properties animate, INP ≤ 200 ms, no layout shift from motion |
| Design / trends | Consistent tokens and spacing, bento, scroll-driven storytelling, editorial type, view transitions (if supported), all inside the legal tone |
| Mobile (9.8) | No horizontal scroll at 320 px, targets ≥ 44 px, the set-pieces are redesigned for touch (not shrunk), safe areas respected, 200 % zoom works |
| Hard gates | Lighthouse ≥ 95/100/≥95/100, axe 0 serious/critical, CLS ≤ 0.05, all bundle budgets green |

**PAGE_PLAN.md template:**

```md
# PAGE_PLAN · <page or step name>
## Goal and sections (with § numbers)
## Layout per breakpoint (320 / 768 / 1280)
## Signature devices used (SD-x) and where
## Motion per section (primitive, range, distance, reduced-motion state)
## Components and files to create or change
## JS islands touched (size estimate vs §8 cap)
## Content sources (module/Sanity field) and Needs owner input
## Risks (budget, compliance, accessibility)
## Verification steps and expected scorecard
```

## 14. Definition of done (per page)

- Scorecard filled with evidence, every row at or above target.
- All gates in §11 green, WCAG checklist in docs/02 §7 still satisfied.
- Reduced-motion and no-`animation-timeline` renderings verified (content fully visible and readable).
- No compliance guardrail in §10 violated. Open copy questions are listed for the owner.
- docs/02 carries a one-line banner: "Parts superseded by docs/09 (see 09 §1)".
