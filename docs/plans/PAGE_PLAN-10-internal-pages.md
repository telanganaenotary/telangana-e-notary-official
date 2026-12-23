# PAGE_PLAN-10: Internal pages (design, layout and UX pass)

Status: implemented. Scope: every public page except `/` (the home page is final and unchanged).
Copy is final: no text was rewritten. Where a page needed a label it did not have, an existing
dictionary string was reused; the only new string is the in-page navigation label
`common.onThisPage` ("On this page").

## 1. Audit of the previous internal pages (evidence: `docs/plans/screens/10-internal/before/`)

| Finding | Where |
|---|---|
| Every page was the same stack: breadcrumbs, H1, then H2 blocks on white. None of the home page's visual language (seal rule, editorial H2, rounded paper cards, art, navy band, dual-tone icons) carried over | all |
| The enquiry form ran the full 1,200 px container width: 1,150 px wide inputs, no frame, and no context next to it | `/services/*` |
| The fee table had three columns in a 400 px panel (320 px on phones): "Shared when we call you back" wrapped to 3 lines in each row | `/services/*` |
| The service art from the home cards was not used anywhere else | `/services`, `/services/*` |
| No mobile action bar, although docs/02 §4.3 specifies one | `/services/*` |
| Very long single-column lists: NRI page 41,224 px at 390 px (133 titles, one per row), Revenue checklist 20,055 px | `/nri-services`, `/meeseva-checklist/*` |
| Long documents had no in-page navigation | `/legal/*`, `/legality`, `/meeseva-checklist/*` |
| Kind pages could not switch kind, category pages could not reach sibling categories | `/documents/*` |
| The reading-progress bar existed but was not mounted | long pages |

## 2. System (shared by every internal page)

- `PageHero` (`src/components/layout/page-hero.tsx`): a ruled "pleading paper" band (`bg-surface-alt`,
  faint 32 px rules, SD-1 double margin from `lg`, SD-3 guilloche edge), breadcrumbs, the 2 × 40 px
  seal rule, H1, lead, an action row and an optional right column (art, search, notes).
- `SectionHeading`: seal rule plus the home H2 scale. `OnThisPage`: sticky numbered rail from `lg`,
  a native `<details>` disclosure below `lg` (zero JS).
- Cards use the home language: `rounded-2xl`/`rounded-3xl`, `border-navy-900/10`, `shadow-card`,
  teal hover border, `motion-safe` 2–4 px lift, dual-tone icons, SD-8 serial numerals.
- At most one full-bleed navy section per page (NRI "Signing a document abroad"). Navy cards
  (contact call-back) are cards, not sections.
- Motion: `reveal` / `reveal-stagger` below the fold only; nothing above the fold animates.

## 3. Pages

| Route | New layout |
|---|---|
| `/services` | Hero with a "From online enquiry to your door" step card (home copy), 9 art cards (3/2/1 columns), then document-library and MeeSeva cross-links |
| `/services/[slug]` | Hero with the service art; margin notes; 7/5 body (description, numbered proofs ledger, FAQ cards beside a fee memo with the call-back CTA, sticky on tall screens); request band: steps and support hours beside a framed form card (max ≈ 760 px wide); CSS-only mobile action bar that hides when the form is in view |
| `/documents` | Search as a command-bar card in the hero; four kind panels, each with its categories as direct links |
| `/documents/[kind]` | Kind switcher and a kind-scoped search in the hero; numbered category cards |
| `/documents/[kind]/[category]` | 8/4 split: titles beside a sticky list of sibling categories; title cards with the request link as a button |
| `/meeseva-checklist` | Static note in the hero; department cards with dual-tone icons |
| `/meeseva-checklist/[department]` | Sticky services rail plus the continue CTA; each checklist is a card with a two-column document grid; links to the other departments |
| `/nri-services` | Call-back windows in the hero; navy "signing abroad" band; stamping and courier side by side; service tiles; titles grouped by kind in two columns |
| `/about` | Editorial ledger rows (serial, heading, text) and the facts as a ruled ledger |
| `/contact` | Navy call-back card in the hero; office, email and phone cards |
| `/legality`, `/legal/*` | Sticky numbered "On this page" rail, numbered sections, calm reading column (≤ 46 rem), reading progress |
| 404 | Hero band and arrow tiles |

## 4. Budgets and rules kept

No new client JS except the existing `CatalogueSearch` island now also on the four kind pages.
No new images; the service art is the existing static files (plain `<img>`, no `next/image`).
`ensureStatic` unchanged. Reduced motion and browsers without scroll-driven animations show the
finished layout; the mobile action bar exists only where `timeline-scope` is supported.

## 5. Verification

- typecheck, lint, check:forbidden (source and build), check:catalogue, vitest (1,440 tests), build
  (every public route static) and check:budgets pass. CSS is 21.1 KB gzip (budget 25 KB, docs/11 stop
  line 22 KB): the next pass should remove CSS rather than add it.
- `tests/e2e/home-mobile.spec.ts` (26 checks) passes, and no home page file changed.
- 320 px probe on 12 internal routes: no horizontal overflow, no tap target under 24 px outside the
  breadcrumbs. Mobile action bar: hidden on the first screen, shown after it, hidden once the form
  is in view.
- Screens: `docs/plans/screens/10-internal/before/`, `after/` and `clips/` (gitignored).
