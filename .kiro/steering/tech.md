---
inclusion: always
---

# Tech: stack, standards, budgets, forbidden patterns

Read `AGENTS.md` first. This repo runs **Next.js 16.5** with `cacheComponents: true` and `partialPrefetching: true`. Before writing any Next.js code, read the matching guide in `node_modules/next/dist/docs/`. Do not rely on memory of Next 13–15 APIs.

Revision 2 (2026-12-16): Sanity is on the Free plan with public datasets holding only the 9 `coreService` documents. There is no enquiry persistence in Phase 1. Hosting is Vercel Hobby with the ₹0 budgets in §8. GA4 has been restored.

## 1. Exact stack (verified against the repo on 2026-12-15)

### Installed (keep these exact versions; do not downgrade)

| Package | Version | Notes |
|---|---|---|
| `next` | 16.5.2 | App Router, Turbopack, `cacheComponents`, `partialPrefetching`, `experimental.agentFeedback` already enabled |
| `react`, `react-dom` | 19.3.1 | **Pinned exactly.** `sanity@7.1.0` and `@sanity/vision@7.1.0` require `react ^19.3.1` |
| `tailwindcss`, `@tailwindcss/turbopack` | 4.3.3 | CSS-first config (`@theme`), loaded through the Turbopack CSS loader rule in `next.config.ts`. No `tailwind.config.*` and no PostCSS config |
| `typescript` | 5.9.3 | |
| `eslint` / `eslint-config-next` | 10.17.0 / 16.5.2 | Flat config |
| Node.js (local) | 24.18.0 | |

### To add in Phase 1 (pin exact versions with `npm i -E`)

| Package | Version | Purpose |
|---|---|---|
| `next-sanity` | 13.5.2 | Server Sanity client (`createClient`), `next-sanity/studio`, `next-sanity/webhook` (`parseBody`) |
| `sanity` | 7.1.0 | Embedded Studio (peer of next-sanity) |
| `@sanity/vision` | 7.1.0 | GROQ playground, **development only** |
| `styled-components` | 6.7.0 | Required peer of `sanity` 7. Loaded only by the `/studio` route |
| `@next/third-parties` | 16.5.2 | `GoogleAnalytics` + `sendGAEvent` (GA4). Peer range `next ^16`. The library is marked experimental, so pin it exactly |
| `zod` | 4.6.7 | Validation (v4 API) |
| `react-hook-form` / `@hookform/resolvers` | 7.93.0 / 7.0.21 | Client forms (resolvers support zod ^4) |
| `libphonenumber-js` | 1.13.18 | E.164 normalisation. Use the `min` metadata on the client and `max` on the server (mobile-type check) |
| `@upstash/ratelimit` / `@upstash/redis` | 2.2.4 / 1.41.1 | Sliding-window rate limits, dedup, idempotency, WhatsApp caps (REST over `fetch`, light) |
| `resend` | 6.45.1 | Transactional email (thin `fetch` wrapper) |
| `@react-email/components` | 1.0.12 | Email templates (also satisfies the `@react-email/render` peer of `resend`) |
| `@marsidev/react-turnstile` | 1.7.0 | Cloudflare Turnstile **widget** (client only) |
| `server-only` | 0.0.1 | Build-time guard for server modules |
| dev: `vitest` 5.1.2, `@playwright/test` 1.66.0, `@axe-core/playwright` 4.14.1, `@lhci/cli` (latest at install) | | Tests and budgets |

**Not installed on purpose:** `@sanity/client` (`next-sanity@13.5.2` brings `^7.28.0`; a second copy would double the bundle), any Meta/WhatsApp SDK, any Turnstile server SDK (both use native `fetch`), `@vercel/analytics` and `@vercel/speed-insights` (GA4 and the Search Console CWV report replace them), `sharp` (no image optimisation).

### Peer-dependency and runtime considerations (flagged)

1. **Sanity 7 needs Node ≥ 22.21** (`engines`). Set `"engines": { "node": ">=22.21" }` in `package.json` and set the Vercel project runtime to Node 24.x.
2. **React lock-step.** Sanity 7.1 declares `react ^19.3.1`. Upgrading React means checking Sanity's peer range first. Never let Dependabot bump React alone.
3. **next-sanity 13 requires `next ^16`, `react ^19.2.3`, `styled-components ^6.1`.** All satisfied.
4. **Sanity's docs conflict with Cache Components.** The official embedded-Studio guide exports `dynamic = 'force-static'` from the Studio page. With `cacheComponents: true`, the `dynamic`, `revalidate` and `runtime` segment exports are **not supported**. Omit them. The Studio page reads no request data, so it prerenders as a static shell.
5. **`revalidateTag` takes two arguments in Next 16.** The single-argument form is deprecated. The webhook handler calls `revalidateTag('core-services', { expire: 0 })`, because `updateTag` is only available in Server Actions.
6. **Middleware is renamed to Proxy (`proxy.ts`).** Phase 1 has **neither** `proxy.ts` nor `middleware.ts` (Hobby budget §8). All redirects and headers are static in `next.config.ts`.
7. **Cache Components requires the Node runtime.** Never export `runtime = 'edge'`.
8. **`maxDuration` is still a supported segment export** under Cache Components. Route handlers set it explicitly (§8).

## 2. Next.js 16 rules for this repo

- Data caching: `'use cache'` + `cacheTag()` + `cacheLife()` inside helper functions. Never put `'use cache'` directly in a Route Handler body.
- Banned segment exports: `dynamic`, `dynamicParams`, `revalidate`, `fetchCache`, `runtime`. Next 16 removed all of them under Cache Components. The `(site)` root layout exports `ensureStatic = 'navigation'`, so the build fails if any public route adds request-time work, such as `cookies()`, `headers()` or uncached fetches.
- Dynamic routes (`/services/[slug]`, `/documents/[kind]`, `/documents/[kind]/[category]`, `/meeseva-checklist/[department]`) export `generateStaticParams()` returning **every** param. Unknown params are stopped **before** they reach a function by static allowlist redirects in `next.config.ts` (docs/06 §4.1). As a second line of defence, the page calls `notFound()` as its first statement, before any `<Suspense>` boundary.
- `params` and `searchParams` are Promises. Use the global `PageProps<'/route'>` and `LayoutProps<'/route'>` helpers.
- Client Components hold only interactive islands: forms, catalogue search, the checklist, the BCI gate, the copy-summary dialog, the GA4 loader and web-vitals reporter. Everything else is a Server Component.
- Use `after()` from `next/server` for Stage 2 work (customer notifications). `after()` shares the function's `maxDuration`.
- Header and footer service links use static labels from `src/content/en/common.ts`, not Sanity data. Only `/`, `/services`, the 9 service pages and `sitemap.xml` carry the `core-services` cache tags (12 routes).

## 3. TypeScript rules

- Move to `src/` (see `structure.md`). Set `"paths": { "@/*": ["./src/*"] }`.
- Add `"noUncheckedIndexedAccess": true`, `"noImplicitOverride": true`, `"noFallthroughCasesInSwitch": true`, and `"target": "ES2022"`. Keep `strict: true`.
- No `any`. No non-null `!` on external data. No `as` casts on untrusted input; parse it with Zod.
- Model failures as values: `type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }`. Adapters never throw across a port boundary.
- Exhaustive `switch` on discriminants, using an `assertNever(x: never)` helper.
- Domain IDs are branded types: `EnquiryRef`, `ServiceKey`, `CatalogueId`, `E164`.

## 4. Zod rules (v4)

- Shared schemas live in `src/lib/domain/**/schema.ts`. Client forms and `POST /api/enquiry` import the **same** schema. The server is authoritative and re-parses everything.
- Use `z.strictObject` for every request payload, because unknown keys must be rejected.
- Enquiries use a `z.discriminatedUnion('service', [...])` with one member per `serviceKey`. Nested choices such as `purchaseFor` (self / another individual / organisation) are discriminated unions too.
- Use v4 string formats: `z.email()`, `z.iso.date()`, `z.iso.datetime()`. Phone numbers go through a `libphonenumber-js` refinement that outputs E.164.
- Every string has a `.max()`. Every array has a `.max()`. Every free-text field passes through `sanitizeText()` before dispatch (see `docs/04`).
- Error messages are dictionary keys (`'errors.phone.invalid'`), not English strings, so Telugu can be added in Phase 2.

## 5. Environment variables

Server env is parsed once in `src/lib/env/server.ts`. That file starts with `import 'server-only'` and validates with Zod. In production (`VERCEL_ENV === 'production'`), every variable marked **P** is required and a missing one fails the build. In development, missing values switch the matching adapter to its local fallback and log one warning.

The website holds **no Sanity API token**. The datasets are public, reads are anonymous, and the 9 documents are seeded with the developer's own CLI login (`sanity exec … --with-user-token`).

| Variable | Scope | P | Dev fallback | Notes |
|---|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | public | P | `http://localhost:3000` | Canonical origin |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | public | P | unset → fallback content, Studio shows a "not configured" notice | Identifier, not a secret |
| `NEXT_PUBLIC_SANITY_DATASET` | public | P | `development` | **Public** dataset holding only `coreService` documents |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | public | P | Cloudflare test key `1x00000000000000000000AA` | |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | public | | unset → GA4 not loaded | `G-XXXXXXXXXX`. Set **only** in the Production scope, so Preview and dev traffic never reach GA4. Ignored when `NEXT_PUBLIC_GTM_ID` is set |
| `NEXT_PUBLIC_GTM_ID` | public | | unset → GTM not loaded | `GTM-T7GTB8MF`. Production scope only. When set, GTM is the loader (GA4 is configured inside the container) and `track()` pushes `{ event, ...params }` to the dataLayer |
| `SANITY_WEBHOOK_SECRET` | server | P | unset → `/api/revalidate` returns 503 | HMAC secret for `/api/revalidate` |
| `TURNSTILE_SECRET_KEY` | server | P | test secret `1x0000000000000000000000000000000AA` | |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | server | P | in-memory limiter and KV (single process) | |
| `RESEND_API_KEY` | server | P | `ConsoleEmailGateway` (redacted) | Sending-access key restricted to the sending domain |
| `EMAIL_FROM`, `EMAIL_REPLY_TO` | server | P | defaults | `noreply@mail.telanganaenotary.com`, `support@telanganaenotary.com` |
| `ADMIN_ALERT_EMAIL` | server | P | dev inbox | 1–3 comma-separated addresses (the real-time admin email channel) |
| `ADMIN_ARCHIVE_EMAIL` | server | | unset → no BCC | One address, added as **BCC** on every admin alert. This is the ₹0 enquiry ledger (docs/04 §7) |
| `WHATSAPP_ACCESS_TOKEN` | server | W | `ConsoleWhatsAppGateway` (redacted) | Permanent System User token, `whatsapp_business_messaging` permission only |
| `WHATSAPP_PHONE_NUMBER_ID` | server | W | — | Phone Number ID of the business sender number (not the owner's personal number) |
| `WHATSAPP_ADMIN_PHONE` | server | W | — | Admin alert recipient, an Indian mobile normalised to `91XXXXXXXXXX`. May be the public business line (`BUSINESS_PHONE_E164`, owner decision); must not be the Cloud API sender. Legacy name `WHATSAPP_ADMIN_RECIPIENT` is read when unset. Never logged |
| `WHATSAPP_SENDER_PHONE` | server | | unset → self-loop guard skipped | Display number of the Cloud API sender behind `WHATSAPP_PHONE_NUMBER_ID`. If it equals `WHATSAPP_ADMIN_PHONE`, the admin WhatsApp alert is switched off and `env.whatsapp_degraded` logs `…:equals_sender` at error level |
| `WHATSAPP_API_VERSION` | server | | `v25.0` | Graph API version. Legacy name `WHATSAPP_GRAPH_VERSION` is read when unset |
| `WHATSAPP_TEMPLATE_LANG` | server | | `en` | Must stay `en` (`en_US` fails with 132001). Template names are code constants: `admin_new_enquiry_alert`, `visitor_enquiry_confirmation` (`src/lib/domain/whatsapp/templates.ts`) |
| `WHATSAPP_CUSTOMER_ENABLED` | server | | `false` | Visitor confirmations: exactly `true` enables them, any other value keeps them off. Admin alerts are unaffected |
| `WHATSAPP_CUSTOMER_COUNTRIES` | server | | `IN` | ISO-2 allowlist for paid customer auto-replies (India only by default) |
| `WHATSAPP_DAILY_CAP_CUSTOMER`, `WHATSAPP_DAILY_CAP_ADMIN` | server | | `100`, `300` | Cost circuit breakers (IST day) |
| `WHATSAPP_APP_SECRET` | server | W | unset → webhook returns 503 | Verifies `X-Hub-Signature-256` on `/api/whatsapp/webhook` |
| `WHATSAPP_VERIFY_TOKEN` | server | W | unset → webhook returns 503 | Webhook subscription handshake |

**W** = expected in production but never fails the build. A missing or malformed WhatsApp value switches that part of WhatsApp off (or uses its default) and `getServerEnv()` logs one `env.whatsapp_degraded` warning naming the variables. Resend email delivery is unaffected.
| `LOG_HASH_SECRET` | server | P | random per boot | HMAC key for hashing phone/IP in logs and Redis keys |

Constants that are **not** env vars: `SANITY_API_VERSION = '2026-12-01'`, `PRIVACY_POLICY_VERSION`, `TERMS_VERSION` (in `src/content/en/legal/versions.ts`), the provider timeouts in §8.

## 6. Forbidden patterns (CI fails on any match: `scripts/check-forbidden.mjs` runs over the repo root files, `src/`, `public/` and the built `.next/` output)

| Pattern | Why |
|---|---|
| `wa.me`, `api.whatsapp.com/send`, `whatsapp://` | No click-to-chat links |
| Any Indian mobile pattern `(\+?91[\s-]?)?[6-9]\d{9}` (not adjacent to other digits) in `src/`, `public/` or the build output | The personal number must not leak. Allow-list only explicit test fixtures under `tests/` and **one** business number (below) |
| `NEXT_PUBLIC_[A-Z_]*(TOKEN\|SECRET\|KEY)` other than `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Zero secrets in client bundles |
| `SANITY_API_` (any token variable), or a `token:` option in any website Sanity client | No Sanity tokens in Phase 1 |
| `useCdn: true` in the website Sanity client | Stale reads after a webhook |
| A Sanity client without `perspective: 'published'` | Defence in depth against drafts |
| Any Sanity schema `type: 'document'` other than `coreService`, or any `image`/`file` field | Datasets are public: public content only, no assets |
| `/aadh?aa?r/i` in any form field `name` or Zod key | No Aadhaar collection |
| `<input type="file"` | No uploads in Phase 1 |
| `proxy.ts`, `middleware.ts` (any location) | 0 Edge Middleware / Proxy invocations |
| `next/image`, `next-sanity/image`, `ImageResponse`, `opengraph-image.tsx`, `icon.tsx`, `apple-icon.tsx`, or `/_next/image` in the build output | 0 image-optimisation transforms, no dynamic image generation |
| A `crons` key in `vercel.json` | 0 cron jobs |
| `@vercel/analytics`, `@vercel/speed-insights`, any WhatsApp/Meta SDK, `@sanity/client` in `package.json` | Lean bundles; GA4 is the analytics tool |
| `sendGAEvent` or `gtag(` outside `src/lib/analytics/track.ts` and `src/components/analytics/*` | One PII-safe choke point for analytics |
| `dangerouslySetInnerHTML` outside `src/components/seo/json-ld.tsx` | XSS |
| `revalidateTag\(\s*['"][^'"]+['"]\s*\)` (single argument) | Deprecated in Next 16 |
| `export const (dynamic\|dynamicParams\|revalidate\|runtime\|fetchCache)` | Removed under Cache Components |
| `console\.(log\|info\|debug)\(` in `src/` (use `logger`) | PII-free telemetry |
| `import .* from ['"]sanity['"]`, `next-sanity/studio` or `styled-components` outside `src/sanity/**`, `sanity.config.ts` and `src/app/(studio)/**` | Keeps Studio code out of public bundles |
| Any import in `src/app/api/**` other than `next/*`, `server-only`, `next-sanity/webhook`, `src/lib/**` and `src/emails/**` | Lean route handlers (§8) |
| Words `best`, `top`, `No.1`, `number one`, `expert`, `guaranteed`, `100%`, `cheapest`, and the phrases `official website` (unless followed by `(opens the Government site)`), `official portal`, `official partner`, `official notary`, `official stamp`, `govt approved` / `govt. approved`, in `src/content/**` and `src/data/services-fallback.ts` (case-insensitive, whole word). Bare `official` is allowed | BCI Rule 36 and government-affiliation rules |

**Business contact number allowlist.** The owner's dedicated public business number (Razorpay KYC, Contact Us, footer) is declared once, as a plain string literal, in `src/data/site.ts`: `export const BUSINESS_PHONE_E164 = '+91XXXXXXXXXX';`. `check-forbidden.mjs` reads that literal and then:
- allows that number in `src/data/site.ts` only (every other file in `src/` must import the constant; a literal copy elsewhere still fails), and in `public/` and the build output in any formatting (`+91 98xxx xxxxx`, `tel:+91…`);
- fails if the constant is declared more than once or is not a plain literal;
- no longer compares it with `WHATSAPP_ADMIN_PHONE`: admin alerts may go to the public business line (owner decision). Instead it fails if `WHATSAPP_ADMIN_PHONE` (or the legacy `WHATSAPP_ADMIN_RECIPIENT`) has the same national digits as `WHATSAPP_SENDER_PHONE`, the Cloud API sender, because a sender cannot message itself. Both values are read from the scan's environment or `.env.local` (CI reads the optional GitHub Actions secrets of the same names); when either is absent the script prints a notice and skips this one assertion. Numbers are never printed. `src/lib/env/server.ts` applies the same self-loop check at runtime: it switches the admin WhatsApp alert off and logs `env.whatsapp_degraded` at error level with `…:equals_sender`, without throwing.

Until the owner provides the number, the constant is absent and every mobile-pattern match fails.

## 7. Quality gates (must pass before merge)

`npm run typecheck && npm run lint && npm run check:forbidden && npm run check:catalogue && npm run test && npm run build && npm run check:budgets && npm run test:e2e` (e2e includes axe and the Lighthouse CI budgets from `docs/06`). `check:budgets` asserts the Hobby rules in §8 against the build output.

## 8. Vercel Hobby resource budget (₹0/month)

Phase 1 runs on **Vercel Hobby**. Hobby is licensed for **personal, non-commercial use**, and this is a business website. The owner launches on Hobby knowingly, and the upgrade triggers are in `docs/01` §9. Hobby allotments (Vercel fair-use table, Nov 2026): 1,000,000 function invocations, 4 h Active CPU, 360 GB-hrs provisioned memory, 100 GB Fast Data Transfer, 10 GB Fast Origin Transfer, 5,000 image transformations per month. A Hobby team that exceeds an allotment **can be paused**, usually for up to 30 days. These rules keep usage far below the allotments:

| Rule | Implementation | Check |
|---|---|---|
| **0 Edge Middleware / Proxy invocations** | No `proxy.ts` or `middleware.ts`. Redirects and CSP/security headers are static in `next.config.ts` | forbidden-pattern scan + `.next/server/middleware*` absent |
| **0 serverless calls on public page views** | All 65 public routes prerendered (`ensureStatic = 'navigation'`). Service data cached with `cacheLife('days')` and invalidated only via `/api/revalidate`. Unknown slugs are redirected statically, so they never render on demand | build route table shows every public route as static; e2e asserts `x-vercel-cache: HIT`/`PRERENDER` on public routes |
| Known exception | `cacheLife('days')` lets each of the 12 tagged routes regenerate **in the background at most once a day** after a visit (≈ 360 invocations/month). This is the only page-view-triggered function work. Switch to `cacheLife('max')` if this must be strictly zero | documented |
| **0 image-optimisation transforms** | `images: { unoptimized: true }` in `next.config.ts`; inline SVG icons and logo; static pre-optimised WebP/PNG in `public/`; static `opengraph-image.png` | forbidden-pattern scan |
| **0 cron jobs** | `vercel.json` contains only `"regions": ["bom1"]`. No `crons` key | forbidden-pattern scan |
| **Single region** | `"regions": ["bom1"]` (Mumbai). Hobby allows exactly one function region | `vercel inspect --json` on Day 14 |
| **Explicit `maxDuration`** | `/api/enquiry` → `export const maxDuration = 60`; `/api/revalidate` → `15`; `/api/whatsapp/webhook` → `15`. Hobby maximum is 300 s | unit test reads the exports |
| **Provider timeouts** | Turnstile verify `AbortSignal.timeout(4000)`; Upstash calls 1,500 ms each; **Stage 1 providers (admin email, admin WhatsApp) 7,000 ms each**; the admin WhatsApp gets two 3,200 ms attempts with a 400 ms backoff inside that budget. Stage 2: customer email 7,000 ms, visitor WhatsApp two 8,000 ms attempts with a 400 ms backoff (hard deadline 17,000 ms). WhatsApp retries once only on a network error, timeout, HTTP 429 or 5xx, never another 4xx. Worst case: response at ≈ 17 s, Stage 2 done by ≈ 34 s, below `maxDuration = 60` | unit test on the budget constants |
| **Lean route handlers** | `/api/enquiry`, `/api/revalidate`, `/api/whatsapp/webhook` import only `next/*`, `next-sanity/webhook` (`parseBody`), and `src/lib/**`. Meta Cloud API and Turnstile siteverify use **native `fetch`**. Resend and Upstash SDKs are thin `fetch` wrappers and allowed. No Sanity client, no Studio code, no React Email in the webhook routes | import-boundary lint + function bundle size report (≤ 1 MB per handler) |
| Abuse ceiling | Rate limits and the global breaker (docs/04 §4) cap enquiry invocations. During a flood, enable Vercel Firewall Attack Challenge Mode | runbook |
| Weekly usage check | Owner checks the Vercel Usage page weekly. Upgrade at 50 % of any allotment | runbook |
