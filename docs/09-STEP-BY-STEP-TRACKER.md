# 09 · Step-by-Step Build Tracker (Day 2 cleanup → production launch)

Snapshot of the repo when this tracker was written (commit `7e3b2cc`, Day 2): route groups `(site)` / `(studio)`, `global-not-found.tsx`, design tokens, fonts, layout chrome (`Header`, `Footer`, `NonAffiliationStrip`, `SkipLink`, `Container`, `SiteShell`, `MobileNav`), UI primitives (`Button`, `Field`/`TextInput`, `Alert`, icons), embedded Studio with the `coreService` schema and guards, `keys.ts`, `banned-words.ts`, catalogue `types.ts` + empty `categories.ts`, MeeSeva department IDs, `site.ts`, `common.ts`, placeholder `home.ts`, unknown-param redirects, `check-forbidden.mjs`, `check-budgets.mjs` and CI. **Not present yet:** `vitest.config.ts`, `playwright.config.ts`, `tests/`, a git remote, `.env.local`.

## Phase summary

| # | Phase | `[CODE]` | `[MANUAL-SETUP]` | Target day |
|---|---|---|---|---|
| 1 | Day 2 decisions, test harness, long-lead kickoffs | 8 | 2 | Day 1 |
| 2 | Static data: stamp, catalogue, MeeSeva, checker | 23 | 1 | Day 1 |
| 3 | Legal and page copy | 18 | 0 | Day 2 |
| 4 | Service content: Sanity read client, fallback, ISR, revalidate | 19 | 4 | Day 2 |
| 5 | Enquiry domain: schemas, sanitisers, ports | 32 | 0 | Day 3 |
| 6 | Adapters and container | 21 | 2 | Day 3 |
| 7 | API routes | 5 | 3 | Day 3 |
| 8 | UI components | 53 | 0 | Day 4 |
| 9 | SEO helpers, views and pages | 40 | 5 | Day 4–5 |
| 10 | E2E, QA, legal freeze, launch, handover | 19 | 15 | Day 5 |
| | **Total** | **238** | **32** | |

The 5-day cadence holds only if the catalogue and MeeSeva data entry (T2.6–T2.20) is typed quickly or done in parallel by someone else. Meta approval, Razorpay KYC and the counsel review run on other people's clocks. If they are late, the docs/08 fallbacks apply: two admin email inboxes instead of WhatsApp, and counter UPI instead of Razorpay.

## How to use this tracker

- **Typecheck gate.** `npm run typecheck` must pass after **every** subtask. Each subtask's `Verify` line is the extra, subtask-specific check.
- **One file per `[CODE]` subtask.** The only pairs are a source file plus its direct unit or contract test. When a file appears in several subtasks (`schema.ts`, `container.ts`, `package.json`, `ci.yml`), each subtask makes only the change it describes.
- **Before any Next.js code**, read the matching guide in `node_modules/next/dist/docs/` (AGENTS.md). Key topics: `use cache` / `cacheTag` / `cacheLife`, `after()`, `revalidateTag` (2 arguments), `generateStaticParams`, metadata routes.
- **Commit after each Task** (the `T<phase>.<letter>` groups), not after each subtask.
- **New paths** that are not in `structure.md` §1 are marked *(new path)*. They follow the same boundaries.
- **1-file prompt template:** "Implement `<path>` per subtask `<ID>` in docs/09. Change no other file. Run `<Verify>` and `npm run typecheck`."

---

## Phase 1 · Day 2 decisions, test harness, long-lead kickoffs (Day 1)

### T1.A · Record the Day 2 decisions

- [ ] **T1.1** `[CODE]` `scripts/check-forbidden.mjs`
  - Purpose: In the `superlative-copy` rule, replace the bare word `official` with the government-impersonation phrases: `official website` unless it is followed by `(opens the Government site)`, `official portal`, `official partner`, `official notary`, `official stamp`, and keep `govt approved`. Other words in the rule stay.
  - Connects: scans `src/content/**` and `src/data/services-fallback.ts`. Must mirror `src/lib/domain/services/banned-words.ts` (T1.2).
  - Verify: `npm run check:forbidden`
- [ ] **T1.2** `[CODE]` `src/lib/domain/services/banned-words.ts`
  - Purpose: Apply the same phrase list to `BANNED` (keep `leading`, `specialist`, `assured result`, `free consultation`). Update the header comment so it says the two lists mirror each other.
  - Connects: `findBannedWord()` is used by `src/sanity/schemaTypes/core-service.ts` (Studio validation).
  - Verify: `npm run lint`
- [ ] **T1.3** `[CODE]` `src/content/en/common.ts`
  - Purpose: Restore paragraph 2 of the footer disclaimer verbatim from docs/05 §2.1 (between the current two paragraphs) and delete the "held back" comment.
  - Connects: `CommonDictionary.footer.disclaimer` (`src/lib/i18n/types.ts`), rendered by `src/components/layout/footer.tsx`. Passes now because "official channels" is no longer banned.
  - Verify: `npm run check:forbidden`
- [ ] **T1.4** `[CODE]` `docs/02-DESIGN-SYSTEM.md`
  - Purpose: §2 Typography: both families preload `subsets: ['latin']` with the full variable weight axis (68.4 KB preloaded). `latin-ext` and `devanagari` load on demand via `unicode-range`. Matches `src/app/fonts.ts`.
  - Connects: `src/app/fonts.ts`, docs/06 §6 font budget (≤ 120 KB).
  - Verify: `git diff --stat -- docs/02-DESIGN-SYSTEM.md`
- [ ] **T1.5** `[CODE]` `.kiro/steering/tech.md`
  - Purpose: §6 forbidden-patterns table: change the banned-words row to the narrowed phrase list from T1.1, so steering, script and Studio validation agree.
  - Connects: T1.1, T1.2.
  - Verify: `git diff --stat -- .kiro/steering/tech.md`
- [ ] **T1.6** `[CODE]` `docs/01-ARCHITECTURE.md`
  - Purpose: §10 Residual risks: add "Mixed-case URLs (e.g. `/Services/Affidavit`) are not normalised. `experimental.caseSensitiveRoutes` is deliberately not enabled. Accepted as low risk for Phase 1."
  - Connects: `next.config.ts` (unchanged).
  - Verify: `git diff --stat -- docs/01-ARCHITECTURE.md`

### T1.B · Unit-test harness

- [ ] **T1.7** `[CODE]` `vitest.config.ts`
  - Purpose: Node environment. `resolve.alias`: `@` → `./src`, and `server-only` → the absolute path of `node_modules/server-only/empty.js` (its `exports` map hides that file, and the default export throws outside React Server). `test.include`: `tests/unit/**/*.test.{ts,tsx}`, `tests/contract/**/*.test.ts`, `scripts/check-catalogue.ts`.
  - Connects: `npm run test` (`vitest run --passWithNoTests`), CI "Unit tests" step.
  - Verify: `npm run test`
- [ ] **T1.8** `[CODE]` `tests/unit/banned-words.test.ts`
  - Purpose: `findBannedWord()` cases: "official channels" → null; "official website" → match; "official website (opens the Government site)" → null; "Official Portal", "govt approved", "Govt. approved", "100%" and "best" → match.
  - Connects: `@/lib/domain/services/banned-words`.
  - Verify: `npx vitest run tests/unit/banned-words.test.ts`

### T1.C · Long-lead kickoffs (start today, they finish later)

- [ ] **T1.9** `[MANUAL-SETUP]` Meta Business Suite (owner)
  - Purpose: Start business verification for "Shree Krishna Non Judicial Stamp". Buy or choose the dedicated WhatsApp sender number (not the owner's personal number). Templates are submitted in T7.8 once the WABA exists.
  - Connects: docs/04 §8.1, T7.8, T10.21.
  - Verify: Meta Business Suite → Security Centre shows verification "In review" or "Verified".
- [ ] **T1.10** `[MANUAL-SETUP]` Counsel slot and owner decisions (email)
  - Purpose: Book the counsel review for the morning of Day 5. Ask the owner for: business phone number, stamp-vendor licence number, PIN code, grievance officer, GSTIN (if any), the Police department split (docs/03 §7), advocate/notary consents, logo SVG, written acceptance of the Hobby caveat, and the archive mailbox.
  - Connects: T3.17 (`site.ts`), T10.16 (counsel), T9.45 (logo).
  - Verify: Counsel date confirmed in writing; owner answers received by email.

---

## Phase 2 · Static data: stamp, catalogue, MeeSeva, checker (Day 1)

### T2.A · Stamp portal values

- [ ] **T2.1** `[MANUAL-SETUP]` `registration.telangana.gov.in` vendor screen "Sale of Stamps (New Changes)" (owner)
  - Purpose: Screenshot the Category, Denomination, Relation and Gender dropdowns so their values can be copied verbatim.
  - Connects: T2.2–T2.4, docs/03 §8.
  - Verify: Screenshots shared with the developer; every value appears in T2.2–T2.4.
- [ ] **T2.2** `[CODE]` `src/data/stamp/categories.ts`
  - Purpose: `STAMP_CATEGORIES` (`{ id, label }`, labels verbatim) and the `STAMP_CATEGORY_IDS` tuple.
  - Connects: imported by `EBondDetails.stamp.category` (T5.13) and the e-Bond stamp step (T8.42).
  - Verify: `npm run lint`
- [ ] **T2.3** `[CODE]` `src/data/stamp/denominations.ts`
  - Purpose: `DENOMINATIONS` (`{ id: 'inr-100', faceValueInr: 100, label }`), `DENOMINATION_IDS` tuple, and `stampValueInr(id, quantity)` (face value, no mark-up, docs/05 §4).
  - Connects: T5.13, T8.42, T8.43.
  - Verify: `npm run lint`
- [ ] **T2.4** `[CODE]` `src/data/stamp/relations.ts`
  - Purpose: `RELATIONS` (`son_of`, `daughter_of`, `wife_of`, `husband_of`, `care_of` with portal labels S/o, D/o, W/o, H/o, C/o) and `GENDERS` (portal labels for male/female/other).
  - Connects: T5.13, T8.41.
  - Verify: `npm run lint`

### T2.B · Document catalogue (source PDFs are in the workspace root)

- [ ] **T2.5** `[CODE]` `src/data/catalogue/categories.ts`
  - Purpose: Fill `CATALOGUE_CATEGORIES` with all 30 categories (14 affidavit, 5 deed, 10 agreement, 1 NRI): `id`, `kind`, `slug`, `title`, original 40–80-word `intro`, `order`.
  - Connects: `categorySlugsByKind()` feeds `src/lib/seo/unknown-param-redirects.ts` → `next.config.ts` redirects, and later `generateStaticParams` (T9.34).
  - Verify: `npm run build`
- [ ] **T2.6** `[CODE]` `src/data/catalogue/affidavits.ts`
  - Purpose: `AFFIDAVIT_ITEMS` (≥ 300) across the 14 categories from `India_and_NRI_Affidavit_Master_Catalogue.pdf`. Permanent IDs `aff-<cat>-<slug>`. Source qualifiers go verbatim into `caveat`.
  - Connects: `./types` (`CatalogueItem`), category IDs from T2.5.
  - Verify: `npm run lint`
- [ ] **T2.7** `[CODE]` `src/data/catalogue/deeds.ts`
  - Purpose: `DEED_ITEMS` for §1 A–E of `Complete_Deed_and_Agreement_Name_List_India.pdf`. Re-key POA item #1 from the PDF. Wills and Codicils are drafting-only, with the counsel-pending note about stamp duty and optional registration.
  - Connects: `./types`, T2.5.
  - Verify: `npm run lint`
- [ ] **T2.8** `[CODE]` `src/data/catalogue/agreements.ts`
  - Purpose: `AGREEMENT_ITEMS` for §2 A–J. Re-key Rental #13, Business #14 and Employment #18. Deeds plus agreements ≥ 150.
  - Connects: `./types`, T2.5.
  - Verify: `npm run lint`
- [ ] **T2.9** `[CODE]` `src/data/catalogue/nri.ts`
  - Purpose: `NRI_ITEMS`, exactly 20 titles from §3.
  - Connects: `./types`, T2.5.
  - Verify: `npm run lint`
- [ ] **T2.10** `[CODE]` `src/data/catalogue/index.ts`
  - Purpose: `ALL_CATALOGUE_ITEMS`, `CATALOGUE_ITEM_IDS` (Set), `itemsByCategoryId()`, `getCategoryBySlug(kind, slug)`, `getItem(id)`, `kindOfItem(id)`.
  - Connects: T2.5–T2.9. Used by the checker (T2.22), `CatalogueIdSchema` (T5.12), views (T9.31–T9.33).
  - Verify: `npm run lint`

### T2.C · MeeSeva directory (source: `Telangana_MeeSeva_Services_and_Document_Checklist.pdf`)

- [ ] **T2.11** `[CODE]` `src/data/meeseva/types.ts`
  - Purpose: `MeeSevaDepartment`, `MeeSevaService`, `ChecklistItem` (docs/03 §7) and `MEESEVA_REVIEWED_ON = '2026-12-14'`.
  - Connects: type-imports `MeeSevaDepartmentId` from `./departments`.
  - Verify: `npm run lint`
- [ ] **T2.12** `[CODE]` `src/data/meeseva/services/revenue.ts`
  - Purpose: `REVENUE_SERVICES` (§2): Income, Caste, Integrated, Residence, Family Member, EWS, OBC-NCL, Late Birth/Death, Mutation/ROR/Passbook, Pahani correction, NALA, EC, Certified copy. Checklist IDs `rev-<service>-<item>`, `identityDocument` flags set.
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.13** `[CODE]` `src/data/meeseva/services/civil-supplies.ts`
  - Purpose: `CIVIL_SUPPLIES_SERVICES` (§3).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.14** `[CODE]` `src/data/meeseva/services/municipal-administration.ts`
  - Purpose: `MUNICIPAL_SERVICES` (§4).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.15** `[CODE]` `src/data/meeseva/services/registration-stamps.ts`
  - Purpose: `REGISTRATION_STAMPS_SERVICES` (§5).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.16** `[CODE]` `src/data/meeseva/services/election.ts`
  - Purpose: `ELECTION_SERVICES` (§6).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.17** `[CODE]` `src/data/meeseva/services/education-employment.ts`
  - Purpose: `EDUCATION_EMPLOYMENT_SERVICES` (§7).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.18** `[CODE]` `src/data/meeseva/services/utilities.ts`
  - Purpose: `UTILITIES_SERVICES` (§8).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.19** `[CODE]` `src/data/meeseva/services/police.ts`
  - Purpose: `POLICE_SERVICES` (§9, police part; split confirmed in T1.10).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.20** `[CODE]` `src/data/meeseva/services/labour-industries-other.ts`
  - Purpose: `LABOUR_INDUSTRIES_OTHER_SERVICES` (§9, rest).
  - Connects: `../types`.
  - Verify: `npm run lint`
- [ ] **T2.21** `[CODE]` `src/data/meeseva/departments.ts`
  - Purpose: Add `MEESEVA_DEPARTMENTS` (title, `slug === id`, intro, order, services from T2.12–T2.20) and `getDepartment(id)`. `MEESEVA_DEPARTMENT_IDS` stays unchanged.
  - Connects: `./types`, `./services/*`. IDs already feed the redirects; data feeds T5.15, T8.48, T9.37.
  - Verify: `npm run lint`

### T2.D · Catalogue checker

- [ ] **T2.22** `[CODE]` `scripts/check-catalogue.ts`
  - Purpose: Vitest-run assertions (Vitest resolves `@/` and extensionless imports like the app): 30 categories (14/5/10/1), every category non-empty, affidavits ≥ 300, deeds + agreements ≥ 150, NRI = 20, unique permanent IDs with the `<kind>-<cat>-<slug>` format, slug format, intros 40–80 words; 9 MeeSeva departments, unique checklist IDs, no empty service; unique stamp IDs.
  - Connects: `@/data/catalogue`, `@/data/meeseva/departments`, `@/data/stamp/*`. Included by `vitest.config.ts` (T1.7).
  - Verify: `npx vitest run scripts/check-catalogue.ts`
- [ ] **T2.23** `[CODE]` `package.json`
  - Purpose: Add `"check:catalogue": "vitest run scripts/check-catalogue.ts"`.
  - Connects: T2.22, tech.md §7 quality gates.
  - Verify: `npm run check:catalogue`
- [ ] **T2.24** `[CODE]` `.github/workflows/ci.yml`
  - Purpose: Add a "Catalogue" step (`npm run check:catalogue`) after "Forbidden patterns (source)".
  - Connects: T2.23.
  - Verify: `npm run check:catalogue`

---

## Phase 3 · Legal and page copy (Day 2)

- [ ] **T3.1** `[CODE]` `src/lib/i18n/types.ts`
  - Purpose: Add `LegalSection`, `LegalDocument` (`version`, `title`, `metaDescription`, `updatedOn`, `sections`), `HomeDictionary`, `AboutDictionary`, `ContactDictionary`, `NriDictionary`, `ServicesStaticDictionary` (per-`ServiceKey` sub-label and statutory note, BCI gate text, e-Bond declaration, fee note, proofs reminder, services index intro), `MeeSevaDictionary`, `DocumentsDictionary`.
  - Connects: `@/lib/domain/services/keys`. Satisfied by T3.3–T3.16.
  - Verify: `npm run lint`
- [ ] **T3.2** `[CODE]` `src/lib/i18n/locales.ts`
  - Purpose: `LOCALES = ['en'] as const`, `Locale`, `DEFAULT_LOCALE`, `INTL_LOCALE` (`en` → `en-IN`), `TIME_ZONE = 'Asia/Kolkata'`.
  - Connects: views (`lang` prop), `Intl` formatting in components.
  - Verify: `npm run lint`
- [ ] **T3.3** `[CODE]` `src/content/en/legal/versions.ts`
  - Purpose: `PRIVACY_POLICY_VERSION = '2026-12-31'`, `TERMS_VERSION`, `DISCLAIMER_VERSION`, `REFUND_POLICY_VERSION`, `SERVICE_DELIVERY_VERSION`, `GRIEVANCE_VERSION`.
  - Connects: legal pages (T3.4–T3.9), `Consent.policyVersion` (T5.12).
  - Verify: `npm run lint`
- [ ] **T3.4** `[CODE]` `src/content/en/legal/disclaimer.ts`
  - Purpose: Full disclaimer (docs/05 §2.1 and §9) `satisfies LegalDocument`.
  - Connects: `./versions`, `@/data/site`, `@/lib/i18n/types`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.5** `[CODE]` `src/content/en/legal/privacy.ts`
  - Purpose: Privacy Notice with every section required by docs/05 §6.8 (inventory §6.1, processors incl. Google GA4, erasure §6.4, retention §6.5, breach §6.7).
  - Connects: `./versions`, `@/data/site`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.6** `[CODE]` `src/content/en/legal/terms.ts`
  - Purpose: Terms of use.
  - Connects: `./versions`, `@/data/site`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.7** `[CODE]` `src/content/en/legal/refund.ts`
  - Purpose: Refund and cancellation policy (docs/05 §7, Razorpay KYC §8).
  - Connects: `./versions`, `@/data/site`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.8** `[CODE]` `src/content/en/legal/service-delivery.ts`
  - Purpose: Service delivery policy (in-person collection, no shipping of stamp paper, timelines).
  - Connects: `./versions`, `@/data/site`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.9** `[CODE]` `src/content/en/legal/grievance.ts`
  - Purpose: Grievance redressal (officer name from T1.10, `SITE.email.grievance`, response times per docs/05 §7).
  - Connects: `./versions`, `@/data/site`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.10** `[CODE]` `src/content/en/services-static.ts`
  - Purpose: Per-service statutory sub-label and note (docs/05 §2.3), BCI gate text (§2.4), e-Bond declaration (§2.5), fee display note (§2.6), "Bring originals to the office. Do not send copies online.", `/services` intro.
  - Connects: `ServicesStaticDictionary`. Used by `StatutoryNote` (T8.14), `BciAcknowledgementGate` (T8.16), `FeeGuidance` (T8.20).
  - Verify: `npm run check:forbidden`
- [ ] **T3.11** `[CODE]` `src/content/en/home.ts`
  - Purpose: Full home copy per docs/02 §4.2. **Keep the `placeholder` key** until T9.24, because `src/app/(site)/page.tsx` still reads it.
  - Connects: `HomeDictionary`, later `src/views/home.tsx` (T9.22).
  - Verify: `npm run check:forbidden`
- [ ] **T3.12** `[CODE]` `src/content/en/about.ts`
  - Purpose: About page copy (independent private business, licensed stamp vendor, no government affiliation).
  - Connects: `AboutDictionary`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.13** `[CODE]` `src/content/en/contact.ts`
  - Purpose: Contact page copy (address, hours, emails; phone only via `BUSINESS_PHONE_E164` once declared).
  - Connects: `ContactDictionary`, `@/data/site`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.14** `[CODE]` `src/content/en/nri.ts`
  - Purpose: NRI hub copy (affidavits, POA, consular/apostille guidance, time-zone call-backs).
  - Connects: `NriDictionary`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.15** `[CODE]` `src/content/en/meeseva.ts`
  - Purpose: MeeSeva index and department copy, the static "Requirements can change…" note (docs/03 §7), "Checklist last reviewed {date}" label, checklist UI labels.
  - Connects: `MeeSevaDictionary`, `MEESEVA_REVIEWED_ON`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.16** `[CODE]` `src/content/en/documents.ts`
  - Purpose: `/documents` hub, kind index and category hub copy, search labels, "Request this document" label, caveat label.
  - Connects: `DocumentsDictionary`.
  - Verify: `npm run check:forbidden`
- [ ] **T3.17** `[CODE]` `src/data/site.ts`
  - Purpose: Add the owner-confirmed PIN code, licence number, grievance officer, GSTIN (if any) and, when provided, `export const BUSINESS_PHONE_E164 = '+91…';` as a plain literal (tech.md §6).
  - Connects: T1.10 answers. Read by footer, contact, legal copy, JSON-LD (T9.3).
  - Verify: `npm run check:forbidden`
- [ ] **T3.18** `[CODE]` `src/lib/i18n/get-dictionary.ts`
  - Purpose: `getDictionary(lang: Locale)` returning the `en` bundles (common, home, about, contact, nri, meeseva, documents, servicesStatic, legal).
  - Connects: `./locales`, every `src/content/en/*` file.
  - Verify: `npm run lint`

---

## Phase 4 · Service content: Sanity read client, fallback, ISR, revalidate (Day 2)

### T4.A · Shared server utilities

- [ ] **T4.1** `[CODE]` `src/lib/logger.ts` + `tests/unit/logger.test.ts`
  - Purpose: `logger.event(name, fields)` keeps only `ref, service, state, channel, outcome, code, reason, ms, degraded, attempt, tag, kind`; caps value length; replaces phone-pattern matches with `[redacted]`; writes with `console.warn` / `console.error` only (`console.log` is forbidden).
  - Connects: docs/04 §10.1. Used by every adapter and route.
  - Verify: `npx vitest run tests/unit/logger.test.ts`
- [ ] **T4.2** `[CODE]` `src/lib/env/public.ts`
  - Purpose: `siteUrl` (default `http://localhost:3000`), `turnstileSiteKey` (Cloudflare test key default), `gaMeasurementId` (optional). Write `process.env.NEXT_PUBLIC_*` out in full so Next inlines them. Sanity IDs stay in `src/sanity/env.ts`.
  - Connects: forms, analytics, SEO helpers.
  - Verify: `npm run check:forbidden`
- [ ] **T4.3** `[CODE]` `src/lib/env/server.ts` + `tests/unit/env-server.test.ts`
  - Purpose: `import 'server-only'`. Memoised `getServerEnv()` validates tech.md §5 with Zod. In production (`VERCEL_ENV === 'production'`) every **P** variable is required, with one exception from the docs/08 "if late" fallback: the WhatsApp variables may be absent when `ADMIN_ALERT_EMAIL` lists 2 or more addresses. Development exposes which adapters fall back. Production also asserts that `BUSINESS_PHONE_E164` differs from `WHATSAPP_ADMIN_RECIPIENT`.
  - Connects: `zod`, `@/data/site`. Read only by `src/lib/container.ts` and route handlers.
  - Verify: `npx vitest run tests/unit/env-server.test.ts`

### T4.B · Content contract and fallback

- [ ] **T4.4** `[CODE]` `src/lib/domain/services/content-schema.ts`
  - Purpose: `FeeLine`, `ProofItem`, `FaqItem`, structural `PortableTextBlock`, `CoreServiceContent` (docs/03 §3) and its type.
  - Connects: `zod`, `./keys`.
  - Verify: `npm run lint`
- [ ] **T4.5** `[CODE]` `src/lib/ports/service-content-repository.ts`
  - Purpose: `ServiceContentRepository` interface (`listAll`, `getByKey`, never throws).
  - Connects: type imports from `@/lib/domain/services/content-schema` and `keys`.
  - Verify: `npm run lint`
- [ ] **T4.6** `[CODE]` `src/data/services-fallback.ts` + `tests/unit/services-fallback.test.ts`
  - Purpose: `SERVICES_FALLBACK` for all 8 keys, fees `amountType: 'on_request'`. The test parses every entry with `CoreServiceContent.omit({ source: true })`. Use **relative imports** (like `unknown-param-redirects.ts`) so `sanity exec` can load it in T4.16.
  - Connects: `../lib/domain/services/content-schema` (type), `../lib/domain/services/keys`.
  - Verify: `npx vitest run tests/unit/services-fallback.test.ts`
- [ ] **T4.7** `[CODE]` `src/lib/domain/services/merge.ts` + `tests/unit/merge.test.ts` *(new path)*
  - Purpose: Pure `mergeServiceContent(rawDocs: unknown[], fallback)` → exactly 8 entries sorted by `displayOrder` then `SERVICE_KEYS` order, `source` set, plus `{ key, zodPaths }` for each invalid or missing doc (the adapter logs them).
  - Connects: `./content-schema`, `./keys`. Used by T4.9 and T4.10.
  - Verify: `npx vitest run tests/unit/merge.test.ts`

### T4.C · Read adapters and container

- [ ] **T4.8** `[CODE]` `src/lib/adapters/sanity/client.ts`
  - Purpose: `import 'server-only'`; `readClient = createClient({ projectId, dataset, apiVersion: SANITY_API_VERSION, useCdn: false, perspective: 'published', stega: false, requestTagPrefix: 'web' })`, no token (docs/04 §2.2).
  - Connects: `next-sanity`, `@/sanity/env`.
  - Verify: `npm run check:forbidden`
- [ ] **T4.9** `[CODE]` `src/lib/adapters/sanity/service-content-repository.ts`
  - Purpose: `SanityServiceContentRepository`: `CORE_SERVICES_QUERY` (docs/03 §2.5) inside a `'use cache'` helper with `cacheTag('core-services', 'core-service:<key>')` and `cacheLife('days')`; merge via T4.7; logs `sanity.coreService.invalid` and `sanity.fallback`; never throws. Read the Next cache docs first and check that the degraded profile in docs/01 §4.3 is compatible with `ensureStatic = 'navigation'`.
  - Connects: `./client`, `@/lib/domain/services/merge`, `@/data/services-fallback`, `@/lib/logger`, port T4.5.
  - Verify: `npm run lint`
- [ ] **T4.10** `[CODE]` `src/lib/adapters/fallback/static-service-content-repository.ts`
  - Purpose: `StaticServiceContentRepository` serving `SERVICES_FALLBACK` through the same merge (`source: 'fallback'`).
  - Connects: `@/data/services-fallback`, `@/lib/domain/services/merge`, port T4.5.
  - Verify: `npm run lint`
- [ ] **T4.11** `[CODE]` `tests/contract/service-content-repository.contract.ts`
  - Purpose: Exported `describeServiceContentRepository(name, makeRepo)`: always 8, sorted, paused services included, unknown key → `undefined`, never throws.
  - Connects: port T4.5 (docs/07 §1 contract suites).
  - Verify: `npm run lint`
- [ ] **T4.12** `[CODE]` `tests/contract/static-service-content-repository.test.ts`
  - Purpose: Runs T4.11 against T4.10.
  - Connects: T4.10, T4.11.
  - Verify: `npx vitest run tests/contract/static-service-content-repository.test.ts`
- [ ] **T4.13** `[CODE]` `src/lib/container.ts`
  - Purpose: `import 'server-only'`; `getServiceContentRepository()` returns the Sanity repository when `isSanityConfigured`, else the static one.
  - Connects: T4.9, T4.10, `@/sanity/env`. The only place routes and pages get adapters from.
  - Verify: `npm run lint`

### T4.D · Sanity project and seed

- [ ] **T4.14** `[MANUAL-SETUP]` Sanity Free project + `.env.local`
  - Purpose: Create the project under the **owner's** organisation (owner = Administrator; developer = Administrator until handover). Datasets `production` and `development`, both **public**. CORS `http://localhost:3000` with credentials (the studio host is added in T9.19). No API tokens. Run `npx sanity login`. Create `.env.local` with `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET=development`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, `SANITY_WEBHOOK_SECRET` (32 random bytes). `.env*` is already gitignored.
  - Connects: `src/sanity/env.ts`, `sanity.cli.ts`, T4.16, T4.17.
  - Verify: `npx sanity datasets list`
- [ ] **T4.15** `[CODE]` `eslint.config.mjs`
  - Purpose: Add `scripts/seed-core-services.ts` to `STUDIO_FILES`, so its `sanity/cli` import is allowed.
  - Connects: `ten/boundaries/studio` block.
  - Verify: `npm run lint`
- [ ] **T4.16** `[CODE]` `scripts/seed-core-services.ts`
  - Purpose: `getCliClient()` + `createIfNotExists({ _id: coreServiceDocId(key), _type: 'coreService', ... })` for all 8 entries in `SERVICES_FALLBACK`. A re-run never overwrites owner edits. Relative imports only.
  - Connects: `../src/data/services-fallback`, `../src/lib/domain/services/keys`.
  - Verify: `npx sanity exec scripts/seed-core-services.ts --with-user-token` (then `/studio` on localhost lists 8 services)

### T4.E · Revalidation and the public-content check

- [ ] **T4.17** `[CODE]` `src/app/api/revalidate/route.ts`
  - Purpose: POST only, `content-type: application/json`, body ≤ 16 KB; `parseBody(req, secret, true)`; 401 on a bad signature or a timestamp more than 300 s old; Zod `{ _id, _type: 'coreService', key }` else 400; `revalidateTag('core-services', { expire: 0 })` and `revalidateTag('core-service:<key>', { expire: 0 })`; 503 when the secret is unset; `export const maxDuration = 15` (docs/04 §3).
  - Connects: `next/server`, `next/cache`, `next-sanity/webhook`, `@/lib/env/server`, `@/lib/domain/services/keys`, `@/lib/logger`.
  - Verify: `npm run build && npm run check:budgets`
- [ ] **T4.18** `[CODE]` `scripts/check-public-content.mjs`
  - Purpose: Anonymous GROQ `count(*[!(_type in ["coreService"]) && !(_id in path("_.**")) && !(_id in path("drafts.**"))])` against both datasets via `fetch`. Exit 1 unless both return 0.
  - Connects: `NEXT_PUBLIC_SANITY_PROJECT_ID` (env or `.env.local`), docs/03 §2.5.
  - Verify: `node scripts/check-public-content.mjs`
- [ ] **T4.19** `[CODE]` `package.json`
  - Purpose: Add `"check:public-content": "node scripts/check-public-content.mjs"`.
  - Connects: T4.18.
  - Verify: `npm run check:public-content`
- [ ] **T4.20** `[CODE]` `.github/workflows/ci.yml`
  - Purpose: Add a "Public content" step with `NEXT_PUBLIC_SANITY_PROJECT_ID: ${{ vars.NEXT_PUBLIC_SANITY_PROJECT_ID }}`.
  - Connects: T4.19, T4.21 (repository variable).
  - Verify: `npm run check:public-content`
- [ ] **T4.21** `[MANUAL-SETUP]` GitHub
  - Purpose: Create the repo under the **owner's personal account** (Hobby cannot deploy organisation repos), add the developer as collaborator, `git remote add origin …`, push `main`. Add the Actions variable `NEXT_PUBLIC_SANITY_PROJECT_ID` and the optional secret `WHATSAPP_ADMIN_RECIPIENT`.
  - Connects: CI, Vercel import (T4.22).
  - Verify: `git ls-remote origin main`
- [ ] **T4.22** `[MANUAL-SETUP]` Vercel Hobby (owner account)
  - Purpose: Import the repo, Node 24.x (region comes from `vercel.json`). Preview/Development env: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET=development`, `NEXT_PUBLIC_SITE_URL`, `SANITY_WEBHOOK_SECRET` (Sensitive). Create a "Protection Bypass for Automation" secret so Sanity can reach the protected Preview.
  - Connects: T4.23, every later Preview check.
  - Verify: `curl.exe -sI <preview-branch-url>/` shows `200` and a `content-security-policy` header
- [ ] **T4.23** `[MANUAL-SETUP]` Sanity GROQ webhook (development dataset)
  - Purpose: `core-services-revalidate` → `<preview-branch-url>/api/revalidate`, filter `_type == "coreService"`, projection `{ _id, _type, "key": serviceKey }`, triggers create/update/delete, drafts and versions off, secret = `SANITY_WEBHOOK_SECRET`, header `x-vercel-protection-bypass: <secret>`.
  - Connects: T4.17. The page-level "edit → publish → page updates" check runs in T10.25.
  - Verify: Publish a title edit in Studio; the webhook's Attempts log shows HTTP 200.

---

## Phase 5 · Enquiry domain: schemas, sanitisers, ports (Day 3)

### T5.A · Primitives and reference data

- [ ] **T5.1** `[CODE]` `src/lib/result.ts`
  - Purpose: `Result<T, E>`, `ok()`, `err()`.
  - Connects: ports and adapters (tech.md §3).
  - Verify: `npm run lint`
- [ ] **T5.2** `[CODE]` `src/lib/assert-never.ts`
  - Purpose: `assertNever(x: never): never` for exhaustive switches.
  - Connects: dispatch, gateways, components switching on `ServiceKey`.
  - Verify: `npm run lint`
- [ ] **T5.3** `[CODE]` `src/lib/timeouts.ts` + `tests/unit/timeouts.test.ts`
  - Purpose: `TURNSTILE_MS = 4000`, `UPSTASH_MS = 1500`, `STAGE1_PROVIDER_MS = 7000`, `STAGE2_PROVIDER_MS = 7000`, `WA_RETRY_WAIT_MS = 7000`, `CLIENT_TIMEOUT_MS = 20000`, `ENQUIRY_MAX_DURATION_S = 60`. The test asserts the worst-case sum stays below 60 s.
  - Connects: docs/04 §9. Used by adapters, dispatch, client submit.
  - Verify: `npx vitest run tests/unit/timeouts.test.ts`
- [ ] **T5.4** `[CODE]` `src/lib/hash.ts` + `tests/unit/hash.test.ts`
  - Purpose: `import 'server-only'`; `hmacHex(value)` with `LOG_HASH_SECRET`, `sha256Hex()`, `canonicalJson()`, `timingSafeEqualHex()` (`node:crypto`).
  - Connects: `@/lib/env/server`. Used by rate-limit/dedup keys, consent notice hash, WhatsApp webhook signature.
  - Verify: `npx vitest run tests/unit/hash.test.ts`
- [ ] **T5.5** `[CODE]` `src/data/geo/telangana-districts.ts` *(new path)*
  - Purpose: `TELANGANA_DISTRICTS_PLUS_OTHER`: 33 districts + `outside_telangana`, with labels.
  - Connects: `Contact.residency` (T5.12), contact fields (T8.33).
  - Verify: `npm run lint`
- [ ] **T5.6** `[CODE]` `src/data/geo/indian-states.ts` *(new path)*
  - Purpose: `INDIAN_STATES_AND_UTS` (28 states + 8 UTs) with labels.
  - Connects: `PostalAddress`, `placeOfUse` (T5.13).
  - Verify: `npm run lint`
- [ ] **T5.7** `[CODE]` `src/data/geo/countries.ts` *(new path)*
  - Purpose: `ISO_COUNTRIES` from `libphonenumber-js` `getCountries()`; `PHONE_COUNTRIES_PRIORITY` = IN, AE, US, GB, SA, QA, KW, OM, AU, CA, SG. Display names come from `Intl.DisplayNames` in the UI.
  - Connects: `libphonenumber-js/min`. Used by T5.8, T5.12, T8.32.
  - Verify: `npm run lint`
- [ ] **T5.8** `[CODE]` `src/lib/phone.ts` + `tests/unit/phone.test.ts`
  - Purpose: Branded `E164`; `normalisePhone({ country, national })` with `libphonenumber-js/min` (a pasted `+<code>` wins); `formatInternational()`; `toMetaTo()` (digits without `+`). Test matrix: IN 10-digit, `0`-prefix, `+91`; AE; US; GB (docs/04 §8.7).
  - Connects: `../data/geo/countries`. Used by the schema (client and server).
  - Verify: `npx vitest run tests/unit/phone.test.ts`

### T5.B · Sanitisers and identifiers

- [ ] **T5.9** `[CODE]` `src/lib/domain/enquiry/sanitize.ts` + `tests/unit/sanitize.test.ts`
  - Purpose: `sanitizeText(input, { multiline })` (docs/04 §6 steps 1–4; keep ZWJ/ZWNJ, strip bidi and zero-width), `toWaParam(s, max)`, `toEmailSubject()`, and Aadhaar/PAN screening of free text (docs/05 §6.1). Property tests: no `\n`, `\t` or 5+ spaces in WhatsApp params.
  - Connects: pure TS. Used by the schema, summary and WhatsApp gateway.
  - Verify: `npx vitest run tests/unit/sanitize.test.ts`
- [ ] **T5.10** `[CODE]` `src/lib/domain/enquiry/reference.ts` + `tests/unit/reference.test.ts`
  - Purpose: Branded `EnquiryRef`; `newEnquiryRef(now)` → `TEN-YYMMDD-XXXXX` (IST date, Crockford base32 via `crypto.getRandomValues`); `isEnquiryRef()`.
  - Connects: pure TS. Used by record, pipeline, emails.
  - Verify: `npx vitest run tests/unit/reference.test.ts`
- [ ] **T5.11** `[CODE]` `src/lib/domain/enquiry/error-keys.ts` *(new path)*
  - Purpose: `ERROR_KEYS` tuple (`errors.name.invalid`, `errors.phone.invalid`, `errors.pin.invalid`, …) and `ErrorKey`, so the schema and `errors.ts` share one list.
  - Connects: T5.12–T5.16, T5.29.
  - Verify: `npm run lint`

### T5.C · Request schema (`schema.ts`, built up in steps)

- [ ] **T5.12** `[CODE]` `src/lib/domain/enquiry/schema.ts` (step 1: envelope)
  - Purpose: `Text`, `PersonName`, `PhoneInput`, `Contact`, `Consent`, `SubmissionMeta`, `envelope`, `CatalogueIdSchema` + `isKind()` (docs/03 §5.1).
  - Connects: `./sanitize`, `./error-keys`, `@/lib/phone`, `@/data/geo/*`, `@/data/catalogue`, `@/content/en/legal/versions`.
  - Verify: `npm run lint`
- [ ] **T5.13** `[CODE]` `src/lib/domain/enquiry/schema.ts` (step 2: e-Bond)
  - Purpose: `Relation`, `PostalAddress`, `PurchaseFor`, `EBondDetails` (docs/03 §5.3 #1). `stamp.denomination` is a discriminated union: `preset` (`DENOMINATION_IDS`, 6 values), `other` (manual `amountInr`, int 10 to 500000) or `help_me_decide` (docs/03 §5.3 #1).
  - Connects: `@/data/stamp/*`.
  - Verify: `npm run lint`
- [ ] **T5.14** `[CODE]` `src/lib/domain/enquiry/schema.ts` (step 3: notarise, drafting, affidavit)
  - Purpose: `NotariseDetails` (with `isWorkingDayWithin60DaysIST`), `DraftingDetails`, `AffidavitDetails`.
  - Connects: `CatalogueIdSchema`.
  - Verify: `npm run lint`
- [ ] **T5.15** `[CODE]` `src/lib/domain/enquiry/schema.ts` (step 4: MeeSeva and advocate services)
  - Purpose: `MeeSevaDetails` + `checklistCoversEveryItemOfService`, `IssueArea`, `LegalSuggestionDetails`, `HireAdvocateDetails`, `AdvocateNoticeDetails` (nested union).
  - Connects: `@/data/meeseva/departments`.
  - Verify: `npm run lint`
- [ ] **T5.16** `[CODE]` `src/lib/domain/enquiry/schema.ts` (step 5: union and responses)
  - Purpose: `EnquiryRequest` discriminated union over the 8 services, `EnquiryResponse` (docs/03 §5.4), exported types.
  - Connects: shared by client forms (T8.39) and the pipeline (T5.27).
  - Verify: `npm run lint`
- [ ] **T5.17** `[CODE]` `tests/unit/enquiry-schema.test.ts`
  - Purpose: Happy path and rejections for each service; unknown keys rejected; error messages are `ErrorKey`s; e-Bond `purchaseFor` branches; MeeSeva checklist must be complete with no extras.
  - Connects: T5.16.
  - Verify: `npx vitest run tests/unit/enquiry-schema.test.ts`

### T5.D · Record, ports, summary

- [ ] **T5.18** `[CODE]` `src/lib/domain/enquiry/record.ts`
  - Purpose: `EnquiryRecord` (docs/03 §4.1) and `buildEnquiryRecord(request, { ref, now, noticeTextSha256, turnstile })`.
  - Connects: `./schema`, `./reference`, `@/lib/phone`.
  - Verify: `npm run lint`
- [ ] **T5.19** `[CODE]` `src/lib/ports/notification-gateway.ts`
  - Purpose: `Channel`, `OutboundMessage`, `EmailTemplateData`, `WhatsAppParam`, `SkipReason`, `DeliveryOutcome`, `NotificationGateway<C>`. The email template union adds `'admin-wa-reply'` (plain text) for T7.4 forwarding, which docs/03 §4 does not list.
  - Connects: `@/lib/domain/enquiry/record` (type), `@/lib/phone` (type).
  - Verify: `npm run lint`
- [ ] **T5.20** `[CODE]` `src/lib/ports/enquiry-repository.ts`
  - Purpose: `EnquiryRepository`, `RepoError`, and `DeliveryReport` (kept here instead of `record.ts` to avoid a circular import).
  - Connects: `@/lib/result`, T5.18, T5.19.
  - Verify: `npm run lint`
- [ ] **T5.21** `[CODE]` `src/lib/ports/rate-limiter.ts`
  - Purpose: `RatePolicy`, `RateLimiter` (`check(key, policy)` → `{ allowed, retryAfterS, degraded }`).
  - Connects: docs/03 §4.
  - Verify: `npm run lint`
- [ ] **T5.22** `[CODE]` `src/lib/ports/key-value-store.ts` *(new path)*
  - Purpose: `KeyValueStore` (`setIfAbsent`, `get`, `incr`, with `'degraded'` results).
  - Connects: docs/03 §4.
  - Verify: `npm run lint`
- [ ] **T5.23** `[CODE]` `src/lib/ports/captcha-verifier.ts`
  - Purpose: `CaptchaVerifier` → `'verified' | 'invalid' | 'unverified_outage' | 'test'`.
  - Connects: docs/03 §4.
  - Verify: `npm run lint`
- [ ] **T5.24** `[CODE]` `src/lib/domain/enquiry/summary.ts` + `tests/unit/summary.test.ts`
  - Purpose: `toSummary(record)` (`Label: value` lines, ≤ 3,000 chars, no HTML) and `toMailtoBody()` (URL-encoded, ≤ 1,800 chars, with a "paste the rest" note).
  - Connects: `./record`. Used by 429/503 responses and the fallback dialog.
  - Verify: `npx vitest run tests/unit/summary.test.ts`

### T5.E · Guards, dispatch, pipeline

- [ ] **T5.25** `[CODE]` `src/lib/domain/enquiry/guards.ts` + `tests/unit/guards.test.ts`
  - Purpose: `isBot(hp, elapsedMs)` (< 2,500 ms), `isAllowedOrigin()`, `turnstileAction(service)`, `RATE_POLICIES` (docs/04 §4.3), `dedupKeyParts()`, `isCustomerWhatsAppEligible()` (§8.4 predicate), `isAcceptedPhoneType()` using `libphonenumber-js/max` (server only: MOBILE for IN).
  - Connects: `./record`, ports T5.21–T5.23.
  - Verify: `npx vitest run tests/unit/guards.test.ts`
- [ ] **T5.26** `[CODE]` `src/lib/domain/enquiry/dispatch.ts` + `tests/unit/dispatch.test.ts`
  - Purpose: Stage 1 `Promise.allSettled([repo.create, adminEmail, adminWhatsApp])` → 200 if at least one admin channel accepted, else 503 `not_delivered` (`persisted: false`); Stage 2 plan (customer email ∥ customer WhatsApp, single retry for retryable codes, `repo.updateDelivery`). Fake gateways in the test cover every branch (docs/01 §6).
  - Connects: ports, `@/lib/timeouts`, `./summary`, `@/lib/assert-never`.
  - Verify: `npx vitest run tests/unit/dispatch.test.ts`
- [ ] **T5.27** `[CODE]` `src/lib/domain/enquiry/pipeline.ts` + `tests/unit/enquiry-pipeline.test.ts` *(new path)*
  - Purpose: Framework-free `handleEnquiry(input, deps)` in the docs/04 §4.1 order: size/type/origin → idempotency replay → Zod + sanitise → honeypot/timing → Turnstile → rate limits → dedup → dispatch. Returns `{ status, body, headers, stage2? }`. Tests: 200 accepted, 200 duplicate, 200 silent, 413, 415, 422, 403, 429 (`Retry-After`), 503.
  - Connects: T5.16, T5.18, T5.25, T5.26, ports.
  - Verify: `npx vitest run tests/unit/enquiry-pipeline.test.ts`

### T5.F · Copy keyed by the domain, coverage gate

- [ ] **T5.28** `[CODE]` `src/lib/i18n/types.ts`
  - Purpose: Add `ErrorsDictionary` (`Record<ErrorKey, string>`) and `FormsDictionary` (field labels, hints, "Why we ask", consent copy, stepper, success, fallback dialog, 429/403 messages).
  - Connects: `@/lib/domain/enquiry/error-keys`.
  - Verify: `npm run lint`
- [ ] **T5.29** `[CODE]` `src/content/en/errors.ts`
  - Purpose: English text for every `ErrorKey`.
  - Connects: `ErrorsDictionary`.
  - Verify: `npm run check:forbidden`
- [ ] **T5.30** `[CODE]` `src/content/en/forms.ts`
  - Purpose: All form copy, including the exact short notice (docs/05 §6.2) and consent labels (§6.3). The server hashes this notice text into `noticeTextSha256`.
  - Connects: `FormsDictionary`, `@/content/en/legal/versions`.
  - Verify: `npm run check:forbidden`
- [ ] **T5.31** `[CODE]` `package.json`
  - Purpose: Add the dev dependency `@vitest/coverage-v8`, pinned to the installed Vitest version (`npm i -D -E @vitest/coverage-v8@5.1.2`). Needed for the ≥ 90 % `lib/domain` gate (docs/08 Day 6).
  - Connects: T5.32.
  - Verify: `npx vitest run --coverage`
- [ ] **T5.32** `[CODE]` `vitest.config.ts`
  - Purpose: Coverage provider `v8`, include `src/lib/domain/**`, threshold lines 90.
  - Connects: T5.31.
  - Verify: `npx vitest run --coverage`

---

## Phase 6 · Adapters and container (Day 3)

### T6.A · Contract suites (docs/07 §1)

- [ ] **T6.1** `[CODE]` `tests/contract/enquiry-repository.contract.ts`
  - Purpose: `describeEnquiryRepository()`: `create` is idempotent on `ref`, never throws, returns `durable`.
  - Connects: port T5.20.
  - Verify: `npm run lint`
- [ ] **T6.2** `[CODE]` `tests/contract/rate-limiter.contract.ts`
  - Purpose: `describeRateLimiter()`: allows up to the limit, then blocks with `retryAfterS > 0`; fails open with `degraded`.
  - Connects: port T5.21.
  - Verify: `npm run lint`
- [ ] **T6.3** `[CODE]` `tests/contract/key-value-store.contract.ts`
  - Purpose: `describeKeyValueStore()`: `setIfAbsent` once only, TTL respected, `incr` counts.
  - Connects: port T5.22.
  - Verify: `npm run lint`
- [ ] **T6.4** `[CODE]` `tests/contract/notification-gateway.contract.ts`
  - Purpose: `describeNotificationGateway()`: never throws; an aborted signal yields `failed`; outcomes carry `at`.
  - Connects: port T5.19.
  - Verify: `npm run lint`
- [ ] **T6.5** `[CODE]` `tests/contract/captcha-verifier.contract.ts`
  - Purpose: `describeCaptchaVerifier()`: returns one of the 4 states and never throws.
  - Connects: port T5.23.
  - Verify: `npm run lint`

### T6.B · Phase 1 binding and dev adapters

- [ ] **T6.6** `[CODE]` `src/lib/adapters/noop/noop-enquiry-repository.ts` + `tests/contract/noop-enquiry-repository.test.ts`
  - Purpose: `NoOpEnquiryRepository` (`durable: false`, docs/03 §4) run against T6.1.
  - Connects: port T5.20, `@/lib/result`.
  - Verify: `npx vitest run tests/contract/noop-enquiry-repository.test.ts`
- [ ] **T6.7** `[CODE]` `src/lib/adapters/memory/rate-limiter.ts` + `tests/contract/memory-rate-limiter.test.ts`
  - Purpose: In-memory sliding window (dev only).
  - Connects: port T5.21, suite T6.2.
  - Verify: `npx vitest run tests/contract/memory-rate-limiter.test.ts`
- [ ] **T6.8** `[CODE]` `src/lib/adapters/memory/kv.ts` + `tests/contract/memory-kv.test.ts`
  - Purpose: In-memory `KeyValueStore` with TTL (dev only).
  - Connects: port T5.22, suite T6.3.
  - Verify: `npx vitest run tests/contract/memory-kv.test.ts`
- [ ] **T6.9** `[CODE]` `src/lib/adapters/console/email-gateway.ts` + `tests/contract/console-email-gateway.test.ts`
  - Purpose: `ConsoleEmailGateway`: logs a redacted line via `logger` and returns `accepted`.
  - Connects: port T5.19, `@/lib/logger`, suite T6.4.
  - Verify: `npx vitest run tests/contract/console-email-gateway.test.ts`
- [ ] **T6.10** `[CODE]` `src/lib/adapters/console/whatsapp-gateway.ts` + `tests/contract/console-whatsapp-gateway.test.ts`
  - Purpose: `ConsoleWhatsAppGateway`, same pattern.
  - Connects: port T5.19, suite T6.4.
  - Verify: `npx vitest run tests/contract/console-whatsapp-gateway.test.ts`

### T6.C · Vendor adapters and email templates

- [ ] **T6.11** `[MANUAL-SETUP]` Upstash Redis
  - Purpose: Free database in `ap-south-1`. Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to `.env.local`.
  - Connects: T6.12, T6.13.
  - Verify: `curl.exe -s -H "Authorization: Bearer <token>" <url>/ping` returns `PONG`
- [ ] **T6.12** `[CODE]` `src/lib/adapters/upstash/rate-limiter.ts` + `tests/contract/upstash-rate-limiter.test.ts`
  - Purpose: `@upstash/ratelimit` sliding window, `analytics: false`, 1,500 ms timeout, fail open with `ratelimit.degraded`. The test skips when the Upstash env vars are absent.
  - Connects: port T5.21, `@/lib/timeouts`, suite T6.2.
  - Verify: `npx vitest run tests/contract/upstash-rate-limiter.test.ts`
- [ ] **T6.13** `[CODE]` `src/lib/adapters/upstash/kv.ts` + `tests/contract/upstash-kv.test.ts`
  - Purpose: `SET NX EX`, `GET`, `INCR` + `EXPIRE` via `@upstash/redis`; errors → `'degraded'`.
  - Connects: port T5.22, suite T6.3.
  - Verify: `npx vitest run tests/contract/upstash-kv.test.ts`
- [ ] **T6.14** `[CODE]` `src/lib/adapters/turnstile/captcha-verifier.ts` + `tests/contract/turnstile-captcha-verifier.test.ts`
  - Purpose: Native `fetch` siteverify (form-encoded, `idempotency_key`, 4 s timeout); accept only on `success`, matching `action`, allowed `hostname` and `challenge_ts` < 300 s; network error → `unverified_outage`; test secret → `'test'`. The test mocks `fetch`.
  - Connects: port T5.23, `@/lib/timeouts`, docs/04 §4.2.
  - Verify: `npx vitest run tests/contract/turnstile-captcha-verifier.test.ts`
- [ ] **T6.15** `[CODE]` `src/emails/shared/email-layout.tsx`
  - Purpose: Shared React Email layout (brand header, non-affiliation line, footer slot).
  - Connects: `@react-email/components`.
  - Verify: `npm run lint`
- [ ] **T6.16** `[CODE]` `src/emails/admin-enquiry.tsx`
  - Purpose: Admin alert: ref, IST time, service, contact block, summary lines, consent proof, WhatsApp opt-in, Turnstile state, "Internal record…" footer. No delivery status (docs/04 §7).
  - Connects: `./shared/email-layout`, `EnquiryRecord`.
  - Verify: `npm run lint`
- [ ] **T6.17** `[CODE]` `src/emails/customer-ack.tsx`
  - Purpose: Customer acknowledgement per docs/04 §7 (first-name greeting, ref, what happens next, address, privacy link, withdrawal line).
  - Connects: `./shared/email-layout`, `@/data/site`.
  - Verify: `npm run lint`
- [ ] **T6.18** `[CODE]` `tests/unit/emails.test.tsx`
  - Purpose: Render both templates; HTML-escaped user input; no auto-linked URLs; plain-text parts present.
  - Connects: T6.16, T6.17.
  - Verify: `npx vitest run tests/unit/emails.test.tsx`
- [ ] **T6.19** `[MANUAL-SETUP]` Resend + archive mailbox
  - Purpose: Resend account (owner), domain `mail.telanganaenotary.com` with SPF/DKIM and DMARC `p=none` at the DNS host, a sending-only API key restricted to that domain. Create the dedicated archive mailbox (2-step verification on, auto-forwarding off, `TEN/Archive` filter). `.env.local`: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ADMIN_ALERT_EMAIL`, `ADMIN_ARCHIVE_EMAIL`.
  - Connects: T6.20, docs/04 §7.
  - Verify: `nslookup -type=TXT resend._domainkey.mail.telanganaenotary.com`
- [ ] **T6.20** `[CODE]` `src/lib/adapters/resend/email-gateway.ts` + `tests/contract/resend-email-gateway.test.ts`
  - Purpose: `ResendEmailGateway`: admin `to` + archive `bcc`, `Idempotency-Key: {ref}:{template}`, 7 s timeout, never throws. Load React Email templates with dynamic `import()` so the plain-text `admin-wa-reply` path (webhook route) stays lean. The test injects a fake sender.
  - Connects: `resend`, `@/emails/*`, port T5.19, suite T6.4.
  - Verify: `npx vitest run tests/contract/resend-email-gateway.test.ts`
- [ ] **T6.21** `[CODE]` `src/lib/adapters/meta-whatsapp/errors.ts` + `tests/unit/whatsapp-errors.test.ts`
  - Purpose: `mapWhatsAppError(code)` → `{ errorCode, retryable, action }` for every row in docs/04 §8.6.
  - Connects: used by T6.22.
  - Verify: `npx vitest run tests/unit/whatsapp-errors.test.ts`
- [ ] **T6.22** `[CODE]` `src/lib/adapters/meta-whatsapp/whatsapp-gateway.ts` + `tests/contract/meta-whatsapp-gateway.test.ts`
  - Purpose: `MetaWhatsAppGateway`: native `fetch` to `graph.facebook.com/{version}/{phoneNumberId}/messages`, template payload (docs/04 §8.3), params via `toWaParam`, 7 s timeout, `messages[0].id` → accepted. The test mocks `fetch`.
  - Connects: `./errors`, `@/lib/domain/enquiry/sanitize`, `@/lib/phone`, port T5.19, suite T6.4.
  - Verify: `npx vitest run tests/contract/meta-whatsapp-gateway.test.ts`
- [ ] **T6.23** `[CODE]` `src/lib/container.ts`
  - Purpose: Add `getEnquiryDeps()`: `NoOpEnquiryRepository`; Resend or Console email; Meta or Console WhatsApp; Upstash or Memory limiter and KV; Turnstile verifier; clock; hashing; caps and kill switch from `getServerEnv()`.
  - Connects: T6.6–T6.22, `@/lib/env/server`, `@/lib/hash`.
  - Verify: `npm run lint`

---

## Phase 7 · API routes (Day 3)

- [ ] **T7.1** `[CODE]` `src/app/api/enquiry/route.ts`
  - Purpose: Wiring only. Read the body with a 32 KB byte limit, call `handleEnquiry(input, getEnquiryDeps())`, return the result, run Stage 2 in `after()`. POST only. `export const maxDuration = 60`.
  - Connects: `next/server`, `@/lib/container`, `@/lib/domain/enquiry/pipeline`, `@/lib/hash`, `@/content/en/forms` (notice text to hash).
  - Verify: `npm run build && npm run check:budgets`
- [ ] **T7.2** `[CODE]` `tests/fixtures/enquiry-affidavit.json`
  - Purpose: A valid affidavit payload (fixed UUID idempotency key, Turnstile dummy token, `elapsedMs: 5000`, current `policyVersion`) for curl and e2e.
  - Connects: T5.16 schema, T10.8.
  - Verify: with `npm run dev` running: `curl.exe -s -X POST http://localhost:3000/api/enquiry -H "content-type: application/json" -H "origin: http://localhost:3000" --data-binary "@tests/fixtures/enquiry-affidavit.json"`
- [ ] **T7.3** `[CODE]` `src/lib/domain/whatsapp/inbound.ts` + `tests/unit/whatsapp-inbound.test.ts` *(new path)*
  - Purpose: Zod parse of the Meta webhook body (unknown fields ignored) and classification into `stop`, `text` (sender + sanitised text) and `status` events.
  - Connects: `@/lib/domain/enquiry/sanitize`.
  - Verify: `npx vitest run tests/unit/whatsapp-inbound.test.ts`
- [ ] **T7.4** `[CODE]` `src/app/api/whatsapp/webhook/route.ts`
  - Purpose: GET hub verification with `WHATSAPP_VERIFY_TOKEN`. POST: verify `X-Hub-Signature-256` over the raw body; STOP → `wa:optout:{hmac}` with no TTL; other text → plain-text `admin-wa-reply` email to `ADMIN_ALERT_EMAIL` (no BCC); statuses → `wa.status` log; always a fast 200. `export const maxDuration = 15`.
  - Connects: `next/server`, `@/lib/container`, `@/lib/hash`, `@/lib/domain/whatsapp/inbound`, `@/lib/logger`.
  - Verify: `npm run build && npm run check:budgets`
- [ ] **T7.5** `[MANUAL-SETUP]` Vercel Preview env for enquiries
  - Purpose: Add `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ADMIN_ALERT_EMAIL`, `ADMIN_ARCHIVE_EMAIL`, `UPSTASH_*`, `LOG_HASH_SECRET`, Turnstile test keys. Leave the WhatsApp vars unset until T7.8 (Console adapter).
  - Connects: T7.1, T6.23.
  - Verify: `curl.exe` the T7.2 fixture to `<preview-branch-url>/api/enquiry` (with `origin` = the Preview URL and the bypass header): HTTP 200, and the admin email plus its archive BCC arrive.
- [ ] **T7.6** `[MANUAL-SETUP]` Resend dashboard
  - Purpose: Check whether the archive BCC from T7.5 counted as a second email in the daily quota (docs/08 Day 7).
  - Connects: T7.7.
  - Verify: Resend → Usage shows the count for the T7.5 send.
- [ ] **T7.7** `[CODE]` `docs/01-ARCHITECTURE.md`
  - Purpose: §9: record the T7.6 result and adjust the "enquiries per day" ceiling.
  - Connects: T7.6.
  - Verify: `git diff --stat -- docs/01-ARCHITECTURE.md`
- [ ] **T7.8** `[MANUAL-SETUP]` Meta WhatsApp Cloud API (after T1.9 verification)
  - Purpose: WABA + sender number + display name "Telangana eNotary"; System User token (`whatsapp_business_messaging` only); pin `WHATSAPP_GRAPH_VERSION`; submit `admin_new_enquiry_v1` and `customer_enquiry_ack_v1` (Utility, `en`, docs/04 §8.2); owner opts in from the personal number; webhook callback `<preview-branch-url>/api/whatsapp/webhook` subscribed to `messages`; Preview env `WHATSAPP_*`.
  - Connects: T6.22, T7.4.
  - Verify: `curl.exe "<preview-branch-url>/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=<token>&hub.challenge=123"` returns `123`

---

## Phase 8 · UI components (Day 4)

All components receive copy via props or `getDictionary()`. Lint enforces: no `@/lib/adapters`, `@/lib/env/server` or `@/lib/container` imports.

### T8.A · Analytics plumbing (forms call `track`)

- [ ] **T8.1** `[CODE]` `src/lib/analytics/events.ts`
  - Purpose: Typed, PII-free event catalogue (`enquiry_started`, `enquiry_submitted`, `enquiry_failed`, `bci_acknowledged`, `meeseva_checklist_completed`, `catalogue_search`, `web_vitals`) with enum-validated params.
  - Connects: docs/04 §10.2.
  - Verify: `npm run lint`
- [ ] **T8.2** `[CODE]` `src/lib/analytics/track.ts`
  - Purpose: The only `sendGAEvent` caller; drops any param not on the allowlist; no-op without a measurement ID.
  - Connects: `@next/third-parties/google`, `./events`, `@/lib/env/public`.
  - Verify: `npm run check:forbidden`
- [ ] **T8.3** `[CODE]` `src/components/analytics/ga-consent-default.tsx`
  - Purpose: Server Component with the inline `next/script` `id="ga-consent-default"`, `strategy="beforeInteractive"`: analytics storage granted, ad storage denied, Signals and ad personalisation off. Renders nothing without the ID.
  - Connects: `next/script`, `@/lib/env/public`. Rendered by the `(site)` layout (T9.15).
  - Verify: `npm run lint`
- [ ] **T8.4** `[CODE]` `src/components/analytics/analytics.tsx`
  - Purpose: `<GoogleAnalytics gaId />`, gated by the measurement ID.
  - Connects: `@next/third-parties/google`, `@/lib/env/public`.
  - Verify: `npm run lint`
- [ ] **T8.5** `[CODE]` `src/components/analytics/web-vitals.tsx`
  - Purpose: Client component: `useReportWebVitals` → `track('web_vitals', …)`.
  - Connects: `next/web-vitals`, `@/lib/analytics/track`.
  - Verify: `npm run lint`

### T8.B · UI primitives (docs/02 §5)

- [ ] **T8.6** `[CODE]` `src/components/ui/textarea.tsx`
  - Purpose: `TextArea` matching `TextInput` (16 px, `#64748B` border, `aria-invalid`).
  - Connects: `./field` (`FieldControlProps`).
  - Verify: `npm run lint`
- [ ] **T8.7** `[CODE]` `src/components/ui/select.tsx`
  - Purpose: Native `<select>`, 48 px.
  - Connects: `./field`.
  - Verify: `npm run lint`
- [ ] **T8.8** `[CODE]` `src/components/ui/radio-group.tsx`
  - Purpose: `<fieldset><legend>` + native radios, 24 px control in a 44 px hit area.
  - Connects: `./field`.
  - Verify: `npm run lint`
- [ ] **T8.9** `[CODE]` `src/components/ui/checkbox.tsx`
  - Purpose: Native checkbox with label, hint and error.
  - Connects: `./field`.
  - Verify: `npm run lint`
- [ ] **T8.10** `[CODE]` `src/components/ui/badge.tsx`
  - Purpose: Small status badge ("Paused", "NRI").
  - Verify: `npm run lint`
- [ ] **T8.11** `[CODE]` `src/components/ui/accordion.tsx`
  - Purpose: Native `<details><summary>`, no JS.
  - Verify: `npm run lint`
- [ ] **T8.12** `[CODE]` `src/components/layout/breadcrumbs.tsx`
  - Purpose: `<nav aria-label>` + ordered list, current page `aria-current="page"`.
  - Connects: `@/lib/i18n/types` (`NavLink`).
  - Verify: `npm run lint`
- [ ] **T8.13** `[CODE]` `src/components/seo/json-ld.tsx`
  - Purpose: The only `dangerouslySetInnerHTML`: `JSON.stringify(data).replace(/</g, '\\u003c')`.
  - Connects: builders from T9.3.
  - Verify: `npm run check:forbidden`

### T8.C · Service and compliance components

- [ ] **T8.14** `[CODE]` `src/components/compliance/statutory-note.tsx`
  - Purpose: Amber notice (4 px `#D97706` border, `#FFFBEB`, `#92400E`), text from code only.
  - Connects: `@/components/ui/icons`, `services-static.ts` copy.
  - Verify: `npm run lint`
- [ ] **T8.15** `[CODE]` `src/components/compliance/notarisation-notice.tsx`
  - Purpose: "Notarial acts are performed only in person…" notice for notarise and affidavit pages.
  - Connects: `./statutory-note`.
  - Verify: `npm run lint`
- [ ] **T8.16** `[CODE]` `src/components/compliance/bci-acknowledgement-gate.tsx`
  - Purpose: Client inline panel (no modal), "I understand, continue" / "Go back", `sessionStorage` only, focus moves to the revealed heading, `track('bci_acknowledged')`.
  - Connects: `@/components/ui/button`, `@/lib/analytics/track`.
  - Verify: `npm run lint`
- [ ] **T8.17** `[CODE]` `src/components/services/service-card.tsx`
  - Purpose: Whole card is one link; statutory sub-label; "Paused" badge.
  - Connects: `CoreServiceContent`, `serviceHref`, `../ui/badge`.
  - Verify: `npm run lint`
- [ ] **T8.18** `[CODE]` `src/components/services/service-hero.tsx`
  - Purpose: H1, short description, turnaround, "Request a call back" link to `#request`.
  - Connects: `@/components/ui/button` (`ButtonLink`).
  - Verify: `npm run lint`
- [ ] **T8.19** `[CODE]` `src/components/services/service-description.tsx` *(new path)*
  - Purpose: Renders `description` with `PortableText` from `next-sanity`, no custom HTML serializers (the schema has no links).
  - Connects: `next-sanity` (not Studio code), `CoreServiceContent['description']`.
  - Verify: `npm run lint`
- [ ] **T8.20** `[CODE]` `src/components/services/fee-guidance.tsx`
  - Purpose: Fee table (`th scope`), who receives the money, `Intl` `en-IN` ₹ grouping, `on_request` wording, fee display note.
  - Connects: `FeeLine` type, `@/lib/i18n/locales`.
  - Verify: `npm run lint`
- [ ] **T8.21** `[CODE]` `src/components/services/required-proofs.tsx`
  - Purpose: Proof list with necessity and "Bring originals to the office. Do not send copies online."
  - Verify: `npm run lint`
- [ ] **T8.22** `[CODE]` `src/components/services/service-faq.tsx`
  - Purpose: FAQ list with `Accordion`.
  - Connects: `../ui/accordion`.
  - Verify: `npm run lint`
- [ ] **T8.23** `[CODE]` `src/components/services/paused-notice.tsx`
  - Purpose: Paused message; the page stays 200 and the form is replaced.
  - Connects: `@/components/ui/alert`.
  - Verify: `npm run lint`

### T8.D · Catalogue and MeeSeva components

- [ ] **T8.24** `[CODE]` `src/lib/catalogue/search.ts` + `tests/unit/catalogue-search.test.ts` *(new path)*
  - Purpose: Diacritic- and case-insensitive `normalise()`, `SYNONYMS` (rent → rental, POA → power of attorney, NOC → no objection), `buildIndex(items)`, `search(index, q)`.
  - Connects: `@/data/catalogue/types`.
  - Verify: `npx vitest run tests/unit/catalogue-search.test.ts`
- [ ] **T8.25** `[CODE]` `src/components/catalogue/item-row.tsx`
  - Purpose: Anchor `id = item.id`, visible caveat, "Request this document" → `/services/<serviceKey>?item=<id>#request`.
  - Connects: `CatalogueItem`.
  - Verify: `npm run lint`
- [ ] **T8.26** `[CODE]` `src/components/catalogue/category-list.tsx`
  - Purpose: Category links for a kind index, with item counts.
  - Connects: `CatalogueCategory`.
  - Verify: `npm run lint`
- [ ] **T8.27** `[CODE]` `src/components/catalogue/catalogue-search.tsx`
  - Purpose: Client search: labelled `type="search"`, 150 ms debounce, per-kind data loaded with dynamic `import()` of `@/data/catalogue/<kind>` on first focus, result count via `aria-live`, `track('catalogue_search', { kind })` with no search term, reads `?q=` client-side only.
  - Connects: `@/lib/catalogue/search`, `./item-row`, `@/lib/analytics/track`.
  - Verify: `npm run lint`
- [ ] **T8.28** `[CODE]` `src/components/meeseva/department-grid.tsx`
  - Purpose: Grid of 9 department links.
  - Connects: `MEESEVA_DEPARTMENTS`.
  - Verify: `npm run lint`
- [ ] **T8.29** `[CODE]` `src/components/meeseva/checklist-interactive.tsx`
  - Purpose: Client checklist: every item answered `have` / `need_help`, progress via `aria-live`, identity-document note "Bring it to the office. Do not send it online." Controlled through props so the MeeSeva form owns the values.
  - Connects: `ChecklistItem`, `../ui/radio-group`.
  - Verify: `npm run lint`

### T8.E · Form building blocks

- [ ] **T8.30** `[CODE]` `src/lib/forms/submit-enquiry.ts` + `tests/unit/submit-enquiry.test.ts` *(new path)*
  - Purpose: Client-safe `submitEnquiry(payload)`: 20 s timeout, one automatic retry on a network error with the **same** idempotency key, parses `EnquiryResponse`, maps failures to `network`.
  - Connects: `@/lib/timeouts`, `EnquiryResponse` (T5.16).
  - Verify: `npx vitest run tests/unit/submit-enquiry.test.ts`
- [ ] **T8.31** `[CODE]` `src/components/forms/honeypot-field.tsx`
  - Purpose: Off-screen `website` field, `tabIndex={-1}`, `autoComplete="off"`, labelled "Leave this empty".
  - Verify: `npm run lint`
- [ ] **T8.32** `[CODE]` `src/components/forms/phone-field.tsx`
  - Purpose: Country select (priority list), national input with `inputMode="tel"`, `autoComplete="tel-national"`, `AsYouType` formatting, country-specific error text.
  - Connects: `libphonenumber-js/min`, `@/data/geo/countries`, `../ui/select`, `../ui/field`.
  - Verify: `npm run lint`
- [ ] **T8.33** `[CODE]` `src/components/forms/contact-fields.tsx`
  - Purpose: Contact envelope: name, phone, email, preferred contact, language, residency (India district / abroad country, time zone, IST call-back window shown only after "I live outside India").
  - Connects: `./phone-field`, `@/data/geo/*`, `../ui/*`, `forms.ts` copy.
  - Verify: `npm run lint`
- [ ] **T8.34** `[CODE]` `src/components/forms/consent-block.tsx`
  - Purpose: "Why we ask" summary, short notice, required privacy checkbox with a link, optional unticked WhatsApp checkbox, hidden `policyVersion`.
  - Connects: `forms.ts` copy, `PRIVACY_POLICY_VERSION`, `../ui/checkbox`.
  - Verify: `npm run lint`
- [ ] **T8.35** `[CODE]` `src/components/forms/turnstile-field.tsx`
  - Purpose: `@marsidev/react-turnstile` rendered when the form enters the viewport; `interaction-only`, `flexible`, `action = turnstileAction(service)`; exposes `reset()` for 403 `forbidden`.
  - Connects: `@/lib/env/public`, `@/lib/domain/enquiry/guards` (`turnstileAction` only).
  - Verify: `npm run lint`
- [ ] **T8.36** `[CODE]` `src/components/forms/error-summary.tsx`
  - Purpose: Error summary at the top of the form, linking to each field; receives focus on submit.
  - Connects: `errors.ts` copy.
  - Verify: `npm run lint`
- [ ] **T8.37** `[CODE]` `src/components/forms/submit-status.tsx`
  - Purpose: `aria-live="polite"`; success view with the large ref, Copy button, "What happens next" (3 bullets) and hours.
  - Connects: `forms.ts` copy, `../ui/button`.
  - Verify: `npm run lint`
- [ ] **T8.38** `[CODE]` `src/components/forms/fallback-summary-dialog.tsx`
  - Purpose: Native `<dialog>` + `showModal()`, read-only summary textarea, Copy, "Email it to us" (`mailto:` from `toMailtoBody`), Close; Esc closes; focus returns to submit; summary kept in `sessionStorage`.
  - Connects: `@/lib/domain/enquiry/summary` (`toMailtoBody`), `SITE.email.support`.
  - Verify: `npm run lint`
- [ ] **T8.39** `[CODE]` `src/components/forms/enquiry-form.tsx`
  - Purpose: Form shell: `react-hook-form` + `zodResolver(<service member of EnquiryRequest>)`, contact fields, consent, honeypot, Turnstile, meta (`idempotencyKey`, `elapsedMs`, `sourcePath`, UTM), submit via `submitEnquiry`, status, fallback dialog, `enquiry_*` events. Detail fields arrive as children.
  - Connects: T8.30–T8.38, `@/lib/domain/enquiry/schema`, `@/lib/analytics/track`.
  - Verify: `npm run lint`

### T8.F · Per-service field groups

- [ ] **T8.40** `[CODE]` `src/components/forms/e-bond/purchase-step.tsx` *(new path)*
  - Purpose: Step 1: self / another individual / organisation, with progressive fields.
  - Connects: `PurchaseFor` schema, `../../ui/radio-group`.
  - Verify: `npm run lint`
- [ ] **T8.41** `[CODE]` `src/components/forms/e-bond/applicant-step.tsx` *(new path)*
  - Purpose: Step 2: gender, relation, relative name, structured address (`street-address`, `postal-code` autocomplete).
  - Connects: `@/data/stamp/relations`, `@/data/geo/indian-states`.
  - Verify: `npm run lint`
- [ ] **T8.42** `[CODE]` `src/components/forms/e-bond/stamp-step.tsx` *(new path)*
  - Purpose: Step 3: category, denomination or "Help me decide", quantity, document type (`?item=` prefill), purpose, place of use, collection; shows "Government stamp value = denomination × quantity". The denomination control offers the 6 presets, "Other" (reveals a manual whole-rupee amount input, 10 to 500000; value = amount x quantity) and "Help me decide".
  - Connects: `@/data/stamp/*`, `@/data/catalogue`.
  - Verify: `npm run lint`
- [ ] **T8.43** `[CODE]` `src/components/forms/e-bond/review-step.tsx` *(new path)*
  - Purpose: Step 4: read-only review of all values plus the required declaration (docs/05 §2.5).
  - Connects: `services-static.ts` declaration, `stampValueInr`.
  - Verify: `npm run lint`
- [ ] **T8.44** `[CODE]` `src/components/forms/e-bond/e-bond-stepper.tsx` *(new path)*
  - Purpose: 5-step stepper (Purchase → Applicant → Stamp → Review → Submit), "Step 2 of 5" text, focus moves to the step heading, Back never loses data.
  - Connects: T8.40–T8.43, `../enquiry-form`.
  - Verify: `npm run lint`
- [ ] **T8.45** `[CODE]` `src/components/forms/notarise-fields.tsx`
  - Purpose: Document kind, status, signatories, working-day date + slot; NRI execution guidance instead of the date picker when residency is abroad.
  - Connects: `NotariseDetails`.
  - Verify: `npm run lint`
- [ ] **T8.46** `[CODE]` `src/components/forms/drafting-fields.tsx`
  - Purpose: Catalogue item (deed/agreement/NRI, `?item=` prefill) or custom title, parties, property, facts, needs.
  - Connects: `DraftingDetails`, `@/data/catalogue`.
  - Verify: `npm run lint`
- [ ] **T8.47** `[CODE]` `src/components/forms/affidavit-fields.tsx`
  - Purpose: Affidavit item (`?item=` prefill) or custom title, authority, purpose, execution place, stamp paper.
  - Connects: `AffidavitDetails`, `@/data/catalogue`.
  - Verify: `npm run lint`
- [ ] **T8.48** `[CODE]` `src/components/forms/meeseva-fields.tsx`
  - Purpose: Department + service selects, `ChecklistInteractive`, preferred visit, notes; `track('meeseva_checklist_completed')`.
  - Connects: `@/components/meeseva/checklist-interactive`, `MEESEVA_DEPARTMENTS`.
  - Verify: `npm run lint`
- [ ] **T8.49** `[CODE]` `src/components/forms/legal-suggestion-fields.tsx`
  - Purpose: Issue area, facts, urgency/deadline, consultation mode; `bciAcknowledged` from the gate.
  - Connects: `LegalSuggestionDetails`.
  - Verify: `npm run lint`
- [ ] **T8.50** `[CODE]` `src/components/forms/hire-advocate-fields.tsx`
  - Purpose: Practice area, stage, forum, court, case number, facts, mode, languages.
  - Connects: `HireAdvocateDetails`.
  - Verify: `npm run lint`
- [ ] **T8.51** `[CODE]` `src/components/forms/advocate-notice-fields.tsx`
  - Purpose: Legal vs public notice (nested union); bank return memo date only for cheque dishonour; advocate-review acknowledgement.
  - Connects: `AdvocateNoticeDetails`.
  - Verify: `npm run lint`
- [ ] **T8.52** `[CODE]` `src/components/forms/service-form.tsx`
  - Purpose: Client island: `ServiceKey` → `EnquiryForm` + matching field group (exhaustive switch); advocate services wrapped in `BciAcknowledgementGate`.
  - Connects: T8.39–T8.51, `@/lib/assert-never`, `ADVOCATE_SERVICES`.
  - Verify: `npm run lint`
- [ ] **T8.53** `[CODE]` `src/components/forms/service-form-loader.tsx` *(new path)*
  - Purpose: Client wrapper: `next/dynamic` import of `ServiceForm` once `#request` is within 600 px (`IntersectionObserver`), behind a server-rendered same-height shell (no layout shift).
  - Connects: `./service-form`, docs/06 §6 form-page budget.
  - Verify: `npm run lint`

---

## Phase 9 · SEO helpers, views and pages (Day 4–5)

Pages are wiring only: fetch through `@/lib/container`, then render a `src/views/*` body. Dynamic routes export `generateStaticParams()` with every param and call `notFound()` first.

### T9.A · SEO helpers

- [ ] **T9.1** `[CODE]` `src/lib/seo/urls.ts`
  - Purpose: `absoluteUrl()`, path builders (service, kind, category, department, legal) and `allPublicPaths()` (the 64 URLs, docs/06 §1).
  - Connects: `@/data/site`, `keys`, `@/data/catalogue/categories`, `@/data/meeseva/departments`.
  - Verify: `npm run lint`
- [ ] **T9.2** `[CODE]` `src/lib/seo/metadata.ts`
  - Purpose: `Metadata` builders per page type (docs/06 §2) with absolute canonicals; no phone number anywhere.
  - Connects: `./urls`, `next` (`Metadata` type).
  - Verify: `npm run lint`
- [ ] **T9.3** `[CODE]` `src/lib/seo/jsonld.ts` + `tests/unit/jsonld.test.ts`
  - Purpose: `ProfessionalService`, `WebSite`, `Service`, `BreadcrumbList` builders. Never `Notary`, `LegalService`, `Attorney` or `GovernmentOrganization`. `telephone` only when `BUSINESS_PHONE_E164` exists.
  - Connects: `./urls`, `@/data/site`.
  - Verify: `npx vitest run tests/unit/jsonld.test.ts`

### T9.B · Trust pages first (Razorpay KYC needs them live)

- [ ] **T9.4** `[CODE]` `src/views/legal-page.tsx`
  - Purpose: `renderLegalPage({ lang, doc })`: H1, version/updated line, sections, breadcrumbs.
  - Connects: `LegalDocument`, `@/components/layout/*`.
  - Verify: `npm run lint`
- [ ] **T9.5** `[CODE]` `src/app/(site)/legal/disclaimer/page.tsx`
  - Purpose: Disclaimer page + `metadata`.
  - Connects: `@/views/legal-page`, `@/content/en/legal/disclaimer`, `@/lib/seo/metadata`.
  - Verify: `npm run build`
- [ ] **T9.6** `[CODE]` `src/app/(site)/legal/privacy/page.tsx`
  - Purpose: Privacy Notice page + `metadata`.
  - Connects: `@/views/legal-page`, `@/content/en/legal/privacy`.
  - Verify: `npm run build`
- [ ] **T9.7** `[CODE]` `src/app/(site)/legal/terms/page.tsx`
  - Purpose: Terms page + `metadata`.
  - Connects: `@/views/legal-page`, `@/content/en/legal/terms`.
  - Verify: `npm run build`
- [ ] **T9.8** `[CODE]` `src/app/(site)/legal/refund-policy/page.tsx`
  - Purpose: Refund and cancellation page + `metadata`.
  - Connects: `@/views/legal-page`, `@/content/en/legal/refund`.
  - Verify: `npm run build`
- [ ] **T9.9** `[CODE]` `src/app/(site)/legal/service-delivery/page.tsx`
  - Purpose: Service delivery page + `metadata`.
  - Connects: `@/views/legal-page`, `@/content/en/legal/service-delivery`.
  - Verify: `npm run build`
- [ ] **T9.10** `[CODE]` `src/app/(site)/legal/grievance/page.tsx`
  - Purpose: Grievance page + `metadata`.
  - Connects: `@/views/legal-page`, `@/content/en/legal/grievance`.
  - Verify: `npm run build`
- [ ] **T9.11** `[CODE]` `src/views/about.tsx`
  - Purpose: `renderAbout({ lang })`.
  - Connects: `about.ts`, layout components.
  - Verify: `npm run lint`
- [ ] **T9.12** `[CODE]` `src/app/(site)/about/page.tsx`
  - Purpose: About page + `metadata`.
  - Connects: `@/views/about`.
  - Verify: `npm run build`
- [ ] **T9.13** `[CODE]` `src/views/contact.tsx`
  - Purpose: `renderContact({ lang })`: address, hours, emails, business phone only via the constant.
  - Connects: `contact.ts`, `@/data/site`.
  - Verify: `npm run lint`
- [ ] **T9.14** `[CODE]` `src/app/(site)/contact/page.tsx`
  - Purpose: Contact page + `metadata`.
  - Connects: `@/views/contact`.
  - Verify: `npm run build`
- [ ] **T9.15** `[CODE]` `src/app/(site)/layout.tsx`
  - Purpose: `metadataBase`, title template, OG defaults (`en_IN`), `robots: { index: true, follow: true }`; render `<GaConsentDefault />`, `<Analytics />`, `<WebVitals />`. Keep `ensureStatic = 'navigation'`.
  - Connects: T8.3–T8.5, `@/lib/seo/metadata`.
  - Verify: `npm run build && npm run check:budgets`
- [ ] **T9.16** `[CODE]` `src/app/(site)/not-found.tsx`
  - Purpose: Site 404 inside the site chrome (`common.notFound`).
  - Connects: `@/content/en/common`.
  - Verify: `npm run build`
- [ ] **T9.17** `[CODE]` `src/app/(site)/error.tsx`
  - Purpose: Client error boundary with a retry button and the support email.
  - Connects: `@/components/ui/*`.
  - Verify: `npm run build`
- [ ] **T9.18** `[MANUAL-SETUP]` DNS and Vercel domains
  - Purpose: Apex and `www` (308 → apex) and `studio` on Vercel; Search Console TXT record.
  - Connects: `next.config.ts` host redirects.
  - Verify: `curl.exe -sI https://www.telanganaenotary.com/` shows `308` to `https://telanganaenotary.com/`
- [ ] **T9.19** `[MANUAL-SETUP]` Sanity production
  - Purpose: Add CORS `https://studio.telanganaenotary.com` (credentials on). Seed production: `$env:NEXT_PUBLIC_SANITY_DATASET='production'; npx sanity exec scripts/seed-core-services.ts --with-user-token`. Create the production webhook → `https://telanganaenotary.com/api/revalidate`.
  - Connects: T4.16, T4.17.
  - Verify: `npm run check:public-content`
- [ ] **T9.20** `[MANUAL-SETUP]` Vercel Production env + first production deploy
  - Purpose: Production scope: every variable available now, `NEXT_PUBLIC_SANITY_DATASET=production`, `NEXT_PUBLIC_SITE_URL=https://telanganaenotary.com`; deploy `main`.
  - Connects: `src/lib/env/server.ts` production checks.
  - Verify: `curl.exe -sI https://telanganaenotary.com/legal/privacy` shows `200`
- [ ] **T9.21** `[MANUAL-SETUP]` Razorpay KYC (owner)
  - Purpose: Submit KYC with the live policy URLs (docs/05 §8).
  - Connects: T9.5–T9.14.
  - Verify: Razorpay dashboard shows KYC "Under review".

### T9.C · Home and services

- [ ] **T9.22** `[CODE]` `src/views/home.tsx`
  - Purpose: `renderHome({ lang, services })` per docs/02 §4.2 (service cards, trust strip, JSON-LD `ProfessionalService` + `WebSite`).
  - Connects: `home.ts`, `@/components/services/service-card`, `@/components/seo/json-ld`, `@/lib/seo/jsonld`.
  - Verify: `npm run lint`
- [ ] **T9.23** `[CODE]` `src/app/(site)/page.tsx`
  - Purpose: Fetch `listAll()` from the container and render `renderHome`.
  - Connects: `@/lib/container`, `@/views/home`.
  - Verify: `npm run build`
- [ ] **T9.24** `[CODE]` `src/content/en/home.ts`
  - Purpose: Remove the now-unused `placeholder` key.
  - Connects: T3.11, T9.23.
  - Verify: `npm run lint`
- [ ] **T9.25** `[CODE]` `src/views/services-index.tsx`
  - Purpose: `renderServicesIndex({ lang, services })`.
  - Connects: `services-static.ts`, `ServiceCard`.
  - Verify: `npm run lint`
- [ ] **T9.26** `[CODE]` `src/app/(site)/services/page.tsx`
  - Purpose: `/services` page + `metadata`.
  - Connects: `@/lib/container`, `@/views/services-index`.
  - Verify: `npm run build`
- [ ] **T9.27** `[CODE]` `src/views/service-detail.tsx`
  - Purpose: `renderServiceDetail({ lang, service })`: breadcrumbs, `ServiceHero`, `StatutoryNote`, `ServiceDescription`, `FeeGuidance`, `RequiredProofs`, `ServiceFaq`, `PausedNotice` or `ServiceFormLoader` at `#request`, JSON-LD `Service` + `BreadcrumbList`.
  - Connects: T8.14–T8.23, T8.53, `@/lib/seo/jsonld`.
  - Verify: `npm run lint`
- [ ] **T9.28** `[CODE]` `src/app/(site)/services/[slug]/page.tsx`
  - Purpose: `generateStaticParams()` = `SERVICE_KEYS`; `notFound()` first for unknown slugs; `generateMetadata` (`seo.title` ?? fallback).
  - Connects: `@/lib/container`, `@/views/service-detail`, `@/lib/seo/metadata`.
  - Verify: `npm run build && npm run check:budgets`

### T9.D · Documents

- [ ] **T9.29** `[CODE]` `src/views/documents-hub.tsx`
  - Purpose: `renderDocumentsHub({ lang })`: `CatalogueSearch` + kind tabs/links with counts.
  - Connects: `documents.ts`, `@/components/catalogue/catalogue-search`.
  - Verify: `npm run lint`
- [ ] **T9.30** `[CODE]` `src/app/(site)/documents/page.tsx`
  - Purpose: `/documents` page + `metadata`.
  - Connects: `@/views/documents-hub`.
  - Verify: `npm run build`
- [ ] **T9.31** `[CODE]` `src/views/documents-kind.tsx`
  - Purpose: `renderDocumentsKind({ lang, kind })` with `CategoryList`.
  - Connects: `@/components/catalogue/category-list`, `@/data/catalogue`.
  - Verify: `npm run lint`
- [ ] **T9.32** `[CODE]` `src/app/(site)/documents/[kind]/page.tsx`
  - Purpose: `generateStaticParams()` from `CATALOGUE_KIND_SEGMENTS` (4); `notFound()` first; `generateMetadata`.
  - Connects: `@/views/documents-kind`.
  - Verify: `npm run build`
- [ ] **T9.33** `[CODE]` `src/views/documents-category.tsx`
  - Purpose: `renderDocumentsCategory({ lang, category, items })`: intro, `ItemRow` list with anchors, breadcrumbs JSON-LD.
  - Connects: `@/components/catalogue/item-row`, `@/lib/seo/jsonld`.
  - Verify: `npm run lint`
- [ ] **T9.34** `[CODE]` `src/app/(site)/documents/[kind]/[category]/page.tsx`
  - Purpose: `generateStaticParams()` from `categorySlugsByKind()` (30); `notFound()` first; `generateMetadata`.
  - Connects: `@/views/documents-category`, `@/data/catalogue`.
  - Verify: `npm run build && npm run check:budgets`

### T9.E · MeeSeva and NRI

- [ ] **T9.35** `[CODE]` `src/views/meeseva-index.tsx`
  - Purpose: `renderMeeSevaIndex({ lang })` with `DepartmentGrid` and the static note.
  - Connects: `meeseva.ts`, `@/components/meeseva/department-grid`.
  - Verify: `npm run lint`
- [ ] **T9.36** `[CODE]` `src/app/(site)/meeseva-checklist/page.tsx`
  - Purpose: `/meeseva-checklist` page + `metadata`.
  - Connects: `@/views/meeseva-index`.
  - Verify: `npm run build`
- [ ] **T9.37** `[CODE]` `src/views/meeseva-department.tsx`
  - Purpose: `renderMeeSevaDepartment({ lang, department })`: services with static checklists, reviewed-on date, link to the MeeSeva service form.
  - Connects: `MEESEVA_DEPARTMENTS`, `meeseva.ts`.
  - Verify: `npm run lint`
- [ ] **T9.38** `[CODE]` `src/app/(site)/meeseva-checklist/[department]/page.tsx`
  - Purpose: `generateStaticParams()` = `MEESEVA_DEPARTMENT_IDS` (9); `notFound()` first; `generateMetadata`.
  - Connects: `@/views/meeseva-department`.
  - Verify: `npm run build`
- [ ] **T9.39** `[CODE]` `src/views/nri.tsx`
  - Purpose: `renderNri({ lang })`: NRI-relevant catalogue items and service links.
  - Connects: `nri.ts`, `@/data/catalogue` (`nriRelevant`).
  - Verify: `npm run lint`
- [ ] **T9.40** `[CODE]` `src/app/(site)/nri-services/page.tsx`
  - Purpose: `/nri-services` page + `metadata`.
  - Connects: `@/views/nri`.
  - Verify: `npm run build`

### T9.F · Metadata routes and static assets

- [ ] **T9.41** `[CODE]` `src/app/robots.ts`
  - Purpose: Allow all; disallow `/studio` and `/api`; sitemap URL.
  - Connects: `@/lib/seo/urls`.
  - Verify: `npm run build`
- [ ] **T9.42** `[CODE]` `src/app/sitemap.ts`
  - Purpose: The 64 URLs from `allPublicPaths()`, no `/studio`; service entries use `_updatedAt`.
  - Connects: `@/lib/seo/urls`, `@/lib/container`.
  - Verify: `npm run build && npm run check:budgets`
- [ ] **T9.43** `[CODE]` `src/app/manifest.ts`
  - Purpose: Name, short name, theme colours from docs/02 tokens, static icons.
  - Verify: `npm run build`
- [ ] **T9.44** `[CODE]` `src/app/icon.svg`
  - Purpose: Static SVG favicon (text wordmark mark until the owner's logo arrives).
  - Connects: docs/02 §3.
  - Verify: `npm run build`
- [ ] **T9.45** `[MANUAL-SETUP]` Brand assets (design tool)
  - Purpose: Export `public/brand/logo.svg` (≤ 6 KB), `public/brand/logo-mark.svg`, `src/app/apple-icon.png` (180×180) and `src/app/opengraph-image.png` (1200×630), pre-optimised.
  - Connects: JSON-LD `logo`/`image`, layout OG defaults.
  - Verify: `npm run build && npm run check:forbidden:build`

---

## Phase 10 · E2E, QA, legal freeze, launch, handover (Day 5)

### T10.A · E2E harness and suites

- [ ] **T10.1** `[MANUAL-SETUP]` Playwright browsers
  - Purpose: `npx playwright install chromium` on the dev machine.
  - Connects: T10.2 onward.
  - Verify: `npx playwright --version`
- [ ] **T10.2** `[CODE]` `playwright.config.ts`
  - Purpose: `testDir: tests/e2e`, `baseURL: http://localhost:3000`, `webServer: npm run start` (after `npm run build`), dev fallbacks (Console adapters, Turnstile test keys).
  - Connects: `@playwright/test`.
  - Verify: `npx playwright test --list`
- [ ] **T10.3** `[CODE]` `tests/e2e/redirects.spec.ts`
  - Purpose: Unknown service, kind, category and department params return 308 to the parent; deeper paths under known values go to that value.
  - Connects: `src/lib/seo/unknown-param-redirects.ts`.
  - Verify: `npx playwright test tests/e2e/redirects.spec.ts`
- [ ] **T10.4** `[CODE]` `package.json`
  - Purpose: Add `"test:e2e": "playwright test"`.
  - Connects: tech.md §7.
  - Verify: `npm run test:e2e`
- [ ] **T10.5** `[CODE]` `tests/e2e/headers.spec.ts`
  - Purpose: Security headers and CSP on `/`, `/services/affidavit`, `/studio`, `/api/enquiry` (docs/04 §5); GA4 hosts only in the public CSP; `/studio` has `noindex, nofollow, noarchive` and `no-store`.
  - Verify: `npx playwright test tests/e2e/headers.spec.ts`
- [ ] **T10.6** `[CODE]` `tests/e2e/seo.spec.ts`
  - Purpose: `robots.txt`, sitemap has 64 URLs and no `/studio`, one canonical and one H1 per page, JSON-LD parses, no banned schema types.
  - Verify: `npx playwright test tests/e2e/seo.spec.ts`
- [ ] **T10.7** `[CODE]` `tests/e2e/axe.spec.ts`
  - Purpose: `@axe-core/playwright` on every sitemap URL: 0 serious or critical.
  - Verify: `npx playwright test tests/e2e/axe.spec.ts`
- [ ] **T10.8** `[CODE]` `tests/e2e/forms.spec.ts`
  - Purpose: All 8 services submit end to end; 422 field errors with the error summary; honeypot gives a silent 200; keyboard-only run of the e-Bond stepper; `?item=` prefill.
  - Connects: T7.2 fixture, T8.39–T8.53.
  - Verify: `npx playwright test tests/e2e/forms.spec.ts`
- [ ] **T10.9** `[CODE]` `tests/e2e/fallback.spec.ts`
  - Purpose: Intercept `/api/enquiry` with 503 → summary dialog, Copy and `mailto:`; 429 → retry message with summary.
  - Verify: `npx playwright test tests/e2e/fallback.spec.ts`
- [ ] **T10.10** `[CODE]` `tests/e2e/revalidate.spec.ts`
  - Purpose: `/api/revalidate`: wrong content type → rejected, bad signature → 401, stale timestamp → 401, non-`coreService` → 400 (signed with the local secret).
  - Verify: `npx playwright test tests/e2e/revalidate.spec.ts`
- [ ] **T10.11** `[CODE]` `tests/e2e/no-pii.spec.ts`
  - Purpose: Rendered HTML of every sitemap URL has no mobile-number pattern except the business number, no `wa.me`, and no `SANITY_API_` strings.
  - Verify: `npx playwright test tests/e2e/no-pii.spec.ts`
- [ ] **T10.12** `[CODE]` `.github/workflows/ci.yml`
  - Purpose: Add `npx playwright install --with-deps chromium` and `npm run test:e2e` after the build steps.
  - Connects: T10.4.
  - Verify: `npm run test:e2e`
- [ ] **T10.13** `[MANUAL-SETUP]` Manual accessibility pass
  - Purpose: 320 px reflow, 200 % zoom, NVDA + Chrome and TalkBack + Chrome Android on the e-Bond and MeeSeva flows (docs/02 §7).
  - Verify: Findings list is empty or fixed (each fix is its own one-file `[CODE]` subtask, numbered T10.13a, T10.13b…).

### T10.B · Performance budgets

- [ ] **T10.14** `[CODE]` `lighthouserc.json`
  - Purpose: LHCI on `/`, `/services/e-bond-paper`, `/documents/affidavits/identity-name-civil-status`, `/meeseva-checklist/revenue`, mobile preset, assertions from docs/06 §6.
  - Connects: `@lhci/cli`.
  - Verify: `npx lhci autorun`
- [ ] **T10.15** `[CODE]` `package.json`
  - Purpose: Add `"check:lhci": "lhci autorun"`.
  - Verify: `npm run check:lhci`
- [ ] **T10.16** `[CODE]` `.github/workflows/ci.yml`
  - Purpose: Add the LHCI step after e2e.
  - Connects: T10.15.
  - Verify: `npm run check:lhci`

### T10.C · Legal freeze and GA4

- [ ] **T10.17** `[MANUAL-SETUP]` Counsel review
  - Purpose: docs/05 §2 and §6 copy, legal pages, statutory notes, BCI gate, §10 questions (incl. Q6 Rule 8(3) and Q8 GA4 banner). Each requested change is its own one-file `[CODE]` subtask (T10.17a, T10.17b…).
  - Verify: Written sign-off received.
- [ ] **T10.18** `[CODE]` `src/content/en/legal/versions.ts`
  - Purpose: Bump the version of every legal document whose text changed in T10.17.
  - Connects: `Consent.policyVersion` (stale tabs get "please reload").
  - Verify: `npx vitest run tests/unit/enquiry-schema.test.ts`
- [ ] **T10.19** `[CODE]` `docs/05-INDIAN-LAW-COMPLIANCE.md`
  - Purpose: Record counsel name, date and the §10 answers. Copy freeze.
  - Verify: `git diff --stat -- docs/05-INDIAN-LAW-COMPLIANCE.md`
- [ ] **T10.20** `[MANUAL-SETUP]` GA4 (owner)
  - Purpose: Property (Asia/Kolkata, INR) + web stream; 2-month retention, Signals off, no Ads link, Enhanced Measurement site search and form interactions off, data redaction (email, `q`, `item`), `enquiry_failed` custom insight, Search Console link, internal-traffic filter. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` in **Production only**.
  - Connects: T8.1–T8.5, T9.15.
  - Verify: GA4 DebugView on production shows only catalogue events, and DevTools → Cookies shows the `_ga` cookie and `/g/collect` carries `gcs=G101`.

### T10.D · Production readiness

- [ ] **T10.21** `[MANUAL-SETUP]` Cloudflare Turnstile
  - Purpose: Widget with hostnames `telanganaenotary.com` and `localhost`; production site key and secret in Vercel Production.
  - Connects: T6.14, T8.35.
  - Verify: A production test submission logs `turnstile.result` = `verified`.
- [ ] **T10.22** `[MANUAL-SETUP]` Production env complete
  - Purpose: Upstash, Resend (domain verified), WhatsApp (templates approved), caps, `WHATSAPP_CUSTOMER_COUNTRIES=IN`, kill switch, `LOG_HASH_SECRET`; Meta webhook callback moved to production. Redeploy.
  - Connects: `src/lib/env/server.ts`.
  - Verify: `npx vercel inspect https://telanganaenotary.com --json` shows region `bom1` and the `maxDuration` values.
- [ ] **T10.23** `[MANUAL-SETUP]` Failure drills on Preview
  - Purpose: Bad Resend key → 200 via WhatsApp; bad WhatsApp token → 200 via email (archive BCC received); both bad → 503 summary dialog; bad Upstash URL → degraded but working.
  - Verify: Vercel logs show one `enquiry.outcome` line per drill with the expected state.
- [ ] **T10.24** `[MANUAL-SETUP]` docs/04 §11 checklist on production
  - Purpose: `curl -I` checks on both hosts, apex `/studio` redirect, Studio login only on `studio.`, secrets absent from `.next/static`, secret-rotation dry run.
  - Verify: `curl.exe -sI https://telanganaenotary.com/studio` shows `308` to the studio host.
- [ ] **T10.25** `[MANUAL-SETUP]` Owner UAT
  - Purpose: Mailbox labels `TEN/New` → `TEN/Closed` + `[TEN-` filter; 5 test enquiries processed; Razorpay test link with the ref; one erasure (docs/05 §6.4); pause and resume a service in Studio (checks webhook → page update end to end); final fee guidance.
  - Verify: Owner sign-off by email.
- [ ] **T10.26** `[CODE]` `.github/workflows/content-backup.yml`
  - Purpose: Nightly `schedule` + `workflow_dispatch`: anonymous GROQ export of the public `coreService` documents from `production` → private artifact (no PII).
  - Connects: `vars.NEXT_PUBLIC_SANITY_PROJECT_ID`.
  - Verify: GitHub → Actions → content-backup → "Run workflow" finishes green with an artifact.
- [ ] **T10.27** `[MANUAL-SETUP]` Uptime monitor
  - Purpose: Free external monitor on `https://telanganaenotary.com/` (static, no function calls).
  - Verify: Monitor dashboard shows "Up".
- [ ] **T10.28** `[CODE]` `docs/10-OWNER-RUNBOOK.md` *(new path)*
  - Purpose: One-page owner runbook from docs/08 (daily, weekly, monthly, erasure, outages, spam flood, WhatsApp cost stop).
  - Verify: `git diff --stat -- docs/10-OWNER-RUNBOOK.md`
- [ ] **T10.29** `[MANUAL-SETUP]` Go / no-go review
  - Purpose: Every item in the docs/08 launch checklist ticked with evidence.
  - Verify: "Go" recorded with date.

### T10.E · Launch and handover

- [ ] **T10.30** `[MANUAL-SETUP]` Launch smoke test
  - Purpose: Deploy; submit one real test enquiry per service in production; then erase them from both mailboxes and the WhatsApp chat.
  - Verify: 8 admin emails, 8 archive BCCs and 8 admin WhatsApp alerts received.
- [ ] **T10.31** `[MANUAL-SETUP]` Search Console, Bing, Google Business Profile
  - Purpose: Submit the sitemap to both; create the GBP with the business phone and the site's NAP.
  - Verify: Search Console → Sitemaps shows "Success" with 64 discovered URLs.
- [ ] **T10.32** `[MANUAL-SETUP]` 4-hour watch
  - Purpose: Live logs (1-hour Hobby retention), GA4 Realtime, Vercel Usage.
  - Verify: No `enquiry.outcome` with `not_delivered`; usage far below allotments.
- [ ] **T10.33** `[MANUAL-SETUP]` Handover
  - Purpose: Remove the developer from Sanity (or downgrade to Viewer); confirm owner ownership of GitHub, Vercel, Meta, Resend, Upstash, Cloudflare and GA4; reduce developer access; rotate all production secrets; share the runbook.
  - Verify: Owner confirms in writing; Sanity members list shows the developer removed or as Viewer.
- [ ] **T10.34** `[CODE]` `docs/08-EXECUTION-PLAN-DEC31.md`
  - Purpose: Tick the launch checklist and record the launch date.
  - Verify: `git diff --stat -- docs/08-EXECUTION-PLAN-DEC31.md`
