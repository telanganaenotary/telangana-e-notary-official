# 08 · Execution Plan: 15 days to launch (Thu 17 Dec → Thu 31 Dec 2026)

Tracks: **D** = developer, **O** = owner, **L** = legal counsel, **X** = external approval (long lead). The plan assumes work on weekends and a light day on 25 Dec. Every day ends with a Preview deployment and a green CI run (`tech.md` §7, including `check:budgets`).

Revision 2 (2026-12-16): Sanity Free with public datasets (8 `coreService` only), no enquiry persistence (`NoOpEnquiryRepository` + email ledger), Vercel Hobby with ₹0 budgets, GA4 restored.

## Long-lead items: start on Day 1, track daily

| Item | Typical wait | If late |
|---|---|---|
| X · Meta Business verification → WABA → sender number → display name → 2 templates approved | 1 day to 2 weeks | Launch with **two independent admin email inboxes** in `ADMIN_ALERT_EMAIL` (for example Gmail + Zoho) as the real-time channels, `WHATSAPP_CUSTOMER_ENABLED=false`, and add WhatsApp after approval. Zero-lead-loss still holds, although both inboxes depend on Resend |
| X · Razorpay KYC (needs the live policy pages) | 2–7 days | Payments are offline anyway. Use counter UPI until activated |
| X · Resend domain DNS verification | minutes–24 h | Console adapter in Preview. Production blocked until verified |
| L · Counsel review slot on **Day 10** (book on Day 1) | — | Launch is blocked without sign-off of docs/05 §2 and §6 |
| O · Decisions: business phone number, MeeSeva authorisation, grievance officer, vendor licence no., PIN code, advocate/notary consents, logo SVG, Hobby-caveat acceptance, archive mailbox | — | Logo: text wordmark placeholder. Advocate services launch without profiles (forms only) |

---

## Day-by-day

### Day 1 · Thu 17 Dec: accounts, repo foundation
- [ ] O/D · **GitHub**: create the repository under the **owner's personal GitHub account** (Hobby cannot deploy from organisation-owned repos) and add the developer as a collaborator.
- [ ] O/D · **Vercel Hobby** account registered to the owner. Import the repo. Node 24.x. `vercel.json` = `{ "regions": ["bom1"] }` only. Domains: apex, `www` (308 → apex), `studio`. Env vars by scope (Production vs Preview/Development); mark secrets Sensitive where the plan allows. `NEXT_PUBLIC_GA_MEASUREMENT_ID` in **Production only**.
- [ ] O/D · **Sanity Free**: create the project under the **owner's** organisation (owner = Administrator; avoids lock-out). Create datasets `production` and `development`, both **public**. CORS: `https://studio.telanganaenotary.com` (credentials), `http://localhost:3000` (credentials). **No API tokens.**
- [ ] D · DNS: apex/www/studio records, `mail.` SPF/DKIM for Resend, DMARC `p=none`, Search Console TXT.
- [ ] D · Upstash Redis (region `ap-south-1`, free tier). Cloudflare Turnstile widget (hostnames: apex, localhost).
- [ ] O · **GA4 property** (time zone Asia/Kolkata, INR) + web data stream for `telanganaenotary.com`. Create the **archive mailbox** for `ADMIN_ARCHIVE_EMAIL` (2-step verification on, auto-forwarding off).
- [ ] O/X · Start Meta Business verification. Buy or choose the dedicated WhatsApp sender number. Submit `admin_new_enquiry_v1` and `customer_enquiry_ack_v1` (Utility, en) as soon as the WABA exists. Pin `WHATSAPP_GRAPH_VERSION`.
- [ ] D · Repo: move `app/` → `src/app/`, set `@/*` → `./src/*`, stricter `tsconfig` (tech.md §3), `"engines": {"node": ">=22.21"}`. Install pinned deps (`npm i -E`; tech.md §1, including `@next/third-parties@16.5.2`). Remove starter assets. ESLint `no-restricted-imports` boundaries. Scaffold `scripts/check-forbidden.mjs` and `scripts/check-budgets.mjs`. GitHub Actions CI (typecheck, lint, forbidden, budgets, unit, build).
- [ ] D · `next.config.ts`: `images: { unoptimized: true }`. Record the baseline first-load JS from `next build` (docs/06 §6).
- **Exit:** Preview deploy of an empty shell. CI green. All accounts exist and are owned by the owner.

### Day 2 · Fri 18 Dec: design foundation and Studio
- [ ] D · Route groups `(site)` and `(studio)` with two root layouts. `global-not-found.tsx` + `experimental.globalNotFound`. `ensureStatic = 'navigation'` on the site layout.
- [ ] D · Tailwind v4 `@theme` tokens (docs/02 §1.3, incl. `#0F766E` CTA and `#92400E`/`#FFFBEB` notices), Roboto Slab + Noto Sans via `next/font`, NonAffiliationStrip, Header and Footer (static service labels), SkipLink, Container, Button, Field, Alert.
- [ ] D · Embedded Studio: `sanity.config.ts` (`'use client'`, `basePath: '/studio'`), `src/app/(studio)/studio/[[...tool]]/page.tsx` with `NextStudio`, `metadata` and `viewport` re-exported from `next-sanity/studio`, **no `dynamic` export**. Host redirects (docs/04 §5).
- [ ] D · Schema `coreService` + objects (the only document type). Desk structure "8 Core Services". Guards: no create/delete/duplicate/unpublish, read-only key and slug, the public-content banner. Vision in dev only.
- [ ] D · Static **unknown-param allowlist redirects** (docs/06 §4.1) generated from the shared constants, plus e2e tests.
- [ ] O/D · Capture the vendor portal's **Category, Denomination and Relation dropdown values verbatim** → `src/data/stamp/*.ts`. Confirm PIN code, hours, licence number.
- **Exit:** Studio works on `studio.` with the 8 service items. Site chrome passes axe.

### Day 3 · Sat 19 Dec: static data entry
- [ ] D · Catalogue TS modules from the reference PDFs: 14 affidavit categories (≥300 items, caveats preserved), 5 deed + 10 agreement categories (≥150), 20 NRI titles. Re-key the items lost in text extraction (POA #1, Rental #13, Business #14, Employment #18). Category intros (original 40–80 words).
- [ ] D · `scripts/check-catalogue.ts` (counts, unique permanent IDs, slug format, every category non-empty). Wire it into CI.
- [ ] D · MeeSeva directory: 9 departments, services and checklist items, with `identityDocument` flags and `MEESEVA_REVIEWED_ON`.
- [ ] D · Draft `src/content/en/legal/*` from docs/05 (versioned).
- **Exit:** `npm run check:catalogue` green.

### Day 4 · Sun 20 Dec: service content and ISR
- [ ] D · `services-fallback.ts` (8 entries, fees `on_request` until confirmed) + Zod content schema + unit test.
- [ ] D · `SanityServiceContentRepository` (anonymous client, `useCdn: false`, `perspective: 'published'`; `'use cache'`, `cacheTag`, `cacheLife('days')`; degraded short profile), `StaticServiceContentRepository`, merge logic + unit tests. `container.ts`.
- [ ] D · Seed with `npx sanity exec scripts/seed-core-services.ts --with-user-token` (`createIfNotExists`): `development`, then `production`.
- [ ] D · `/services` and `/services/[slug]` views (no forms yet): StatutoryNote, FeeGuidance, RequiredProofs, FAQ, PausedNotice, `notFound()` first.
- [ ] D · `POST /api/revalidate` (docs/04 §3, `maxDuration = 15`). The 2 Free-plan GROQ webhooks: `production` → production URL, `development` → Preview URL. e2e: edit → publish → page updates; bad signature → 401.
- [ ] D · CI public-content check: the anonymous non-`coreService` document count is 0 on both datasets.
- **Exit:** An owner edit in Studio is visible on the next page load.

### Day 5 · Mon 21 Dec: trust pages live in production (Razorpay gate)
- [ ] D · Home page (docs/02 §4.2), About, Contact, all 6 legal pages, NRI hub (copy as drafted, pending counsel).
- [ ] D · `metadata` templates, `sitemap.ts`, `robots.ts`, JSON-LD (ProfessionalService, WebSite, Service, BreadcrumbList).
- [ ] D · **Deploy to production domain** (forms show "launching 31 Dec, email support@" until Day 14).
- [ ] O · Submit **Razorpay KYC** with the live URLs (docs/05 §8).
- **Exit:** Production URL live with policy pages. KYC submitted.

### Day 6 · Tue 22 Dec: domain layer and ports
- [ ] D · `schema.ts`: envelope + 8-member discriminated union (docs/03 §5) + error dictionary keys. `record.ts` (`EnquiryRecord`), `sanitize.ts` (incl. Aadhaar/PAN screening), `phone.ts`, `reference.ts`, `summary.ts`, `toWaParam`, `timeouts.ts`.
- [ ] D · Port interfaces (docs/03 §4). `NoOpEnquiryRepository`, memory and console adapters. **Contract test suites** that every adapter must pass (docs/07 §1).
- [ ] D · Unit tests: each service's happy path and rejections; strict-object unknown keys; phone matrix (IN 10-digit, 0-prefix, +91; AE; US; GB); sanitiser property tests (no `\n`, `\t` or 5+ spaces in WA params; ZWJ/ZWNJ kept; bidi stripped); timeout budget < `maxDuration`.
- **Exit:** ≥ 90 % line coverage on `lib/domain`.

### Day 7 · Wed 23 Dec: `/api/enquiry` and adapters
- [ ] D · Turnstile verifier (native `fetch`), Upstash rate limiter / KV (dedup, idempotency, caps), Resend gateway (admin `to` + `ADMIN_ARCHIVE_EMAIL` BCC) + React Email templates, Meta WhatsApp gateway (native `fetch`) + error mapping.
- [ ] D · Route handler pipeline (docs/01 §5) + dispatch state machine (docs/01 §6) + `after()` Stage 2. `maxDuration = 60`. Origin, size and content-type checks. Import-boundary lint for `src/app/api/**`.
- [ ] D · State-machine tests with fake gateways covering every branch: 200 accepted; 200 duplicate; 200 silent (bot); 422; 403; 429; 503 `not_delivered` (`persisted: false`).
- [ ] D · Check whether the archive BCC counts toward Resend's daily quota and update docs/01 §9.
- **Exit:** A `curl` against Preview produces an admin email, its archive BCC copy, and an admin WhatsApp (or the console adapter output).

### Day 8 · Thu 24 Dec: forms part 1
- [ ] D · Form shell (react-hook-form + `zodResolver`), PhoneField, ConsentBlock (exact docs/05 §6.2–6.3 text, notice hash), TurnstileField (viewport-lazy), honeypot, SubmitStatus, FallbackSummaryDialog (`sessionStorage`, copy, `mailto:`), idempotency key and the single safe retry.
- [ ] D · **e-Bond 5-step stepper** mirroring the portal (docs/03 §8). Notarise, Drafting and Affidavit forms. Catalogue `?item=` prefill.
- **Exit:** 4 forms submit end-to-end on Preview. Keyboard-only run passes.

### Day 9 · Fri 25 Dec (light day): forms part 2 and catalogue UI
- [ ] D · MeeSeva interactive checklist (answer every item, progress via `aria-live`) + form.
- [ ] D · BciAcknowledgementGate + Legal Suggestion, Hire an Advocate, Advocate Notice forms.
- [ ] D · `/documents` search (lazy per-kind JSON, synonyms), kind and category hubs with anchors and "Request this document" links.
- **Exit:** all 8 services accept enquiries on Preview.

### Day 10 · Sat 26 Dec: **legal freeze**, WhatsApp webhook, GA4
- [ ] L · Counsel reviews docs/05 §2 and §6 copy, the legal pages, service statutory notes, the BCI gate, and the §10 questions (incl. Q6 Rule 8(3) and Q8 GA4 banner). O/D apply the changes the same day. Bump the policy versions.
- [ ] D · `/api/whatsapp/webhook` (`maxDuration = 15`; verify, STOP opt-out, forward replies to `ADMIN_ALERT_EMAIL`).
- [ ] D · GA4 (docs/04 §10.2): consent-default `<Script beforeInteractive>` (analytics storage granted, ad storage denied) in `src/components/analytics/ga-consent-default.tsx`, rendered by `src/app/(site)/layout.tsx`, then `analytics.tsx` (`GoogleAnalytics`), `track.ts` event allowlist, `web-vitals.tsx`, `enquiry_*` events in the forms.
- [ ] O · GA4 property settings: 2-month retention, Signals off, no Ads link, site search and form interactions off, data redaction (emails, `q`, `item`), the `enquiry_failed` custom insight alert, Search Console link.
- **Exit:** counsel sign-off recorded in `docs/05` (name, date). Copy freeze. GA4 DebugView shows only catalogue events.

### Day 11 · Sun 27 Dec: security hardening and Hobby budgets
- [ ] D · Final `headers()` (public CSP incl. GA4 hosts; Studio CSP without them) and `redirects()` (both hosts + unknown params). Production env validation. Forbidden-pattern scan over `.next/` output in CI.
- [ ] D · Run the docs/04 §11 checklist. `check:budgets` must confirm: no middleware/proxy output, no `/_next/image`, no `crons`, every public route static, `maxDuration` exports present.
- [ ] D · Secret rotation dry run (Resend, WhatsApp, Upstash, webhook secrets). Confirm no secrets in client bundles (`grep` on `.next/static`).
- **Exit:** every checklist box ticked, with evidence in the PR.

### Day 12 · Mon 28 Dec: performance and SEO
- [ ] D · Lighthouse CI budgets (docs/06 §6) on 4 routes. Fix regressions. Bundle analysis of the form island.
- [ ] D · Validate JSON-LD (Rich Results Test / Schema validator). Check canonicals, titles and descriptions on all 64 URLs. Sitemap correct, `/studio` absent.
- [ ] D · Search Console and Bing prepared (DNS verified).
- **Exit:** budgets green in CI.

### Day 13 · Tue 29 Dec: accessibility and UAT
- [ ] D · axe across the sitemap (0 serious or critical). 320 px reflow. 200 % zoom. NVDA + Chrome and TalkBack + Chrome Android manual pass on the e-Bond and MeeSeva flows.
- [ ] O · UAT of the mailbox workflow: create labels `TEN/New`, `TEN/Contacted`, `TEN/Payment Link Sent`, `TEN/In Progress`, `TEN/Completed`, `TEN/Closed` and a filter that applies `TEN/New` to `[TEN-` subjects. Process 5 test enquiries `New → Closed`. Create a test Razorpay link with the `TEN-…` ref in its reference field. Run one erasure (docs/05 §6.4). Pause and resume a service in Studio.
- [ ] O · Final review of service copy and fee guidance (replace `on_request` where prices are confirmed).
- **Exit:** owner sign-off on flows and copy.

### Day 14 · Wed 30 Dec: production readiness and drills
- [ ] D · Production env complete. Production webhook and CORS verified. `vercel inspect --json` confirms region `bom1` and the `maxDuration` values. WhatsApp templates approved; send a live admin alert to the owner's number. Resend production domain verified. Archive BCC received.
- [ ] D · **Failure drills on Preview**: invalid Resend key → 200 via WhatsApp; invalid WhatsApp token → 200 via email; both broken → 503 summary dialog and GA4 `enquiry_failed` (Production GA only: verify with DebugView on a production smoke test); Upstash URL broken → degraded but working.
- [ ] D · Content backup: nightly export of the public `coreService` documents via a GitHub Action → private artifact (contains no PII).
- [ ] O · Free external uptime monitor on `https://telanganaenotary.com/` (static, no function calls).
- [ ] D/O · Go / no-go review against the launch checklist below.
- **Exit:** "Go" recorded.

### Day 15 · Thu 31 Dec: launch and handover
- [ ] D · Remove the forms placeholder. Deploy. Smoke test every service form in production with a real test submission, then erase it from both mailboxes and the WhatsApp chat.
- [ ] D · Submit the sitemap in Search Console and Bing. Create the Google Business Profile (business phone, NAP as on site).
- [ ] D · Watch live logs (1-hour Hobby retention), GA4 Realtime and the Vercel Usage page for 4 hours.
- [ ] O/D · **Handover**: remove the developer from Sanity (or downgrade to Viewer), confirm the owner owns the GitHub repo, Vercel Hobby, Meta, Resend, Upstash, Cloudflare and GA4 (developer access removed or reduced), rotate all production secrets, and share the runbook (below).
- **Exit:** live, monitored, handed over.

---

## Launch checklist (go/no-go)

- [ ] Counsel sign-off (Day 10) and all §10 answers recorded
- [ ] Business phone, grievance officer, licence number and GSTIN (if any) shown; **no personal number anywhere** (CI scan green)
- [ ] Sanity datasets public with **only** the 8 `coreService` documents (anonymous non-`coreService` count = 0); no Sanity tokens in env; CORS = studio host only
- [ ] `/studio` only on the studio host; `noindex` header present; absent from the sitemap; disallowed in robots
- [ ] All 8 services submit successfully; admin email + archive BCC + admin WhatsApp received; 503 fallback demonstrated; duplicate and idempotent behaviour demonstrated
- [ ] WhatsApp: templates approved, caps set, customer country allowlist `IN`, kill switch tested, STOP handled
- [ ] Hobby budgets: no middleware, all public routes static, no image transforms, no crons, region `bom1`, `maxDuration` set; owner has accepted the non-commercial-use caveat and knows the upgrade triggers (docs/01 §9)
- [ ] GA4: consent default verified (`_ga` cookie set, `gcs=G101`, Realtime shows the visit), PII-free events only, alert configured
- [ ] Lighthouse and axe budgets green; 64 URLs index-ready
- [ ] Razorpay KYC submitted (activation may follow launch)

## Owner runbook (one page, in `/docs` after launch)

- **Daily**: open the mailbox label `TEN/New`. Call each lead and move the email to `TEN/Contacted`. When a fee applies, create a Razorpay Payment Link in the Razorpay dashboard with the `TEN-…` ref in its reference field, send it, and move the email to `TEN/Payment Link Sent`. Move it on through `In Progress`, `Completed` and `Closed`.
- **Never** move or delete messages in the archive mailbox, except for the monthly retention clean-up or an erasure request.
- **Weekly**: check the Vercel Usage page (upgrade at 50 % of any allotment; docs/01 §9) and the GA4 `enquiry_failed` count.
- **Monthly**: retention clean-up per docs/05 §6.5 (both mailboxes).
- **Erasure request**: follow docs/05 §6.4.
- **Something broke** (alerts stop arriving, or the GA4 alert email arrives): check the Vercel status page and the live logs, and contact the developer. Customers always see a summary to email you, so leads are not lost.
- **Spam flood**: turn on Vercel Firewall Attack Challenge Mode, then contact the developer.
- **Emergency WhatsApp cost stop**: set `WHATSAPP_CUSTOMER_ENABLED=false` in Vercel and redeploy. Env changes take effect only after a redeploy.
