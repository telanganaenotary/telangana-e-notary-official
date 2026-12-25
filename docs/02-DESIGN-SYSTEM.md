# 02 · Design System, Accessibility (WCAG 2.1 AA) and Conversion UX

> Parts superseded by docs/11-UI-MOTION-STANDARD.md (see §1).

Brand is **locked**. This document turns it into tokens and rules that pass AA. Contrast ratios below were computed with the WCAG 2.1 relative-luminance formula.

## 1. Colour tokens

### 1.1 Brand palette (as supplied)

| Role | Hex | Allowed use |
|---|---|---|
| Navy (trust) | `#0F2942` | Text, headings, header/hero/footer backgrounds |
| Teal (brand) | `#0D9488` | Logo underline bar, decorative rules, icons, **large** display text (≥24 px regular or ≥18.66 px bold) |
| White / Snow | `#FFFFFF` / `#F8FAFC` | Surfaces |
| Amber (notices) | `#D97706` | Notice **borders, icons and left rules only**. Never body text on white |
| Crimson (seal) | `#B91C1C` | Logo seal only. Never buttons, links or errors |
| Crimson (sealed artefacts) | `#BC2626` (700), `#E59B9B` (300), `#F6E2E2` (100), `#FCF4F4` (50) | Hero stage art only: ink stamp, stamp-paper tint and seal, bookmark ribbon (docs/11 D6). 700 and 100 are sampled from the logo seal. Never text, buttons, links, borders, icons or backgrounds elsewhere |

### 1.2 Accessibility corrections (mandatory)

| Pair | Ratio | AA normal text | Decision |
|---|---|---|---|
| White on `#0D9488` | 3.74 | ✗ | Not allowed for button labels |
| White on **`#0F766E`** (Teal-700) | **5.47** | ✓ | **Primary CTA background** |
| White on `#115E59` (Teal-800) | 7.58 | ✓ | CTA hover/active |
| `#0D9488` on white | 3.74 | ✗ | Large text and graphics only (≥3:1 non-text) |
| `#0F766E` on white / `#F8FAFC` | 5.47 / 5.23 | ✓ | Links and teal text |
| `#D97706` on white | 3.19 | ✗ | Border/icon only (passes 3:1 non-text) |
| `#92400E` on `#FFFBEB` | 6.84 | ✓ | Notice text on notice surface |
| `#D97706` on navy | 4.65 | ✓ | Amber accent text on dark hero |
| `#2DD4BF` on navy | 7.97 | ✓ | Links and focus ring on dark surfaces |
| Navy on white / `#F8FAFC` | 14.83 / 14.17 | ✓ | Body text |
| `#334155` on `#F8FAFC` | 9.90 | ✓ | Secondary text |
| `#475569` on white | 7.58 | ✓ | Muted text (minimum for any text) |
| `#64748B` on white | 4.76 | ✓ | **Form control borders** (≥3:1 non-text). `#CBD5E1` is 1.48 and fails |
| `#B42318` on white / `#FEF3F2` | 6.57 / 6.05 | ✓ | Error text (a semantic red distinct from the seal crimson) |
| `#15803D` on white | 5.02 | ✓ | Success text |
| Navy on `#F0FDFA` (Teal-50) / `#E6EDF5` (Navy-100) | 14.22 / 12.57 | ✓ | Fact values on the hero facts band (gradient Teal-50 → Navy-100, docs/11 A4.6) |
| `#334155` on `#F0FDFA` / `#E6EDF5` | 9.93 / 8.78 | ✓ | Fact labels and notes on the hero facts band |
| `#0F766E` on `#F0FDFA` / `#E6EDF5` | 5.25 / 4.64 | ✓ | Link on the hero facts band. Tight at the Navy-100 end: no lighter teal there. Hover `#115E59`: 7.27 / 6.43 |
| Navy / `#334155` / `#475569` on `#FFFDF8` (Paper) | 14.59 / 10.19 / 7.45 | ✓ | Title, text and sub-label on the home service cards (`ServiceCard` `variant="paper"`) |
| `#0F766E` / `#92400E` on `#FFFDF8` (Paper) | 5.38 / 6.97 | ✓ | Card action cue (hover `#115E59`: 7.46) and the notice text of the "Paused" badge on paper cards |
| White on `#BC2626` (Crimson-700) / `#BC2626` on white / on `#FCF4F4` | 6.10 / 6.10 / 5.63 | ✓ | Hero stage art only (D6): `NON-JUDICIAL` band and seal text, stamp and printed face value. Decorative and `aria-hidden`; listed so a later text use is already checked |
| `#E59B9B` (Crimson-300) on white | 2.21 | ✗ | Guilloche lines only (graphics, decorative). Never text, never a control boundary |

### 1.3 Tailwind v4 tokens (`src/app/(site)/globals.css`)

```css
@import "tailwindcss";

@theme {
  /* brand */
  --color-navy-950: #0A1C2E;
  --color-navy-900: #0F2942;   /* brand navy */
  --color-navy-800: #173A5E;
  --color-navy-100: #E6EDF5;
  --color-navy-50:  #F1F5FA;
  --color-teal-brand: #0D9488; /* decorative + large text only */
  --color-teal-700: #0F766E;   /* CTA bg, links */
  --color-teal-800: #115E59;   /* CTA hover */
  --color-teal-300: #2DD4BF;   /* links/focus on navy */
  --color-teal-50:  #F0FDFA;
  --color-amber-brand: #D97706;/* borders/icons only */
  --color-amber-800: #92400E;  /* notice text */
  --color-amber-50:  #FFFBEB;  /* notice surface */
  --color-seal: #B91C1C;       /* logo only */
  /* hero stage art only (docs/11 D6): stamp, stamp paper, bookmark */
  --color-crimson-700: #BC2626;
  --color-crimson-300: #E59B9B;
  --color-crimson-100: #F6E2E2;
  --color-crimson-50:  #FCF4F4;
  --color-surface: #FFFFFF;
  --color-surface-alt: #F8FAFC;

  /* semantic */
  --color-text: #0F2942;
  --color-text-secondary: #334155;
  --color-text-muted: #475569;
  --color-border-control: #64748B;
  --color-border-subtle: #E2E8F0;   /* decorative dividers only, never control boundaries */
  --color-danger: #B42318;
  --color-danger-surface: #FEF3F2;
  --color-success: #15803D;
  --color-success-surface: #F0FDF4;
  --color-focus: #0F766E;

  /* type */
  --font-display: var(--font-noto-serif), ui-serif, Georgia, serif;
  --font-sans: var(--font-noto-sans), ui-sans-serif, system-ui, sans-serif;

  /* radius + shadow */
  --radius-control: 0.375rem;  /* 6px */
  --radius-card: 0.75rem;      /* 12px */
  --shadow-card: 0 1px 2px rgb(15 41 66 / 0.06), 0 4px 12px rgb(15 41 66 / 0.06);
}
```

No dark mode in Phase 1. Remove the `prefers-color-scheme: dark` block from the starter CSS. Dark mode doubles the contrast QA, and the audience does not need it for a lead-gen site.

The block above is the original token set. The live file adds the brand tokens in §1.4, and `--color-navy-950` is now `#081422` (= `brand-navy-dark`).

### 1.4 Brand identity v2: colour roles, glass, utilities (2026-12-26)

Supersedes the "Allowed use" column of §1.1 for crimson and teal. The previous build used teal for eyebrows, icon tiles and section accents. From now on Navy and Crimson carry structure and heritage, and teal is reserved for actions.

| Role | Token (`--color-…`) | Hex | Use |
|---|---|---|---|
| Heritage Navy | `brand-navy-dark` | `#081422` | Deepest hero background |
| | `brand-navy` | `#0F2942` | Primary text, structural headers, dark UI |
| | `brand-navy-slate` | `#1E3A5F` | Secondary dark text, subtle borders |
| | `brand-navy-muted` | `#334155` | Body text, description labels |
| Legal Crimson | `brand-crimson` | `#B91C1C` | Seal, eyebrows on light surfaces, active and verified badges, caution tags |
| | `brand-crimson-dark` | `#881337` | Deep velvet seal tone |
| | `brand-crimson-light` / `brand-crimson-line` | `#FEF2F2` / `#FECACA` | Tinted chip background / chip border at 60 % |
| Tactical Teal | `brand-teal` | `#0D9488` | Icons, glows, focus accents, large display text. **Never** a text colour or a background behind text (3.74:1 with white) |
| | `brand-teal-dark` | `#0F766E` | Action fill (white label 5.47:1) and link text |
| | `brand-teal-deep` | `#115E59` | Action hover and pressed (7.58:1) |
| | `brand-teal-light` / `brand-teal-line` | `#F0FDFA` / `#99F6E4` | Success chips and hover tints / chip border at 60 % |
| Neutrals | `canvas-light` | `#F4F6FA` | Cool off-white canvas for light sections (glass needs a non-white backdrop) |
| | `surface-glass-light`, `border-glass-light`, `border-subtle-light` | `rgba(255,255,255,.72)`, `rgba(255,255,255,.85)`, `rgba(15,41,66,.06)` | Glass surfaces and hairlines |

Rules:
- Crimson on navy is 2.85:1, so on dark surfaces crimson is a fill behind white text (`ui.type.eyebrowOnDark`), never a text colour.
- The requested "solid `#0D9488` button with white text" fails AA, so the primary action uses `brand-teal-dark` at rest and `brand-teal-deep` on hover. `brand-teal` stays the visible accent in glows, icons and the action glow shadow.
- Legacy names (`navy-900`, `seal`, `teal-700`, `teal-800`, `teal-50`, `teal-brand`, `text`, `text-secondary`) hold the same values as the matching brand tokens, so existing components already share the palette.

Utilities (`src/styles/design-system.css`, defined with `@utility` so variants work):

| Utility | Spec |
|---|---|
| `glass-card-light` | `rgba(255,255,255,.72)`, `blur(16px) saturate(140%)`, 1 px `rgba(255,255,255,.9)` border, 1 px `rgba(15,41,66,.05)` ring, shadow `0 12px 32px -10px rgba(15,41,66,.08), 0 4px 12px -4px rgba(15,41,66,.04)` |
| `glass-card-dark` | `rgba(15,41,66,.45)`, `blur(20px) saturate(120%)`, 1 px `rgba(255,255,255,.08)` border, shadow `0 20px 40px -12px rgba(0,0,0,.4)` |
| `bg-glow-teal` / `bg-glow-crimson` / `bg-glow-ambient` | Radial glows at 8 % teal (top right) and 7 % crimson (bottom right); `ambient` layers both. Background-image only, so they stack on any `bg-*` colour |
| `badge-crimson` / `badge-teal` / `badge-glass` | Colour only; `<Badge tone>` adds the shape. Teal badge text is `brand-teal-dark` (5.25:1) |

Both glass utilities turn near-opaque when `backdrop-filter` is unsupported or the visitor sets `prefers-reduced-transparency: reduce`. Backdrop blur costs GPU time on entry-level Android phones: use it on a few cards per screen, not on long lists.

TypeScript mirror: `src/styles/tokens.ts` exports the hex values (`brand`, `neutral`), the glass and glow specs, the font stacks and the shared class recipes (`ui.type`, `ui.badge`, `ui.button`, `ui.surface`). `tests/unit/design-tokens.test.ts` fails if a hex drifts from `globals.css` or a recipe's text pair drops below 4.5:1.

## 2. Typography

| Role | Family | Weights | Loading |
|---|---|---|---|
| Display / headings / text inside SVG art | **Fraunces** (variable; replaced Noto Serif on 2026-12-24, docs/plans/HOME-REDESIGN-2026-12.md) | `wght` + `opsz` axes; H1/H2 at 500, H3 at 600. SOFT and WONK stay at 0 (not requested) | `next/font/google`, `subsets: ['latin']`, `axes: ['opsz']`, `display: 'swap'`, variable `--font-fraunces`, `preload: true` |
| Body / UI / forms | **Plus Jakarta Sans** (variable; replaced Geist on 2026-12-26, §1.4) | Full weight axis; design uses 400, 500, 600 | `next/font/google`, `subsets: ['latin']`, `display: 'swap'`, variable `--font-jakarta`, `preload: true`. Fallback chain: Inter, system UI |
| Figures: stamp duty, fees, face values, badge metrics | **JetBrains Mono** (variable, added 2026-12-26) | Full weight axis; used with `tabular-nums` (`ui.type.figure`) | `next/font/google`, `subsets: ['latin']`, variable `--font-jetbrains-mono`, **`preload: false`** (outside the preload budget; fetched when a page renders `font-mono`). Fallback chain: SFMono-Regular, Menlo, Consolas |
| Phase 2 Telugu | **Noto Serif Telugu / Noto Sans Telugu** | 400, 600 | Loaded only under `/te`, as the Telugu faces in the same fallback chains |

Only the `latin` subset of the two preloaded families is preloaded: 2 WOFF2 files, 92.2 KB in total (Fraunces 65.6 KB + Plus Jakarta Sans 26.6 KB, measured 2026-12-26), within the docs/06 §6 font budget (≤ 120 KB, asserted per page by `scripts/check-budgets.mjs`). JetBrains Mono is never preloaded. `latin-ext` (which holds ₹ U+20B9) and the other subsets are not preloaded; the browser fetches them on demand through `unicode-range` when a page contains those characters. `next/font/google` accepts only discrete weights or the whole variable axis, not a range such as `600 800`, so each family loads its full axis. Source of truth: `src/app/fonts.ts`.

Fraunces is a high-contrast "old style" display serif whose optical-size axis sharpens the contrast as the size grows, so the large headings read with heritage and authority; Plus Jakarta Sans is an open geometric sans for UI and running text; JetBrains Mono gives fees and face values fixed-width digits. None covers Telugu, so Phase 2 adds the Noto Telugu families. All three are OFL and self-hosted by `next/font`, which keeps the CSP `font-src 'self'`.

Fluid scale (rem at a 16 px root; body never below 16 px, because many users have low-end screens):

| Token | Size | Line height | Use |
|---|---|---|---|
| `display` | `clamp(2.75rem, 1rem + 6vw, 6.5rem)` (44 → ~96 px at 1440, max 104 px) | 1.0, tracking -0.035em | The home hero H1 (Phase 1 of the home redesign) |
| `h1` | `clamp(2rem, 1.2rem + 2.8vw, 3.75rem)` (32 → 60 px) | 1.05, tracking -0.03em | Page titles (Fraunces 500) |
| `h2` | `clamp(1.75rem, 1.2rem + 1.8vw, 2.75rem)` (28 → 44 px) | 1.1, tracking -0.025em | Section headings on every page, including the home `H2` class (Fraunces 500). Headings inside a panel use the previous 24 → 32 px size (`SectionHeading size="panel"`) |
| `h3` | `1.375rem` | 1.25 | Cards, groups (Fraunces 600) |
| `body-lg` | `1.125rem` | 1.6 | Lead paragraphs |
| `body` | `1rem` | 1.6 | Default |
| `small` | `0.875rem` | 1.5 | Hints, non-affiliation strip (minimum size) |

Rules: one H1 per page. Headings never skip a level.
- Serif (Fraunces) is for headings of 20 px and up. Smaller headings and labels use Plus Jakarta Sans semibold.
- Labels above headings (eyebrows), footer column headings and fact labels use one style: `EYEBROW` (12 px, semibold, uppercase, `tracking-widest`), teal-700 on light surfaces and teal-300 on navy.
- Spacing: 16 px between a heading and its first paragraph (`gap-4`) on interior pages.
- Tracking lives in the `h1`/`h2` tokens (`--text-*--letter-spacing`), so components don't add their own. Line length 60–75 characters (`max-w-prose`).

## 3. Logo, favicon and imagery

- **Assets required from the owner, as vector SVG**: (a) full lockup: crimson double-ring seal with the white pillar and scales, the `TELANGANA eNOTARY` navy slab wordmark, and the teal underline bar; (b) seal-only mark. They go in `public/brand/`.
- Clear space equals the width of the seal's outer ring on all sides. Minimum width: full lockup 140 px, seal 24 px.
- Header: full lockup at ≥ 360 px viewport width, seal plus a short wordmark below that.
- Favicon (`src/app/icon.svg`): a **simplified** seal (crimson disc, white scales, no inner ring text), because the double ring is unreadable at 16 px. Add `apple-icon.png` (180 px) and manifest icons 192/512 (maskable, 20 % safe zone).
- **Forbidden**: recolouring the seal gold or saffron, adding Ashoka Chakra or lion motifs, the Telangana state emblem or the Kakatiya arch, and placing the words "Government", "Official" or "Department" near the logo. These would breach the State Emblem of India (Prohibition of Improper Use) Act 2005 and the Emblems and Names Act 1950.
- Imagery: no stock photos of judges, police or government buildings. Use inline SVG icons from `components/ui/icons.tsx` (no icon library, zero JS) and subtle navy patterns. No hero raster image, so LCP is text. **No `next/image` and no runtime image optimisation** (`images.unoptimized`, Vercel Hobby budget). Any raster asset is exported pre-optimised (WebP, or PNG for the OG and apple icons) at its display size, with explicit `width`/`height`.
- OG image: static `opengraph-image.png` (1200×630, navy background, lockup, the tagline "Document preparation and service assistance · Sirpur Kagaznagar"). No phone number on it.

## 4. Layout blueprints

Breakpoints: `sm 480` · `md 768` · `lg 1024` · `xl 1280`. Container `max-w-[1200px]` with `px-4 md:px-6`. Spacing scale on a 4 px base. Section rhythm `py-12 md:py-20`.

### 4.1 Global chrome (every public page)

```text
┌──────────────────────────────────────────────────────────────────────┐
│ ⓘ Independent private service. Not a Government of Telangana website.│ ← NonAffiliationStrip (amber-50, amber-800, 14px, always visible, not dismissible)
├──────────────────────────────────────────────────────────────────────┤
│ [Seal] TELANGANA eNOTARY        Services  Documents  MeeSeva  NRI  ☰  │ ← Header (white, sticky, 64px). CTA "Start a request" (teal-700) at lg
├──────────────────────────────────────────────────────────────────────┤
│  …page…                                                              │
├──────────────────────────────────────────────────────────────────────┤
│ Footer (navy): services · documents · legal · grievance officer ·    │
│ office address · hours · full disclaimer · © Shree Krishna Non       │
│ Judicial Stamp                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

### 4.2 Homepage (order follows the layout proposal)

1. **Hero** (navy): H1 "Documents, stamp paper and notary support in Sirpur Kagaznagar". Sub-line "Guided help for citizens across Telangana and NRIs abroad". CTAs: `Explore services` (primary) and `Check MeeSeva documents` (secondary, outline in `teal-300`). Right panel "Quick actions": Stamp paper request · Book notarisation · Find an affidavit.
2. **Service grid**: the 8 cards in fixed order. 1 column below 480 px, 2 at `sm`, 3 at `md`, 4 at `lg`.
3. **How it works**: 5 steps (Choose service → Share details → We call you back → Visit office or pay by secure link → Collect your document).
4. **Trust facts**: verifiable facts only, such as stamp vendor licence number, office address, hours, and "Government charges shown separately". No testimonials, ratings or counts.
5. **NRI band**: "Living abroad?" with a link to `/nri-services`.
6. **Document finder teaser**: a search input that submits to `/documents?q=`.
7. **FAQ** (5 items, static).
8. **Disclaimer block** (static, docs/05 §2.1).

#### 4.2.1 Section joints: one approved transition (permanent sitewide rule, locked 2026-12)

There is exactly one section transition: `<SectionTransition />` (`src/components/ui/section-transition.tsx`, CSS in `src/styles/design-system.css`), the Light (`#F4F6FA`) to Dark (`#081422`) "reeded veil". It is a Server Component with pure CSS and no client JS. It has no variants and no props except `className`.

- **Rule: always use it** above ANY dark-background (`#081422`) section that is preceded by a light (`#F4F6FA`) section. On the home page that is "How it works" and the "All 9 Services" 3D capsule strip. On internal pages it is any dark section that follows a light one. The dark section below has no top border and a trimmed top padding, because the veil's dark half supplies that space.
- **Exclusion: never use it** above the global Footer or on a Dark to Light section exit.
- Every other joint is a clean, direct edge: a plain full-width colour change with balanced section padding. No band, no fade strip, no corner notch, no sub-pixel gap line.
- Retired for good: `glass-horizon`, `prism-slant`, `folio-curtain`, `feathered-horizon`. Do not restore them or add a new variant without owner sign-off. `tests/unit/home-hero.test.tsx` ("section transition: one locked Light -> Dark reeded veil") fails if any returns.

### 4.3 Service page `/services/[slug]`

```text
Breadcrumbs › H1 (title) › StatutoryNote (static sub-label, amber notice)
┌─────────────────────────────── lg: 2 columns (7/5) ───────────────────────────────┐
│ Description (Portable Text)           │  Sticky panel: Turnaround · Fee guidance   │
│ Required proofs (bring in person)     │  (Government charges | Service charge)     │
│ FAQs (accordion)                      │  [Start request] → scrolls to #request     │
├───────────────────────────────────────┴───────────────────────────────────────────┤
│ #request  Enquiry form (BCI gate first for advocate services)                      │
└────────────────────────────────────────────────────────────────────────────────────┘
Mobile: the panel stacks under H1. A bottom action bar ("Start request") appears after scrolling
past the panel and hides when the form is in view. Uses env(safe-area-inset-bottom), never covers form controls.
```

### 4.4 Catalogue `/documents`

Search input (label "Search 470+ document titles"). Kind tabs (Affidavits · Deeds · Agreements · NRI) as links. Results list with the category badge and a "Request this document" link that pre-selects the item in the related service form (`/services/affidavit?item=<id>#request`; the query is read client-side only, so the page stays static).

### 4.5 MeeSeva `/meeseva-checklist/[department]`

Department header, a service list, and per-service checklist cards. Each document row has a radio pair `I have it` / `Need help`. A progress line reads "5 of 7 documents answered" (`aria-live=polite`). Then `Continue to request`, which opens the MeeSeva form with the answers prefilled.

## 5. Component specs

| Component | Key rules |
|---|---|
| **Button** | Variants: `primary` (brand-teal-dark bg / white, action glow; hover brand-teal-deep), `secondary` (white bg, navy text, `border-control`), `on-dark` (transparent, teal-300 border/text), `link` (semibold teal-dark text, underline on hover, icon gap 4 px, 44 px hit area), `search` (compact teal-dark, navy on hover, navy-dark pressed). Classes come from `ui.button` in `src/styles/tokens.ts`. Min height 48 px, min width 44 px, `font-sans 600`. Loading state keeps the label and adds `aria-busy="true"` plus a spinner with `aria-hidden`. **Never `disabled` for validation**: submit stays enabled and validation shows an error summary |
| **Badge** | Tones: `neutral`, `notice`, `crimson` (active, verified), `teal` (success), `glass` (on canvas or imagery). 14 px minimum; the text carries the meaning |
| **Field** | Label above the input (never placeholder-only). Hint text uses `aria-describedby`. Error text has an icon and text, `aria-invalid="true"`, and `#B42318`. Input height 48 px, border `#64748B` 1 px, radius 6 px, 16 px font (prevents iOS zoom) |
| **PhoneField** | Country `<select>` (default `IN +91`; top: IN, AE, US, GB, SA, QA, KW, OM, AU, CA, SG), then a national-number input with `inputmode="tel"` and `autocomplete="tel-national"`. Live formatting with libphonenumber `AsYouType`. Stored as E.164. The error message names the expected format for the chosen country |
| **Radio / Checkbox** | Native inputs, styled. 24 px control inside a 44 px hit area. Grouped in `<fieldset><legend>` |
| **Stepper** (e-Bond form) | 5 steps matching the PDF flow: Purchase type → Applicant → Stamp details → Review → Submit. Steps are `<section>`s. A step change moves focus to the step heading. "Step 2 of 5" text, not colour alone. Back never loses data |
| **ConsentBlock** | Required checkbox "I have read the Privacy Notice and agree…" (with a link). Optional checkbox, unticked: "Send me updates on WhatsApp about this request". A plain-language "Why we ask" summary is placed before the checkboxes. Exact copy is in docs/05 §6 |
| **BciAcknowledgementGate** | Inline panel, not a modal (no focus trap). Shows the Rule 36 text with `I understand — continue` and `Go back` buttons. On accept, content renders and focus moves to its heading. Stored in `sessionStorage` only |
| **NonAffiliationStrip** | `role="note"`. Present on every public page. 14 px minimum |
| **StatutoryNote** | Amber notice: 4 px left border `#D97706`, `#FFFBEB` surface, `#92400E` text, info icon `aria-hidden`. Text comes from code only |
| **Alert** | `info` (navy-50), `notice` (amber), `error` (danger-surface), `success`. Errors use `role="alert"`, the others `role="status"` |
| **SubmitStatus** | `aria-live="polite"` region. Success view: large ref `TEN-…` with a Copy button, "What happens next" (3 bullets), office hours |
| **FallbackSummaryDialog** | Native `<dialog>` with `showModal()`. Initial focus on the heading. Read-only `<textarea>` with the summary, `Copy summary`, `Email it to us` (`mailto:support@…` with subject and body prefilled), `Close`. Esc closes it. Focus returns to the submit button |
| **CatalogueSearch** | `<input type="search">` with a visible label, debounced at 150 ms, results in a `<ul>`. Result count announced via `aria-live`. Diacritic- and case-insensitive. Synonyms map (rent→rental, POA→power of attorney, NOC→no objection) |
| **ServiceCard** | Whole card is one link (`<a>` wraps the title, and the description is not a separate tab stop). Inline SVG icon. Title in Noto Serif 600. A one-line statutory sub-label. "Paused" badge when inactive |
| **Accordion (FAQ)** | Native `<details><summary>`, which needs no JS |

## 6. Conversion UX rules

1. **Primary action per page is a callback request**, not a phone link. There is no floating WhatsApp button, because `wa.me` is forbidden. Its replacement is a "Request a call back" button that scrolls to the form.
2. **Minimal required fields**: name, phone and the service-specific essentials (docs/03 §5). Everything else is optional or asked on the call.
3. **Progressive disclosure**: NRI fields appear only after "I live outside India". Organisation fields appear only for the organisation purchase type.
4. **Explain each sensitive field inline** ("Why we ask: to call you back about this request"). This is DPDP notice and lifts completion.
5. **Transparent fees**: every fee line states who receives the money (Government / Operator / Advocate / Notary). No "starting at ₹0" hooks.
6. **No dark patterns** (CCPA Guidelines for Prevention and Regulation of Dark Patterns, 2023): no countdowns, fake scarcity, pre-ticked boxes, confirm-shaming or hidden costs.
7. **Success screen** shows the ref, the next step and hours. The customer also gets an email (if given) and an opt-in WhatsApp acknowledgement.
8. **Error recovery**: on any 5xx or timeout, the summary dialog opens. Field errors scroll to an error summary at the top of the form, which links to each field.
9. **Performance as UX**: no carousels, no auto-playing media, and Turnstile loads only when the form scrolls into view.

## 7. WCAG 2.1 AA checklist (definition of done for every page)

| SC | Requirement in this project | How verified |
|---|---|---|
| 1.1.1 | Decorative SVGs `aria-hidden`. The logo has `alt="Telangana eNotary"`. CAPTCHA alternative: the failure message offers the email path | axe + manual |
| 1.3.1 | Landmarks (`header`, `nav`, `main`, `footer`), fieldset/legend, lists for checklists, `th scope` in fee tables | axe |
| 1.3.5 | `autocomplete` on name (`name`), email (`email`), phone (`tel-national`), address (`street-address`, `postal-code`) | lint rule + review |
| 1.4.1 | Status and errors never conveyed by colour alone (icon and text) | manual |
| 1.4.3 / 1.4.11 | Token table in §1.2. Control borders `#64748B`. Focus ring 3 px `#0F766E` (`#2DD4BF` on navy) with a 2 px offset | automated contrast test of tokens + axe |
| 1.4.4 / 1.4.10 / 1.4.12 | 200 % zoom, reflow at 320 px, text-spacing override without loss | Playwright at 320 px + manual |
| 1.4.13 | No hover-only content. Tooltips are not used | review |
| 2.1.1 / 2.1.2 | Everything works by keyboard. No traps (the BCI gate is inline). The dialog closes with Esc | Playwright keyboard test |
| 2.4.1 | "Skip to main content" link as the first focusable element | e2e |
| 2.4.2 / 2.4.6 | Unique `<title>` per page (docs/06 templates). Descriptive headings | e2e snapshot |
| 2.4.3 / 2.4.7 | Logical focus order. Visible focus everywhere (`:focus-visible`) | manual |
| 2.5.3 | Visible label text is contained in the accessible name | axe |
| 3.1.1 / 3.1.2 | `<html lang="en">`. Telugu snippets carry `lang="te"` | e2e |
| 3.2.2 | No auto-submit. Changing the country select does not move focus | manual |
| 3.3.1 / 3.3.3 | Text errors with fix instructions. Error summary linked to fields | e2e |
| 3.3.2 | Labels and hints. Required fields marked with "(required)" text, not only `*` | review |
| 3.3.4 | Review step before submit on the e-Bond and notice forms. Submission is reversible by contacting us (stated) | e2e |
| 4.1.2 | Native controls first. Custom widgets carry correct roles and states | axe |
| 4.1.3 | Submit status, search counts and checklist progress via `aria-live` | e2e |
| (2.2 extra) | Target size ≥ 44×44 (exceeds 2.5.8) | Visual review |

Automated gate: `@axe-core/playwright` runs on every route in the sitemap with zero violations at `serious` or `critical`. A manual screen-reader pass (NVDA + Chrome, TalkBack + Chrome Android) happens on Day 13 of the plan.
