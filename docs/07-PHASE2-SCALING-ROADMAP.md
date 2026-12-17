# 07 · Phase 2 Scaling Roadmap (zero vendor lock-in)

Phase 2 goal: add a durable **enquiry dashboard** on standard PostgreSQL, accounts-free **Private Client Links**, secure document uploads and Telugu, without rewriting the frontend or the Zod schemas. **Sanity stays on the Free plan solely for the 8 public `coreService` documents.**

## 1. What Phase 1 already does (so Phase 2 is a swap, not a rewrite)

| Phase 1 obligation | Where |
|---|---|
| Routes and views depend only on ports, wired in `src/lib/container.ts` | structure.md §3 |
| The dispatch pipeline already calls `EnquiryRepository.create` and `updateDelivery`, bound to `NoOpEnquiryRepository` (`durable: false`) | docs/03 §4, docs/01 §5 |
| **Port contract test suites** (`tests/contract/enquiry-repository.contract.ts`, `service-content-repository.contract.ts`, `notification-gateway.contract.ts`) run against every adapter, including NoOp and in-memory ones | Execution Plan Day 6 |
| `EnquiryRecord` is vendor-neutral, with `schemaVersion: 1` and the full parsed union payload | docs/03 §4.1 |
| Stable `ref` (`TEN-…`) is the business key everywhere (emails, WhatsApp, Razorpay link reference) | docs/03 |
| Page bodies live in `src/views/*` and take `lang` | structure.md §4 |
| No Sanity types leak outside `src/lib/adapters/sanity` and `src/sanity` | lint rule |

## 2. Target architecture (Phase 2)

```text
Stage 2a (early MVP)                                   Stage 2b (if Supabase Free hits limits)
───────────────────────────────────────────           ───────────────────────────────────────────
Vercel Pro (Hobby is non-commercial; the              VPS (Mumbai) · Coolify or Dokploy
 dashboard adds dynamic, authenticated routes)          ├─ Next.js 16 (standalone Docker)
  ├─ Next.js 16 public site (static, unchanged)         ├─ PostgreSQL 17 (self-hosted)
  ├─ /admin dashboard (dynamic, auth)                   ├─ Redis 7 (rate limit, cache handler)
  └─ /api/*                                             └─ MinIO (or Cloudflare R2), ClamAV
        │ DATABASE_URL (standard Postgres URL)                 │ DATABASE_URL → local Postgres
        ▼                                                      ▼
  Supabase Free = hosted PostgreSQL ONLY            Same Prisma/Drizzle schema, same migrations
  (no Supabase Auth, no supabase-js, no RLS logic,
   no Storage, no Realtime, no Edge Functions)
                          Sanity Free (public): 8 coreService documents only, in both stages
```

## 3. Component swap table

| Concern | Phase 1 | Phase 2 | Swap mechanism |
|---|---|---|---|
| Enquiry storage | `NoOpEnquiryRepository` + email ledger (admin inbox + `ADMIN_ARCHIVE_EMAIL` BCC) | **`PrismaEnquiryRepository`** (or `DrizzleEnquiryRepository`) on PostgreSQL via a standard connection string | container binding + contract tests |
| Admin workflow | Mailbox labels (`TEN/New` … `TEN/Closed`) | `/admin` dashboard (Next.js Server Actions, `updateTag`) using a new `EnquiryAdminRepository` port (list, filter, updateStatus, notes, payment link, erase) | new routes; public pages unchanged |
| Service content | `SanityServiceContentRepository` (Sanity Free, public) | **Unchanged** | — |
| Auth | Sanity login (Studio only) | **Better Auth** or **Auth.js v5** with passkeys + TOTP, sessions in the **same PostgreSQL** (not Supabase Auth). Roles `owner`, `staff`, `advocate_partner` (sees only assigned enquiries) | new module `src/lib/auth` |
| Client access | none | **Private Client Links** (§6) | new route group `(client)` |
| Files | none (ADR-08) | Cloudflare R2 or MinIO private buckets, presigned uploads, ClamAV | new `FileStorage` port |
| Rate limit / KV | Upstash | Upstash, or self-hosted Redis via the same ports | adapter |
| Next cache | Vercel managed | Vercel managed (2a); `cacheHandlers` (Redis) + distributed tag coordination with 2+ VPS instances (2b) | `next.config.ts` |
| Payments | Manual Payment Links; ref in the link's reference field | Razorpay Payment Links API + webhook (`X-Razorpay-Signature`) updating status | new `PaymentGateway` port |
| Retention and erasure | Manual mailbox hygiene (docs/05 §6.5) | Scheduled job (VPS cron, or Vercel Cron on Pro) running domain retention rules; dashboard erase action keeping a PII-free stub for Rule 8(3) | new job + admin port |
| i18n | `en` only | `en` + `te` (`/te/*`) | dictionaries + views |

## 4. Hosting path

1. **Phase 2 start = leave Vercel Hobby.** The dashboard is commercial, dynamic and authenticated. Either upgrade the same project to **Vercel Pro** (no code change) or move to a VPS (below). See the upgrade triggers in docs/01 §9.
2. VPS option: `output: 'standalone'` Docker image (Node 24, non-root user, read-only filesystem except `/tmp`) on Coolify/Dokploy, with health check `/api/health`, zero-downtime deploys, and secrets in the platform vault (same env names).
3. **Cache Components when self-hosting**: a single instance works with the default in-memory handler. With 2+ instances, configure `cacheHandlers` backed by Redis and follow the Next.js distributed tag coordination guidance, so that `revalidateTag` from the Sanity webhook reaches every instance. Read `node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheHandlers.md` at the time of migration.
4. `after()` works on a long-running Node server. Scheduled jobs (retention) run as Coolify scheduled tasks hitting an authenticated internal route.
5. Cloudflare in front: CDN caching for static assets, WAF managed rules, rate-limit rules for `/api/*` as a second layer.
6. Observability: Loki + Grafana (or Better Stack) and Uptime Kuma. The PII-free logger and GA4 events are unchanged.
7. DNS cutover with a 300 s TTL. Keep the previous deployment live for 7 days for rollback.

## 5. Enquiry dashboard on PostgreSQL (Supabase Free → self-hosted)

### 5.1 Database rules (zero Supabase lock-in)

- Supabase is used **strictly as hosted PostgreSQL**. Allowed: the Postgres database, its connection strings, standard extensions (`pgcrypto`, `citext`). **Not allowed**: Supabase Auth, `supabase-js` / `@supabase/*` SDKs, PostgREST/auto-generated APIs, Row Level Security as the authorisation layer (authorisation stays in app code), Storage, Realtime, Edge Functions, `auth.*` or `storage.*` schema references. CI fails on any `@supabase/` dependency.
- Project region **ap-south-1 (Mumbai)**.
- Connections: `DATABASE_URL` = the Supavisor **transaction-mode pooled** URL (port 6543, with `?pgbouncer=true&connection_limit=1` for Prisma on serverless). `DIRECT_URL` = the session/direct URL, used **only** by `prisma migrate`.
- ORM: **Prisma** (`PrismaEnquiryRepository`) or **Drizzle** (`DrizzleEnquiryRepository`, with `drizzle-kit` migrations). Both use plain SQL migrations committed to the repo. Decide on the Phase 2 kickoff day. The contract suite is identical either way.
- **Supabase Free caveats to plan for**: the project is **paused after a period of inactivity**, database size is limited (500 MB), and backups are limited. Mitigations: dual delivery stays on (the email ledger continues as a second copy, so a paused database never loses a lead); if the project pauses, restore it from the Supabase dashboard; recurring pauses are a trigger for §5.4. A nightly `pg_dump` is encrypted with `age` before upload to private R2 (the dump never lands unencrypted in CI artifacts). Verify the current Free-plan limits at kickoff.

### 5.2 Schema (Prisma sketch; Drizzle equivalent allowed)

```prisma
model Enquiry {
  id            String   @id @default(cuid())
  ref           String   @unique                 // TEN-YYMMDD-XXXXX
  service       ServiceKey
  status        EnquiryStatus @default(NEW)     // NEW, CONTACTED, PAYMENT_LINK_SENT, IN_PROGRESS, COMPLETED, CLOSED
  submittedAt   DateTime
  closedAt      DateTime?
  followUpAt    DateTime?
  customer      Json?                             // null after erasure; name/phone/email encrypted with pgcrypto
  summary       Json?
  payload       Json?                             // EnquiryRecord.payload, schemaVersion inside
  schemaVersion Int
  consent       Json                              // EnquiryRecord.consent (kept as PII-free proof after erasure)
  deliveries    Delivery[]
  statusEvents  StatusEvent[]                     // full audit trail
  paymentLinks  PaymentLink[]
  adminNotes    String?
  retentionDeleteAfter DateTime?
  erasedAt      DateTime?
  erasureReason String?
  assignedToId  String?                           // advocate_partner scoping
  @@index([status, submittedAt])
}
```

### 5.3 Rollout sequence

1. **Build** `PrismaEnquiryRepository` (or Drizzle) plus `EnquiryAdminRepository`. It must pass the Phase 1 contract suite unchanged, plus new admin-port tests.
2. **Bind** it in `container.ts`. `create()` now returns `durable: true`. The zero-lead-loss rule is unchanged: admin channels still decide the HTTP status. A 503 can now say "saved, our team may be delayed" (`persisted: true`, docs/01 §6).
3. **Keep the email ledger** (`ADMIN_ALERT_EMAIL` + `ADMIN_ARCHIVE_EMAIL`) as a second copy for at least the first month.
4. **History**: Phase 1 enquiries stay in the archive mailbox. No import is needed; optionally the owner re-keys open leads into the dashboard.
5. **Retention**: switch from manual mailbox hygiene to the scheduled retention job. Update docs/05 §6.4–6.5 and the Privacy Notice (new storage location, Supabase as a processor, retention, erasure with a PII-free stub).

### 5.4 Migration Supabase Free → self-hosted PostgreSQL (one runtime env var)

Trigger: the project hits a Free-plan limit (size, pausing, connections), or the move to the VPS (§4).

1. Provision PostgreSQL 17 on the VPS (Coolify/Dokploy), private network only, TLS, daily WAL-G backups to R2.
2. Maintenance window (about 15 min): enable maintenance mode for `/admin`. Public pages and `/api/enquiry` keep working, because the email ledger still delivers.
3. `pg_dump --no-owner --no-acl --format=custom` from Supabase, then `pg_restore` to the VPS database. Verify row counts and a checksum over sorted `ref`s.
4. Change **`DATABASE_URL`** to the VPS connection string and redeploy. That is the only runtime change. (`DIRECT_URL` only matters for migrations; on the VPS set it to the same URL.)
5. Watch for 24 h, then delete the Supabase project and remove Supabase from the Privacy Notice processor list.

## 6. Private Client Links (no customer accounts)

- When the admin sets status `contacted`, the dashboard can issue a link: `https://telanganaenotary.com/c/{token}`.
- `token` is 32 random bytes (base64url). Only `SHA-256(token)` is stored, together with `enquiryId`, `expiresAt` (7 days), `maxUses`, and `revokedAt`.
- First open requires a 6-digit OTP sent to the enquiry's phone (WhatsApp utility template) or email. This gives a 10-minute session cookie (`HttpOnly`, `Secure`, `SameSite=Strict`) scoped to `/c`.
- Capabilities: view status timeline, view and download drafts, upload requested documents, view the payment link. No search and no other enquiries.
- All access is audit-logged. Links are revoked automatically on `closed`.
- The `(client)` route group is dynamic and uses nonce-based CSP via a `proxy.ts` scoped to `/c/*` only. This is allowed in Phase 2 because Hobby budgets no longer apply. Public routes stay static.

## 7. Secure document uploads

- Presigned `PUT` to a private bucket (R2 or MinIO). Allowed types: `application/pdf`, `image/jpeg`, `image/png`. Maximum 10 MB per file, 10 files per enquiry, with server-verified size and content type. Object key `enquiries/{enquiryId}/{random}.bin`.
- Quarantine bucket, then ClamAV scan, then a clean bucket. Rejected files are deleted and the client is told.
- Encryption at rest (SSE). Downloads via 60-second presigned GET after an auth check.
- **Aadhaar**: if a copy is ever genuinely required, accept only a **masked Aadhaar** (first 8 digits hidden) and say so in the UI. Never extract or store the number.
- Retention: files are deleted 30 days after the enquiry is `completed`, unless the law requires keeping them. Erasure deletes files immediately.
- DPDP: update the notice (new data category, purpose, processor) and the breach plan.

## 8. Telugu (`te`) i18n

1. Add `src/content/te/*` with identical keys. CI checks key parity.
2. Add `src/app/(site)/te/**` route files that call the same `src/views/*` with `lang: 'te'`. English URLs stay unprefixed and canonical.
3. Fonts: add Noto Sans Telugu (400/600), loaded only under `/te`.
4. Sanity `coreService` (still Free, public): convert translatable fields to `{ en, te }` objects (string and Portable Text) with a one-off migration script. `te` falls back to `en` per field. Extend the unknown-param redirect allowlists to `/te/*`.
5. Metadata: `alternates.languages` + `hreflang` for `en-IN`, `te-IN` and `x-default`.
6. Legal copy in Telugu must be reviewed by counsel. The English text prevails, as stated on each Telugu legal page.
7. QA by a native Telugu reader for clarity at a low literacy level.

## 9. Phase 2 sequencing (indicative)

| Window | Milestone |
|---|---|
| Jan 2027 | Leave Hobby (Vercel Pro or VPS). Supabase Free (hosted Postgres only) + Prisma/Drizzle adapter + contract tests green; `/admin` with Better Auth/Auth.js (owner only) |
| Feb 2027 | Bind the durable repository; email ledger kept in parallel; Razorpay webhook automation; scheduled retention job |
| Mar 2027 | VPS migration if needed (Supabase → self-hosted Postgres via `DATABASE_URL`); Private Client Links; uploads with scanning |
| Apr 2027 | Telugu launch |
| **By 13 May 2027** | DPDP Rules main commencement. Re-audit notices, consent logs, breach process, Rule 8(3) processing stubs and retention against the then-current Rules and any Board guidance |
