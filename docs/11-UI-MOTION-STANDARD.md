# 09 · UI, Motion and Creative Standard (v1)

> **Business positioning amendment (2026-12-19, owner-confirmed).** Telangana e-Notary is a **remote-assisted legal documentation and service-support platform** for working professionals across Telangana (Hyderabad and every district) and NRIs abroad. Flow: online enquiry → instant admin email + business WhatsApp alert → phone call-back in India, WhatsApp call or message for NRIs (requirements, documents, transparent price) → documents shared securely with the team and payment through a **secure Razorpay Payment Link** sent to the registered email and mobile → end-to-end handling by the team and legal professionals → **soft copy** (email/WhatsApp) and/or **hard copy by India Speed Post or courier** (delivery charges extra). Notarisation stays in person before a Notary (Notaries Act, 1952); no online notarisation, no e-stamp downloads, no government affiliation. Brand spelling is **`Telangana e-Notary`** (wordmark `TELANGANA e-NOTARY`); domain and code identifiers are unchanged. The legal name appears only on `/legal/*`, and the street address only on `/contact` and `/legal/*` (never on the home page, header or footer). "Facts you can check" lives on `/about`; the full disclaimer lives on `/legal/disclaimer`.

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
| D3 | **Logo is supplied as SVG** and goes in `public/brand/` (full lockup + seal-only). Header uses inline SVG | docs/02 §3 "assets required from the owner" is now satisfied |
| D4 | Hero art and illustrations are **inline SVG/CSS**, not raster. This confirms docs/02 §3 (no hero raster, LCP = H1 text) | — |
| D5 | Crimson stays **logo-only**. Stamp and "ink" effects use navy (`--color-navy-900`), never crimson | — |

Unchanged and non-negotiable: no carousels, no autoplay media, no testimonials/ratings/counts, no countdowns or scarcity, no pre-ticked boxes, no `next/image`, no state emblem / Ashoka motifs, never the words "Government", "Official" or "Department" near the logo.

## 2. Creative concept: "The document is the hero"

Every visual idea comes from the life of a legal document: paper, ruled lines, clause numbers, folios, stamp, seal, signature. The vocabulary is consistent across all pages so the site feels designed, not decorated.

### 2.1 Signature devices (each used on every page type, in the sizes given)

| ID | Device | Spec |
|---|---|---|
| SD-1 | **Pleading margin** | Desktop (`lg`+): a vertical double hairline (`--color-border-subtle`, 1 px + 1 px, 3 px apart) in the left gutter of the content container, full section height. Hidden below `lg`. Decorative, `aria-hidden` |
| SD-2 | **§ section label** | Small label above every H2: `§ 01 · Services`, slab numerals, `small` size, `--color-teal-700` text. Numbering is per page, in DOM order. Component `SectionLabel` |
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

### 2.3 Typography expression (fonts unchanged: Roboto Slab + Noto Sans)

- Oversized slab numerals (clause numbers, step numbers) at `clamp(3rem, 2rem + 5vw, 6rem)`, weight 800, `--color-navy-100` fill with a navy hairline outline on hover/active.
- Headings keep the fluid scale in docs/02 §2. Body never below 16 px.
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
