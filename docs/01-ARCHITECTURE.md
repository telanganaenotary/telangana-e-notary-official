# 01 · Architecture (finalised for Phase 1)

Status: **Approved for build** · Owner: Principal Architect · Last updated: 2026-12-16 (Revision 2)
Applies to: Next.js 16.5.2 · React 19.3.1 · Tailwind 4.3.3 · next-sanity 13.5.2 · sanity 7.1.0

### Revision 2 summary (2026-12-16)

| Change                                                                                                    | Effect                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sanity narrowed to the **Free plan**, **public** datasets, **8 `coreService` documents only**             | No PII in Sanity. No `enquiry` schema, Enquiry Tracker, Sanity write or read token, `SanityEnquiryRepository`, Studio erasure action, or retention cron           |
| `EnquiryRepository` port kept, bound to **`NoOpEnquiryRepository`**                                       | Phase 2 adds a PostgreSQL adapter without touching the pipeline (docs/07)                                                                                         |
| **Email ledger**: optional `ADMIN_ARCHIVE_EMAIL` BCC on every admin alert                                 | ₹0 append-only record of all enquiries alongside the owner's inbox                                                                                                |
| Hosting moved to **Vercel Hobby** with strict ₹0 budgets                                                  | 0 middleware, 0 function calls on public page views, 0 image transforms, 0 crons, single region `bom1`, explicit `maxDuration`, 7 s Stage-1 timeouts (tech.md §8) |
| **GA4 restored** (signed proposal): Consent Mode GA4 (analytics storage granted, ad storage denied) via `@next/third-parties/google` | Vercel Web Analytics and Speed Insights removed                                                                                                                   |

---

## 1. Audit findings and resolutions (current)

| #   | Severity     | Finding                                                                                                                                                                                                                                                                                     | Resolution                                                                                                                                                                                                                             |
| --- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | **Critical** | Sanity Free datasets are **public**: anyone can read every non-draft document.                                                                                                                                                                                                              | Sanity stores **only** the 8 public `coreService` documents. CI rejects any other document type or asset field. All enquiry PII stays out of Sanity (§5). ADR-04.                                                                      |
| A2  | **Critical** | Public pages run third-party scripts (Turnstile, GA4), and the public CSP must allow `'unsafe-inline'` scripts because nonces would force dynamic rendering. An embedded Studio on the same origin would expose the editor's Sanity session, which could be used to deface service content. | Studio is served on a **separate origin**, `studio.telanganaenotary.com/studio`, from the same deployment via static host redirects. Sanity CORS allows only that origin with credentials. No analytics in the Studio layout. ADR-05.  |
| A3  | High         | Next 16 API changes: single-argument `revalidateTag` is deprecated; Sanity's Studio guide uses `dynamic='force-static'`, which Cache Components removed; `dynamicParams` is also removed; `middleware` is now `proxy`.                                                                      | `revalidateTag('core-services', { expire: 0 })`. No banned segment exports. No `proxy.ts`. Unknown params are redirected statically (A12) with `notFound()` as backup. ADR-02.                                                         |
| A4  | High         | Brand colours fail WCAG AA as text: white on `#0D9488` is **3.74:1**, and `#D97706` on white is **3.19:1**.                                                                                                                                                                                 | CTAs use `#0F766E` (5.47:1). Amber notices use `#92400E` on `#FFFBEB` (6.84:1). docs/02.                                                                                                                                               |
| A5  | High         | Zero-lead-loss gaps: customer confirmations could precede a 503; provider "success" means accepted, not delivered; retries could duplicate; Turnstile tokens are single-use.                                                                                                                | **Two-stage dispatch**. Stage 1 (admin email + admin WhatsApp) decides the status, and Stage 2 (customer messages) runs in `after()` only after a 200. Idempotency key and 5-minute dedup in Upstash. §6.                              |
| A6  | High         | There is **no durable enquiry store** in Phase 1. If both admin channels fail, nothing is saved server-side.                                                                                                                                                                                | The 503 response carries a copyable summary, which the UI keeps in `sessionStorage` with Copy and `mailto:` actions. The admin email (plus the archive BCC) is the record of truth. Two independent admin inboxes are recommended. §6. |
| A7  | High         | WhatsApp cost and failure modes: international rates are higher than India's; pair rate limit 131056 on the single admin number; error 132018 for newlines, tabs or more than 4 spaces in parameters; promotional wording gets templates reclassified as Marketing.                         | India-only customer auto-reply by default, daily and per-phone caps, a parameter sanitiser, transactional template wording. docs/04 §8.                                                                                                |
| A8  | High         | **Vercel Hobby is for non-commercial use**, and this is a business site. Exceeding a Hobby allotment can **pause** the project, usually for up to 30 days.                                                                                                                                  | Owner accepts the TOS caveat for launch. ₹0 budgets keep usage far below the allotments (tech.md §8). Upgrade triggers and path in §9.                                                                                                 |
| A9  | Medium       | Hobby keeps runtime logs for **1 hour** and has no log drains, so log-based alerting is not possible.                                                                                                                                                                                       | Failure signals come from PII-free GA4 events (`enquiry_failed`) with a GA4 custom insight email alert, plus the admin inbox itself. §8.                                                                                               |
| A10 | Medium       | Sanity API CDN staleness: revalidation could cache stale data.                                                                                                                                                                                                                              | `useCdn: false`, `perspective: 'published'`, and `parseBody(…, true)` waits for Content Lake consistency.                                                                                                                              |
| A11 | Medium       | Studio guards on the 8 core services are UI-only.                                                                                                                                                                                                                                           | Document-action guards, fixed IDs, read-only keys, **plus** a repository merge that always returns 8 services from the typed fallback.                                                                                                 |
| A12 | Medium       | Under Cache Components, a param missing from `generateStaticParams` renders **on demand**. Bot probes of random slugs would spend function invocations.                                                                                                                                     | Static allowlist redirects in `next.config.ts` send unknown `/services/*`, `/documents/*` and `/meeseva-checklist/*` paths to their parent listing **before** any function runs (docs/06 §4.1).                                        |
| A13 | Medium       | 450+ individual catalogue pages would be thin, near-duplicate content.                                                                                                                                                                                                                      | 30 category hub pages with item anchors, plus a client-side search hub. docs/06.                                                                                                                                                       |
| A14 | Medium       | Two root layouts (site and studio) leave no shared 404.                                                                                                                                                                                                                                     | `src/app/global-not-found.tsx` + `experimental.globalNotFound: true`.                                                                                                                                                                  |
| A15 | Medium       | Razorpay KYC and Google Business Profile expect a contact number, and the personal number is forbidden.                                                                                                                                                                                     | A **separate business number**. Owner decision; it blocks Razorpay activation.                                                                                                                                                         |
| A16 | Medium       | A licensed stamp vendor may not sell above face value.                                                                                                                                                                                                                                      | Government stamp value and service charges are separate lines. Counsel to confirm. docs/05.                                                                                                                                            |
| A17 | Medium       | GA4 and DPDP: analytics processes device and usage data through Google, outside India.                                                                                                                                                                                                      | Consent Mode default: `analytics_storage` **granted** (first-party `_ga` cookie), all ad storage **denied** (2026-12-30), Google Signals and ad features off, data redaction for the `q` parameter and emails, PII-free event allowlist, Google listed as a processor. docs/04 §10, docs/05 §6.              |
| A18 | Low          | Hobby cannot deploy from repositories owned by a GitHub organisation, and a Hobby account has a single user.                                                                                                                                                                                | Repo under the **owner's personal GitHub account** with the developer as a collaborator. Vercel Hobby account registered to the owner. docs/08 Day 1.                                                                                  |
| A19 | Low          | A fallback result cached inside `'use cache'` after a Sanity outage would stay for days.                                                                                                                                                                                                    | Degraded results use a short `cacheLife` profile and self-heal in about 5 minutes. §4.3.                                                                                                                                               |
| A20 | Low          | The MeeSeva reference has 8 sections, but the brief says 9 departments.                                                                                                                                                                                                                     | Police is split out from "Police / Labour / Industries / Other". Owner to confirm. docs/03.                                                                                                                                            |

---

## 2. Architecture decision records (ADRs)

| ADR | Decision                                                                                                                                                  | Alternatives rejected                                      | Why                                                                                                                                                               |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Move to `src/` layout, `@/*` → `./src/*`                                                                                                                  | Keep root `app/`                                           | The brief mandates `src/data` and `src/content`; one root keeps lint boundaries simple                                                                            |
| 02  | **Cache Components model only**: `'use cache'` + `cacheTag` + `cacheLife`, `ensureStatic='navigation'` on the site root layout, no banned segment exports | `unstable_cache`, `dynamic` exports                        | Already enabled in the repo. `ensureStatic` makes "static-first" a build-time guarantee, which is also the Hobby "0 function calls per page view" rule            |
| 03  | **Static CSP and redirects via `next.config.ts`**, scoped by route and host. No nonces, no `proxy.ts`                                                     | Nonce CSP in `proxy.ts`                                    | Nonces force dynamic rendering, and Proxy counts against Hobby. Residual XSS risk is contained by ADR-05                                                          |
| 04  | **Sanity Free plan, public datasets `production` and `development`, only `coreService`**                                                                  | Growth plan with private dataset and enquiry storage       | ₹0 cost. With no PII in Sanity, a public dataset is appropriate. Enquiry storage moves to PostgreSQL in Phase 2 (docs/07)                                         |
| 05  | **Studio on `studio.telanganaenotary.com/studio`** (same deployment). The apex `/studio` redirects there                                                  | Same-origin `/studio`; separately hosted `*.sanity.studio` | Keeps the editor session away from public-page scripts (Turnstile, GA4) for the cost of one DNS record                                                            |
| 06  | **Two-stage notification dispatch** with the zero-lead-loss status rules                                                                                  | One `Promise.allSettled` over all 4 channels               | No "received" message before a 503, no WhatsApp spend on failed requests, low latency                                                                             |
| 07  | **Vercel Hobby**, single function region `bom1`, Node 24.x; Upstash in `ap-south-1`                                                                       | Vercel Pro from day 1; self-host from day 1                | ₹0 launch. Managed TLS, CDN, `after()` and distributed tag invalidation. Non-commercial-use caveat accepted by the owner, with upgrade triggers (§9)              |
| 08  | **No file uploads and no ID numbers in Phase 1**                                                                                                          | Uploads                                                    | Uploads add DPDP security obligations and need private storage (Phase 2)                                                                                          |
| 09  | Catalogues and the MeeSeva directory are **typed static TS modules**                                                                                      | CMS                                                        | Statutory copy stays under code review; builds stay fast                                                                                                          |
| 10  | **Hexagonal ports**: `EnquiryRepository`, `ServiceContentRepository`, `NotificationGateway` (+ `RateLimiter`, `KeyValueStore`, `CaptchaVerifier`)         | Direct SDK calls in routes                                 | Phase 2 swaps adapters without touching routes, views or schemas. Local dev runs with zero vendor accounts                                                        |
| 11  | **`NoOpEnquiryRepository` + email ledger** (`ADMIN_ALERT_EMAIL` + optional `ADMIN_ARCHIVE_EMAIL` BCC) as the Phase 1 enquiry record                       | Sanity enquiry documents; a database in Phase 1            | ₹0, no PII in a public CMS, no extra processor. The pipeline still calls the port, so Phase 2 is a binding change                                                 |
| 12  | **GA4 in Consent Mode: analytics storage granted, all ad storage denied** (first-party `_ga` cookie), via `@next/third-parties/google`, `afterInteractive`, production-only      | Vercel Web Analytics; GA4 with cookies                     | The signed proposal includes Google Analytics. Revised 2026-12-30: a denied default with no banner left GA4 reports at 0 (`gcs=G100`), so analytics storage is granted and the Privacy Notice discloses the `_ga` cookie. Whether a banner is needed is still a counsel question (docs/05 §10) |

---

## 3. System context

```text
                         ┌───────────────────────────────────────────────────┐
  Citizen / NRI browser  │       Vercel Hobby · Next.js 16 · region bom1      │
  ───────────────────────►  telanganaenotary.com: 64 prerendered routes       │
   static HTML/RSC (CDN) │   served from the CDN, 0 function calls per view   │
   Turnstile widget ─────┼──►├─ POST /api/enquiry          maxDuration 60     │
   GA4 gtag.js ──────┐   │   ├─ POST /api/revalidate       maxDuration 15     │
                     │   │   ├─ GET|POST /api/whatsapp/webhook  maxDuration 15│
  Owner (editor)     │   │   └─ studio.telanganaenotary.com/studio (static)   │
  ───────────────────┼───►      Studio root layout, no analytics              │
                     │   └───┬──────────────┬──────────────┬─────────┬────────┘
                     │       │ anonymous    │              │         │
                     │       │ GROQ read    │              │         │
                     │  ┌────▼──────────┐ ┌─▼────────┐ ┌───▼────┐ ┌──▼────────────┐
                     │  │ Sanity Free   │ │ Upstash  │ │ Resend │ │ Meta WhatsApp │
                     │  │ PUBLIC dataset│ │ Redis    │ │ email  │ │ Cloud API     │
                     │  │ 8 coreService │ │ (Mumbai) │ └───┬────┘ └───┬───────────┘
                     │  └────┬──────────┘ └──────────┘     │          │
                     │       │ GROQ webhook (HMAC)          ▼          ▼
                     │       └──────► /api/revalidate   Admin inbox   Admin WhatsApp (private)
                     │                                  + Archive BCC Customer (opt-in, India, capped)
                     ▼                                  Customer email
              Google Analytics 4 (first-party _ga cookie, ads off, PII-free events)
  Cloudflare Turnstile siteverify ◄── /api/enquiry (native fetch)
```

Trust boundaries:

1. Browser to Vercel: everything from the browser is untrusted and parsed with Zod.
2. Vercel to vendors: secrets live in server env only. Resend, Meta, Cloudflare, Upstash, Vercel and Google are DPDP processors (docs/05). Sanity holds no personal data.
3. Studio origin: the editor's Sanity session lives only on `studio.`.

---

## 4. Content flow: 8 core services (SSG + on-demand ISR)

### 4.1 Read path

```text
build / first request after invalidation
   │
   ▼
views/service-page ──► container.serviceContent.getByKey(key)
                             │
                             ▼
     SanityServiceContentRepository.listAll()      'use cache'
        cacheTag('core-services', `core-service:${key}`)
        cacheLife('days')            ← safety net; on-demand ISR is primary
        client: anonymous (no token), useCdn:false, perspective:'published', stega:false
             │
             ├─ ok ─► Zod-parse each doc ─► merge over services-fallback by serviceKey ─► always 8
             │
             └─ error / not configured ─► services-fallback (all 8)
                                           cacheLife({ stale: 60, revalidate: 300, expire: 3600 })
                                           logger.warn('sanity.fallback', { reason })
```

Only 11 routes read this data: `/`, `/services`, the 8 service pages and `sitemap.xml`. Header and footer service labels are static code, so the other 53 routes never revalidate.

### 4.2 Invalidation path (owner publishes a service edit)

```text
Owner clicks Publish in Studio (studio.telanganaenotary.com/studio)
   │
   ▼
Sanity GROQ webhook  filter: _type == "coreService"
                     projection: { _id, _type, "key": serviceKey }
   │  POST https://telanganaenotary.com/api/revalidate
   │  header: sanity-webhook-signature: t=…,v1=…
   ▼
/api/revalidate   (maxDuration 15)
   1. Reject if body > 16 KB or content-type is not JSON           → 413/415
   2. parseBody(req, SANITY_WEBHOOK_SECRET, true)                    (waits for consistency)
   3. isValidSignature false                                         → 401 (log event only)
   4. Timestamp skew > 5 min                                         → 401 (replay guard)
   5. Zod-parse projection; key ∈ SERVICE_KEYS                       → else 400
   6. revalidateTag('core-services', { expire: 0 })
      revalidateTag(`core-service:${key}`, { expire: 0 })
   7. 200 { revalidated: [...tags] }
   ▼
Next visitor to an affected route triggers one blocking re-render; the result is cached again
```

`{ expire: 0 }` is chosen over `'max'` so the owner sees an edit on the next page load. Each publish costs at most 11 function renders.

### 4.3 Edge cases handled

| Case                                  | Behaviour                                                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Sanity unconfigured locally           | Fallback content. Studio shows a "configure Sanity" notice. No build failure                                                          |
| Sanity down during build              | Build succeeds with fallback. Short `cacheLife` self-heals within about 5 minutes. Warning in build logs                              |
| Owner pauses a service                | Page stays 200 and indexable, with a PausedNotice. The form is replaced by a "temporarily unavailable" message plus the contact email |
| Draft edits                           | Never visible: drafts are private by path in Sanity, plus `perspective: 'published'` and the `!(_id in path("drafts.**"))` filter     |
| Document deleted via API              | Merge supplies the fallback. Logged as `sanity.coreService.missing`                                                                   |
| Invalid field                         | That document falls back. Logged as `sanity.coreService.invalid` (Zod issue paths only)                                               |
| Webhook payload for any other `_type` | Rejected with 400 (only `coreService` exists, and the filter excludes others)                                                         |
| Unknown slug (`/services/foo`)        | Static 308 to `/services` from `next.config.ts`. No function call                                                                     |

---

## 5. Enquiry lifecycle

```text
 Browser (Client Component form)
   1. On mount: idempotencyKey = crypto.randomUUID(); formStartedAt = Date.now()
      GA4: enquiry_started { service }
   2. User fills fields → client Zod validation (same schema as server)
   3. MeeSeva only: every checklist item must be "I have it" or "Need help"
   4. BCI gate acknowledged (advocate services only)
   5. Consent block: privacy notice (required), WhatsApp updates (optional, unticked)
   6. Turnstile token obtained (interaction-only mode)
   7. POST /api/enquiry  { ...payload, turnstileToken, idempotencyKey, hp: '', elapsedMs }
        client timeout 20 s; one automatic retry on network error with the SAME idempotencyKey
                     │
                     ▼
 /api/enquiry (Node, bom1, maxDuration 60)
   A. size ≤ 32 KB, JSON, same-origin Origin header               → 413/415/403
   B. idempotency lookup idem:{key} → cached 200 response          → replay it
   C. Zod discriminated-union parse + sanitize                     → 422 { fieldErrors }
   D. honeypot non-empty OR elapsedMs < 2500                       → 200 fake-ok (silent drop, logged)
   E. Turnstile siteverify via native fetch, timeout 4 s           → 403 on invalid token
         network error → 'unverified_outage', continue, no customer WhatsApp
   F. rate limits (IP, phone, email, global), 1.5 s per call       → 429 + Retry-After + summary
         Upstash error → fail OPEN, log 'ratelimit.degraded'
   G. dedup key (5 min) hit                                        → 200 { ref: originalRef, duplicate: true }
   H. ref = TEN-YYMMDD-XXXXX; build EnquiryRecord (consent proof included)
   I. STAGE 1 (await Promise.allSettled, each provider AbortSignal.timeout(7000)):
         • repo.create(record)             Phase 1: NoOpEnquiryRepository → { durable: false }
         • email.send(adminAlert)          to ADMIN_ALERT_EMAIL, bcc ADMIN_ARCHIVE_EMAIL (if set), full payload
         • whatsapp.send(adminTemplate)    native fetch, unless the admin cap is reached
   J. decide HTTP status (state machine §6)
   K. on 200: store idem:{key} → response (24 h); set dedup key → ref (5 min)
   L. respond
   M. after():  STAGE 2 (only when the status was 200; providers AbortSignal.timeout(7000))
         • customer email (if an email was given)
         • customer WhatsApp (opt-in ∧ Turnstile verified ∧ country allowlist (IN) ∧ caps ok ∧ mobile type)
         • one WhatsApp 131056 retry after 7 s if Stage 1 admin WhatsApp hit the pair rate limit
         • repo.updateDelivery(ref, outcomes)   Phase 1: no-op
 Browser
   GA4: enquiry_submitted { service } on 200, enquiry_failed { service, state } on 4xx/5xx
```

Admin workflow in Phase 1 is mailbox-based (docs/08 runbook). Every admin email has the subject prefix `[TEN-…]`. The owner applies labels `TEN/New → Contacted → Payment Link Sent → In Progress → Completed → Closed`. The owner creates Razorpay Payment Links in the Razorpay dashboard and puts the `TEN-…` ref in the link's reference/notes field, so payments trace back to the enquiry.

---

## 6. Zero-lead-loss state machine

```text
                    ┌──────────────┐
                    │  RECEIVED    │
                    └──────┬───────┘
          invalid ┌────────┴─────────┐ valid
       ┌──────────┤    VALIDATED     ├──────────────┐
       ▼          └──────────────────┘              ▼
  422 REJECTED                               ┌──────────────┐  bot   ┌─────────────┐
                                             │   GUARDED    ├───────►│ 200 SILENT  │
                                             └──────┬───────┘        └─────────────┘
                              limit ┌───────────────┼───────────────┐ duplicate
                                    ▼               │               ▼
                               429 THROTTLED        │        200 DUPLICATE (same ref)
                                                    ▼
                                           ┌─────────────────┐
                                           │ STAGE-1 DISPATCH│  admin email ∥ admin WhatsApp ∥ repo.create
                                           └────────┬────────┘
                         ┌──────────────────────────┴───────────────────────────┐
                         │ adminEmail accepted OR adminWA accepted              │ both admin channels failed
                         ▼                                                      ▼
                ┌──────────────────┐                              ┌───────────────────────────────┐
                │ 200 ACCEPTED     │                              │ 503 NOT_DELIVERED             │
                │ {ref}            │                              │ {ref, persisted, summary}     │
                │ → STAGE 2 after()│                              │ Phase 1: persisted = false    │
                └──────────────────┘                              └───────────────────────────────┘
                                                                   UI: "We could not send your request.
                                                                   Copy this summary and email it to
                                                                   support@… (button), quoting TEN-…"
```

Rules:

1. Only an admin email or admin WhatsApp **accepted by the provider API** counts as a real-time channel. `repo.create` never makes a 200 on its own. In Phase 1 it is a no-op (`durable: false`).
2. The admin email always contains the full sanitised enquiry and the consent proof. With `ADMIN_ARCHIVE_EMAIL` set, a BCC copy lands in the archive mailbox in the same send.
3. A 503 body always includes the plain-text summary. The UI stores it in `sessionStorage` so a refresh does not lose it, and shows Copy and `mailto:` buttons. `mailto:` goes to the business support address, never a WhatsApp link.
4. `persisted` reflects the bound repository. It is always `false` in Phase 1. In Phase 2 a durable repository can make it `true`, and the UI then says "Saved as TEN-…; our team may be delayed".
5. A 503 is **not** stored under the idempotency key or the dedup key, so a user retry re-attempts dispatch.
6. Every terminal state emits one structured log event `enquiry.outcome` (PII-free). The client sends the matching GA4 event.

---

## 7. Failure-mode matrix

| Dependency down                         | Public pages                                           | `/api/enquiry` result                                                       | Notes                                                           |
| --------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Sanity                                  | Served from cache or fallback                          | Unaffected (Sanity is not on the enquiry path)                              |                                                                 |
| Resend                                  | Unaffected                                             | 200 via admin WhatsApp. No customer or archive email                        | `delivery.adminEmail = failed` in the log                       |
| Meta WhatsApp                           | Unaffected                                             | 200 via admin email                                                         | Errors mapped (docs/04 §8)                                      |
| Resend + Meta                           | Unaffected                                             | 503 `NOT_DELIVERED` with summary                                            | GA4 `enquiry_failed` → custom insight alert                     |
| Upstash                                 | Unaffected                                             | Continues. Rate limiting fails open; dedup and idempotency skipped          | Turnstile still enforced                                        |
| Turnstile siteverify                    | The widget may fail to load and the form shows a retry | Network error → `unverified_outage`, no customer WhatsApp, strict caps      | An invalid token is always 403                                  |
| GA4 blocked (ad-blockers)               | Unaffected                                             | Unaffected                                                                  | Analytics only                                                  |
| Vercel function region                  | Static pages still served by the CDN                   | Platform 5xx. The client shows the summary dialog on any non-2xx or timeout |                                                                 |
| Vercel Hobby pause (allotment exceeded) | **Site unavailable**                                   | Unavailable                                                                 | Prevented by the tech.md §8 budgets and the §9 upgrade triggers |

---

## 8. Observability on Hobby (PII-free)

- `src/lib/logger.ts` emits JSON lines (`{ event, ref?, service?, outcome?, code?, ms }`) with an allowlist of keys. Hobby keeps runtime logs for **1 hour**, so logs are for live debugging only.
- Phone and IP values appear only as `HMAC_SHA256(LOG_HASH_SECRET, value).slice(0, 16)`.
- **GA4** (production only): `enquiry_started`, `enquiry_submitted`, `enquiry_failed` (`{ service, state }`), and `web_vitals` (`{ metric, value, rating }`) via `useReportWebVitals`. No form values, refs, phones, emails or search terms. Catalogue of events: docs/04 §10.
- **Alerting (₹0):** a GA4 custom insight emails the owner when `enquiry_failed` with `state = not_delivered` is ≥ 1 in a day. A free external uptime monitor checks `/` (static, no function invocation). The admin inbox itself shows missing alerts during business hours.
- Field Core Web Vitals come from GA4 `web_vitals` events and the Search Console CWV report (CrUX).

---

## 9. Monthly running cost, Hobby caveat and upgrade path

| Item                                | Plan                                                                                                                                                            | Cost                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Vercel                              | **Hobby** (single region `bom1`)                                                                                                                                | ₹0                            |
| Sanity                              | **Free** (2 public datasets, 2 GROQ webhooks: one per dataset, 20 seats)                                                                                        | ₹0                            |
| Upstash Redis                       | Free tier                                                                                                                                                       | ₹0                            |
| Resend                              | Free (3,000 emails/month, 100/day). Each enquiry sends 1 admin email (+ archive BCC) and up to 1 customer email. Verify whether the BCC counts toward the quota | ₹0 up to ~40–50 enquiries/day |
| Cloudflare Turnstile                | Free                                                                                                                                                            | ₹0                            |
| Google Analytics 4 + Search Console | Free                                                                                                                                                            | ₹0                            |
| Meta WhatsApp                       | Utility ₹0.115 + 18 % GST ≈ **₹0.14 per message** (India): 1 admin alert per enquiry + 1 customer ack when opted in                                             | ≈ ₹0.14–0.28 per enquiry      |
| Archive mailbox                     | A free personal mailbox dedicated to the ledger                                                                                                                 | ₹0                            |

**Hobby caveat.** Vercel licenses Hobby for personal, non-commercial projects. A business lead-generation site is commercial use, so Vercel may require an upgrade or pause the project at any time. The owner accepts this risk for launch.

**Upgrade triggers** (upgrade within the week any one occurs):

1. Vercel sends any fair-use or commercial-use notice.
2. Any Hobby allotment passes **50 %** before mid-month (weekly Usage check).
3. Razorpay activation, or the first paid campaign driving traffic.
4. Phase 2 work starts (the dashboard adds dynamic, authenticated routes).
5. More than one person needs Vercel access, or logs longer than 1 hour are needed.

**Upgrade paths** (no code change; the same env var names apply):

- **Vercel Pro**: switch the plan in place. Same project, domains and env. Optionally add more regions.
- **Low-cost VPS** (Coolify/Dokploy, Mumbai): `output: 'standalone'` Docker image, Cloudflare in front (docs/07 §4).
- **Cloudflare (OpenNext adapter)**: only after verifying Cache Components, `after()` and `revalidateTag` support in the adapter version at that time.

---

## 10. Residual risks (accepted for Phase 1)

1. **Hobby TOS / pause risk** (A8). Mitigated by the budgets and upgrade triggers, and accepted by the owner.
2. **No durable server-side enquiry store** (A6). An enquiry exists only in the admin inbox, the archive BCC and the admin WhatsApp chat. If both channels fail, it exists only on the customer's screen (summary dialog). Phase 2 adds PostgreSQL.
3. The public CSP allows `'unsafe-inline'` scripts (static rendering) and now includes GA4 hosts. Mitigated by having no user-generated HTML, a JSON-LD serialiser, a fixed third-party allowlist, and Studio isolation.
4. Provider "accepted" is not "delivered". Meta status events are logged by the WhatsApp webhook. Resend bounce webhooks are a Phase 1.5 item.
5. Legal copy must be **reviewed by a Telangana-enrolled advocate** before launch (Execution Plan Day 10).
6. Mixed-case URLs (e.g. `/Services/Affidavit`) are not normalised. `experimental.caseSensitiveRoutes` is deliberately not enabled. Accepted as low risk for Phase 1.
