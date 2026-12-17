---
inclusion: always
---

# Structure: folders, naming, boundaries, i18n

## 1. Canonical tree

Phase 1 migration step: move `app/` to `src/app/`, then repoint `@/*` to `./src/*`. Root config files stay at the repo root.

```text
telangana-e-notary/
├─ .kiro/steering/                  product.md · tech.md · structure.md
├─ docs/                            01-ARCHITECTURE … 08-EXECUTION-PLAN-DEC31
├─ AGENTS.md                        Next.js agent rules (managed by `next dev`; commit it)
├─ next.config.ts                   cacheComponents, partialPrefetching, images.unoptimized, static headers() incl.
│                                   route/host-scoped CSP, static redirects() incl. unknown-slug allowlists
├─ sanity.config.ts                 'use client' · basePath '/studio' · coreService schema · structure · guards
├─ sanity.cli.ts                    CLI (cors, schema extract, `sanity exec` for seeding)
├─ vercel.json                      { "regions": ["bom1"] } ONLY. No crons (Hobby budget)
├─ scripts/
│  ├─ seed-core-services.ts         creates the 8 fixed-ID coreService docs from services-fallback.ts
│  │                                (run with `npx sanity exec … --with-user-token`; no stored token)
│  ├─ check-forbidden.mjs           forbidden-pattern scan (root files, src, public, .next)
│  ├─ check-budgets.mjs             Hobby budget assertions on the build output (tech.md §8)
│  └─ check-catalogue.ts            counts, unique IDs, slug format, category coverage
├─ public/brand/                    logo.svg · logo-mark.svg · og-default.png (1200×630, pre-optimised)
├─ src/
│  ├─ app/
│  │  ├─ (site)/                    ROOT LAYOUT #1: public site, ensureStatic='navigation'
│  │  │  ├─ layout.tsx              <html lang="en">, fonts, SkipLink, NonAffiliationStrip, Header, Footer,
│  │  │  │                          <GaConsentDefault /> (consent-default <Script beforeInteractive>) +
│  │  │  │                          <Analytics /> (production only)
│  │  │  ├─ globals.css             Tailwind v4 @import + @theme tokens (docs/02)
│  │  │  ├─ page.tsx                /
│  │  │  ├─ not-found.tsx · error.tsx
│  │  │  ├─ services/page.tsx       /services
│  │  │  ├─ services/[slug]/page.tsx                 8 params
│  │  │  ├─ documents/page.tsx      /documents (search hub)
│  │  │  ├─ documents/[kind]/page.tsx                kind index (4)
│  │  │  ├─ documents/[kind]/[category]/page.tsx     kind ∈ affidavits|deeds|agreements|nri (30 hubs)
│  │  │  ├─ meeseva-checklist/page.tsx
│  │  │  ├─ meeseva-checklist/[department]/page.tsx  9 params
│  │  │  ├─ nri-services/page.tsx
│  │  │  ├─ about/page.tsx · contact/page.tsx
│  │  │  └─ legal/{disclaimer,privacy,terms,refund-policy,service-delivery,grievance}/page.tsx
│  │  ├─ (studio)/                  ROOT LAYOUT #2: Studio only, no site chrome, no site fonts, NO analytics
│  │  │  ├─ layout.tsx
│  │  │  └─ studio/[[...tool]]/page.tsx              NextStudio; no `dynamic` export
│  │  ├─ api/                       each route exports an explicit `maxDuration` (tech.md §8)
│  │  │  ├─ enquiry/route.ts        POST only · maxDuration 60
│  │  │  ├─ revalidate/route.ts     POST only, Sanity webhook (HMAC) · maxDuration 15
│  │  │  └─ whatsapp/webhook/route.ts  GET verify + POST inbound (X-Hub-Signature-256): STOP opt-out,
│  │  │                                forward replies · maxDuration 15
│  │  ├─ robots.ts · sitemap.ts · manifest.ts
│  │  ├─ global-not-found.tsx       REQUIRED: two root layouts mean no shared 404 layout.
│  │  │                             Needs `experimental.globalNotFound: true`; imports its own CSS and fonts
│  │  └─ icon.svg · apple-icon.png · opengraph-image.png   static files only (no .tsx image generation)
│  ├─ views/                        Locale-agnostic page bodies: renderHome({ lang }) etc. (Phase 2 /te reuse)
│  ├─ components/
│  │  ├─ ui/                        Button, Card, Field, Select, Radio, Checkbox, Alert, Badge, Dialog, Accordion
│  │  ├─ layout/                    Header, Footer, NonAffiliationStrip, SkipLink, Breadcrumbs, Container
│  │  ├─ forms/                     EnquiryForm shell, per-service field groups, PhoneField, ConsentBlock,
│  │  │                             TurnstileField, SubmitStatus, FallbackSummaryDialog
│  │  ├─ services/                  ServiceCard, ServiceHero, FeeGuidance, RequiredProofs, ServiceFaq, PausedNotice
│  │  ├─ catalogue/                 CatalogueSearch (client), CategoryList, ItemRow
│  │  ├─ meeseva/                   DepartmentGrid, ChecklistInteractive (client)
│  │  ├─ compliance/                BciAcknowledgementGate (client), StatutoryNote, NotarisationNotice
│  │  ├─ analytics/                 ga-consent-default.tsx (Server Component: consent-default
│  │  │                             <Script beforeInteractive>, rendered by the (site) root layout) ·
│  │  │                             analytics.tsx (GoogleAnalytics, gated by
│  │  │                             NEXT_PUBLIC_GA_MEASUREMENT_ID) · web-vitals.tsx (useReportWebVitals → GA4)
│  │  └─ seo/                       json-ld.tsx (the only dangerouslySetInnerHTML), schema builders
│  ├─ content/en/                   Typed dictionaries (all user-facing copy that is not in Sanity)
│  │  ├─ common.ts · home.ts · about.ts · contact.ts · nri.ts · forms.ts · errors.ts · services-static.ts
│  │  └─ legal/{versions.ts, disclaimer.ts, privacy.ts, terms.ts, refund.ts, service-delivery.ts, grievance.ts}
│  ├─ data/
│  │  ├─ site.ts                    Business identity (no personal phone), hours, address, socials (none)
│  │  ├─ services-fallback.ts       Typed fallback for all 8 coreService docs (also the seed source)
│  │  ├─ catalogue/{categories.ts, affidavits.ts, deeds.ts, agreements.ts, nri.ts, index.ts}
│  │  ├─ meeseva/{departments.ts, services/*.ts}
│  │  └─ stamp/{categories.ts, denominations.ts, relations.ts}
│  ├─ lib/
│  │  ├─ ports/                     enquiry-repository.ts · service-content-repository.ts ·
│  │  │                             notification-gateway.ts · rate-limiter.ts · captcha-verifier.ts
│  │  ├─ adapters/
│  │  │  ├─ sanity/                 client.ts (anonymous, public dataset) · service-content-repository.ts
│  │  │  ├─ fallback/               static-service-content-repository.ts
│  │  │  ├─ noop/                   noop-enquiry-repository.ts   (Phase 1 binding; durable: false)
│  │  │  ├─ resend/                 email-gateway.ts
│  │  │  ├─ meta-whatsapp/          whatsapp-gateway.ts (native fetch) · errors.ts
│  │  │  ├─ upstash/                rate-limiter.ts · kv.ts
│  │  │  ├─ memory/                 rate-limiter.ts · kv.ts (dev only)
│  │  │  ├─ console/                email-gateway.ts · whatsapp-gateway.ts (dev only, redacted output)
│  │  │  └─ turnstile/              captcha-verifier.ts (native fetch)
│  │  ├─ domain/enquiry/            schema.ts · sanitize.ts · reference.ts · summary.ts · dispatch.ts · guards.ts
│  │  ├─ domain/services/           keys.ts (SERVICE_KEYS, slug map) · content-schema.ts
│  │  ├─ analytics/                 events.ts (typed, PII-free event catalogue) · track.ts (only sendGAEvent caller)
│  │  ├─ env/                       server.ts ('server-only') · public.ts
│  │  ├─ container.ts               'server-only' composition root: picks adapters from env
│  │  ├─ phone.ts · logger.ts · hash.ts · result.ts · assert-never.ts · timeouts.ts (tech.md §8 constants)
│  │  ├─ seo/                       metadata.ts · urls.ts · jsonld.ts
│  │  └─ i18n/                      locales.ts · get-dictionary.ts · types.ts
│  ├─ sanity/
│  │  ├─ env.ts                     public projectId/dataset/apiVersion (safe for the client bundle)
│  │  ├─ constants.ts               CORE_SERVICE_DOC_IDS (8 fixed IDs)
│  │  ├─ schemaTypes/               index.ts · core-service.ts · objects/*.ts   (coreService is the ONLY document type)
│  │  ├─ structure.ts               Desk: "8 Core Services" (single section)
│  │  └─ actions/                   guarded-actions.ts (removes delete/duplicate/unpublish for coreService)
│  └─ emails/                       admin-enquiry.tsx · customer-ack.tsx · shared/*.tsx
└─ tests/
   ├─ unit/                         schema, sanitize, phone, dispatch state machine, fallback merge, budgets
   ├─ contract/                     port contract suites run against every adapter (docs/07 §1)
   └─ e2e/                          forms, 404/redirects, headers/CSP, axe, robots/sitemap, no-PII-in-DOM,
                                    static cache headers on public routes
```

## 2. Naming conventions

- Files and folders: `kebab-case.ts(x)`. React components: `PascalCase` exports. Hooks: `useThing`.
- Next special files (`page.tsx`, `layout.tsx`, `route.ts`) contain wiring only and delegate to `src/views/*` or `src/lib/*`.
- Ports: `XxxRepository`, `XxxGateway`, `XxxVerifier`, `XxxLimiter` (interfaces, no implementation). Adapters: `<Vendor><Port>` (`SanityServiceContentRepository`, `NoOpEnquiryRepository`, `ResendEmailGateway`, `MetaWhatsAppGateway`).
- Sanity type names: `camelCase` (`coreService` is the only document type). Field names: `camelCase`. Document IDs: `coreService-<serviceKey>` (fixed, 8 documents).
- Catalogue IDs: `<kind>-<category>-<slugified-title>`, for example `aff-identity-name-change-adult`. IDs are permanent. Renaming a title never changes its ID.
- Enquiry reference: `TEN-YYMMDD-XXXXX` (Crockford base32, 5 random chars), for example `TEN-261217-7KQ2M`.
- Cache tags: `core-services` (all), `core-service:<serviceKey>` (one).
- Env vars: `SCREAMING_SNAKE_CASE`. Only identifiers may use `NEXT_PUBLIC_`.

## 3. Hexagonal port boundaries (dependency rule)

```text
app/ (routes)  ──►  views/ + components/  ──►  lib/domain  ◄──  lib/adapters
      │                                          ▲                  │
      └──────────►  lib/container.ts  ───────────┴──── wires ports ─┘
```

- `lib/domain/**` and `lib/ports/**` import nothing from `next/*`, `next-sanity`, `resend`, `@upstash/*`, `sanity` or React. They are pure TypeScript plus Zod and can be unit-tested without mocks of vendors.
- `lib/adapters/**` implement ports and are the **only** modules that import vendor SDKs. Every adapter file starts with `import 'server-only'`.
- Route handlers get adapters **only** from `lib/container.ts`. They never import an adapter directly.
- Components never import from `lib/adapters`, `lib/env/server` or `lib/container`. Lint enforces this with `no-restricted-imports`.
- `src/sanity/schemaTypes/**` and `sanity.config.ts` are bundled into the browser (Studio). They must not import `server-only` modules, env secrets, or `lib/adapters`.
- Phase 2 swaps adapters (Prisma/Drizzle on PostgreSQL, R2, Better Auth/Auth.js) inside `container.ts`. No route, view, component or schema changes. See docs/07.
- In Phase 1, `EnquiryRepository` is bound to `NoOpEnquiryRepository`. The dispatch pipeline still calls it, so Phase 2 only changes the binding.

## 4. i18n dictionary rules

- Locales: `en` (Phase 1, default, **unprefixed URLs**), `te` (Phase 2, served under `/te/...`). The unprefixed English URLs stay canonical permanently.
- Every user-facing string that is not CMS content lives in `src/content/<locale>/*.ts`, exported `as const` and checked with `satisfies Dictionary`. `en` is the source of truth. `te` must have identical keys, which CI checks.
- Components receive copy via props or `getDictionary(lang)`. No hard-coded user-facing strings in components, except the brand wordmark.
- Legal copy is versioned: `legal.privacy` carries `version: '2026-12-31'`. A text change bumps the version. The version string is stored in each enquiry's consent proof.
- Zod error messages are dictionary keys. The form layer translates them.
- `<html lang>` is set per root layout. Telugu blocks inside English pages use `lang="te"` on the element.
- Number, date and currency formatting goes through `Intl` with `en-IN` / `te-IN` and the `Asia/Kolkata` time zone. Rupee amounts use `₹` with Indian digit grouping (₹1,00,000).
- Sanity `coreService` content is English-only in Phase 1. Phase 2 adds `te` via field-level localisation objects (docs/07), not via duplicate documents.
