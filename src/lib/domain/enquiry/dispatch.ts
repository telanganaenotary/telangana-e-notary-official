import { common } from "@/content/en/common";
import { assertNever } from "@/lib/assert-never";
import { logger } from "@/lib/logger";
import { formatInternational, toMetaTo, type E164 } from "@/lib/phone";
import type { EnquiryRepository, DeliveryReport } from "@/lib/ports/enquiry-repository";
import type { KeyValueStore } from "@/lib/ports/key-value-store";
import type {
  DeliveryOutcome,
  NotificationGateway,
  SkipReason,
  WhatsAppMessage,
  WhatsAppParam,
} from "@/lib/ports/notification-gateway";
import {
  STAGE1_PROVIDER_MS,
  STAGE2_PROVIDER_MS,
  STAGE2_WHATSAPP_MS,
  WA_ADMIN_ATTEMPT_TIMEOUT_MS,
  WA_ATTEMPT_TIMEOUT_MS,
} from "@/lib/timeouts";
import {
  WA_TEMPLATES,
  adminAlertParams,
  formatIndianWhatsAppPhone,
  normalizeIndianWhatsAppPhone,
  visitorConfirmationParams,
} from "@/lib/domain/whatsapp/templates";
import { customerWhatsAppSkipReason, istDay, type CustomerWhatsAppFacts } from "./guards";
import type { EnquiryRecord } from "./record";
import { toSummary } from "./summary";
import type { EnquiryRef } from "./reference";

// Dispatch (docs/01 A5 steps I to M, A6; docs/04 A8.4, A9).
//
// Stage 1 runs before the HTTP response: repo.create, the admin Resend email and the admin WhatsApp
// alert, together (Promise.allSettled). The response is 200 when at least one admin channel was
// accepted by its provider, else 503 with the copyable summary. repo.create never makes a 200 on its
// own (docs/01 A6 rule 1). A WhatsApp failure therefore never blocks the email or causes a 500.
//
// Stage 2 is returned as a function for the route to run in `after()`: the customer email and the
// visitor WhatsApp confirmation, together (Promise.allSettled), then repo.updateDelivery. It runs only
// after a fresh 200, so a visitor is never told "received" for an enquiry the admin never got.
// The WhatsApp client retries a transient failure once by itself; the dispatch does not retry.
// Gateways never throw, but nothing here relies on that: a rejection becomes a `failed` outcome.

export interface DispatchConfig {
  readonly adminEmails: readonly string[];
  /** ADMIN_ARCHIVE_EMAIL: BCC on the admin email only. */
  readonly archiveEmail: string | undefined;
  /** WHATSAPP_ADMIN_PHONE (Indian mobile) in E.164. Undefined while WhatsApp or the recipient is not configured. */
  readonly adminWhatsAppRecipient: E164 | undefined;
  readonly adminDailyCap: number;
  readonly customerWhatsApp: {
    readonly enabled: boolean;
    readonly countries: readonly string[];
    readonly dailyCap: number;
  };
}

export interface DispatchDeps {
  readonly repo: EnquiryRepository;
  readonly email: NotificationGateway<"email">;
  readonly whatsapp: NotificationGateway<"whatsapp">;
  readonly kv: KeyValueStore;
  readonly hmac: (value: string) => string;
  /** Server-only phone type check (src/lib/phone-type.ts), injected so this module stays client-safe. */
  readonly isAcceptedPhoneType: (e164: string, country: string) => boolean;
  readonly now: () => Date;
  readonly config: DispatchConfig;
  /** Injectable for tests. Defaults to the values in src/lib/timeouts.ts. */
  readonly timeouts?: { readonly stage1Ms: number; readonly stage2Ms: number; readonly stage2WhatsAppMs?: number };
}

export type AdminOutcomes = Pick<DeliveryReport, "adminEmail" | "adminWhatsApp">;

export interface AcceptedBody {
  readonly ok: true;
  readonly state: "accepted";
  readonly ref: EnquiryRef;
}

export interface NotDeliveredBody {
  readonly ok: false;
  readonly state: "not_delivered";
  readonly ref: EnquiryRef;
  readonly persisted: boolean;
  readonly summary: string;
}

export type DispatchResult =
  | {
      readonly status: 200;
      readonly body: AcceptedBody;
      readonly stage1: AdminOutcomes;
      /** Run inside `after()`. Never rejects. */
      readonly stage2: () => Promise<void>;
    }
  | {
      readonly status: 503;
      readonly body: NotDeliveredBody;
      readonly stage1: AdminOutcomes;
    };

const ADMIN_DAY_TTL_S = 2 * 24 * 60 * 60;
const CUSTOMER_PHONE_TTL_S = 24 * 60 * 60;

/** Contact lines left out of the admin alert's details: they are parameters of their own, or noise. */
const DETAILS_SKIP_LABELS: ReadonlySet<string> = new Set(["Name", "Phone", "Email", "Preferred language"]);

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

const at = (deps: DispatchDeps): string => deps.now().toISOString();
const skipped = (deps: DispatchDeps, reason: SkipReason): DeliveryOutcome => ({ state: "skipped", reason, at: at(deps) });
const failed = (deps: DispatchDeps, errorCode: string, retryable = false): DeliveryOutcome => ({
  state: "failed",
  errorCode,
  retryable,
  at: at(deps),
});

/**
 * Runs one provider call with a deadline. The signal is passed to the gateway, and a gateway that
 * ignores it is still cut off, so a hung provider can never hold the response.
 */
async function withDeadline(
  deps: DispatchDeps,
  ms: number,
  call: (signal: AbortSignal) => Promise<DeliveryOutcome>,
): Promise<DeliveryOutcome> {
  const signal = AbortSignal.timeout(ms);
  const deadline = new Promise<DeliveryOutcome>((resolve) => {
    signal.addEventListener("abort", () => resolve(failed(deps, "timeout")), { once: true });
  });
  const attempt = call(signal).catch((): DeliveryOutcome => failed(deps, "exception"));
  return Promise.race([attempt, deadline]);
}

function settled<T>(result: PromiseSettledResult<T>, onRejected: () => T): T {
  return result.status === "fulfilled" ? result.value : onRejected();
}

const firstName = (fullName: string): string => fullName.split(" ")[0] ?? fullName;

const waParams = (values: readonly string[]): WhatsAppParam[] => values.map((text) => ({ type: "text", text }));

/** Service label for the templates. `undefined` falls back to "General Notary Enquiry" in the builder. */
const serviceLabel = (record: EnquiryRecord): string | undefined =>
  (common.serviceLabels as Readonly<Record<string, string | undefined>>)[record.service];

/** `+91 XXXXXXXXXX` for an Indian mobile, otherwise the international format (NRI customers). */
const displayPhone = (e164: E164): string => formatIndianWhatsAppPhone(e164) ?? formatInternational(e164);

/**
 * One line for the admin alert's {{4}}: location, preferred contact and the service details, as
 * "Label: value | Label: value". The builder cleans and cuts it to 200 characters; the admin email
 * carries the full record.
 */
function detailsLine(record: EnquiryRecord): string {
  return record.summary
    .filter((line) => !DETAILS_SKIP_LABELS.has(line.label) && line.value.trim().length > 0)
    .map((line) => `${line.label}: ${line.value}`)
    .join(" | ");
}

/** `admin_new_enquiry_alert`: name, phone, service, details (docs/04 A8.2). */
function adminWhatsAppMessage(record: EnquiryRecord, to: E164): WhatsAppMessage {
  const { customer } = record;
  return {
    channel: "whatsapp",
    toE164: to,
    template: WA_TEMPLATES.adminAlert,
    params: waParams(
      adminAlertParams({
        name: customer.fullName,
        phone: displayPhone(customer.phoneE164),
        service: serviceLabel(record),
        details: detailsLine(record),
      }),
    ),
    idempotencyKey: `${record.ref}:${WA_TEMPLATES.adminAlert}`,
    // Two attempts plus the backoff fit in the Stage 1 budget that holds the HTTP response.
    attemptTimeoutMs: WA_ADMIN_ATTEMPT_TIMEOUT_MS,
  };
}

/** `visitor_enquiry_confirmation`: name, service, the same reference as the API response and emails. */
function customerWhatsAppMessage(record: EnquiryRecord): WhatsAppMessage {
  return {
    channel: "whatsapp",
    toE164: record.customer.phoneE164,
    template: WA_TEMPLATES.visitorConfirmation,
    params: waParams(
      visitorConfirmationParams({ name: record.customer.fullName, service: serviceLabel(record), ref: record.ref }),
    ),
    idempotencyKey: `${record.ref}:${WA_TEMPLATES.visitorConfirmation}`,
    attemptTimeoutMs: WA_ATTEMPT_TIMEOUT_MS,
  };
}

/** One short code per outcome for the `enquiry.delivery` log line (PII-free). */
function outcomeCode(outcome: DeliveryOutcome): string {
  switch (outcome.state) {
    case "accepted":
      return "accepted";
    case "failed":
      return `failed:${outcome.errorCode}`;
    case "skipped":
      return `skipped:${outcome.reason}`;
    default:
      return assertNever(outcome);
  }
}

// ---------------------------------------------------------------------------------------------
// Stage 1
// ---------------------------------------------------------------------------------------------

/** Admin WhatsApp daily cap (docs/04 A8.4). A store outage fails open: an admin alert matters more. */
async function adminWhatsApp(record: EnquiryRecord, deps: DispatchDeps, ms: number): Promise<DeliveryOutcome> {
  const to = deps.config.adminWhatsAppRecipient;
  if (to === undefined) return skipped(deps, "not_configured");

  const count = await deps.kv.incr(`wa:admin:day:${istDay(deps.now())}`, ADMIN_DAY_TTL_S).catch((): "degraded" => "degraded");
  if (count !== "degraded" && count > deps.config.adminDailyCap) {
    // Log once, on the first message past the cap.
    if (count === deps.config.adminDailyCap + 1) logger.event("wa.admin_cap_reached", { channel: "whatsapp", code: count });
    return skipped(deps, "daily_cap");
  }
  const message = adminWhatsAppMessage(record, to);
  return withDeadline(deps, ms, (signal) => deps.whatsapp.send(message, signal));
}

function adminEmail(record: EnquiryRecord, deps: DispatchDeps, ms: number): Promise<DeliveryOutcome> {
  const { archiveEmail, adminEmails } = deps.config;
  return withDeadline(deps, ms, (signal) =>
    deps.email.send(
      {
        channel: "email",
        to: adminEmails,
        ...(archiveEmail ? { bcc: [archiveEmail] } : {}),
        template: "admin-enquiry",
        data: { record },
        idempotencyKey: `${record.ref}:admin-enquiry`,
      },
      signal,
    ),
  );
}

async function createRecord(record: EnquiryRecord, deps: DispatchDeps, ms: number): Promise<boolean> {
  const signal = AbortSignal.timeout(ms);
  const timeout = new Promise<null>((resolve) => signal.addEventListener("abort", () => resolve(null), { once: true }));
  const result = await Promise.race([deps.repo.create(record), timeout]);
  if (result === null) {
    logger.event("enquiry.repo_failed", { ref: record.ref, code: "timeout" });
    return false;
  }
  if (!result.ok) {
    logger.event("enquiry.repo_failed", { ref: record.ref, code: result.error.kind });
    return false;
  }
  return result.value.durable;
}

/**
 * Stage 1 and the decision. 200 when the admin email or the admin WhatsApp was accepted by its
 * provider; otherwise 503 with the summary the visitor can copy or email (docs/01 A6).
 */
export async function dispatchEnquiry(record: EnquiryRecord, deps: DispatchDeps): Promise<DispatchResult> {
  const ms = deps.timeouts?.stage1Ms ?? STAGE1_PROVIDER_MS;
  const [repoResult, emailResult, waResult] = await Promise.allSettled([
    createRecord(record, deps, ms),
    adminEmail(record, deps, ms),
    adminWhatsApp(record, deps, ms),
  ]);

  const persisted = settled(repoResult, () => false);
  const stage1: AdminOutcomes = {
    adminEmail: settled(emailResult, () => failed(deps, "exception")),
    adminWhatsApp: settled(waResult, () => failed(deps, "exception")),
  };

  const delivered = stage1.adminEmail.state === "accepted" || stage1.adminWhatsApp.state === "accepted";
  if (!delivered) {
    return {
      status: 503,
      body: { ok: false, state: "not_delivered", ref: record.ref, persisted, summary: toSummary(record) },
      stage1,
    };
  }
  return {
    status: 200,
    body: { ok: true, state: "accepted", ref: record.ref },
    stage1,
    stage2: () => runStage2(record, stage1, deps),
  };
}

// ---------------------------------------------------------------------------------------------
// Stage 2
// ---------------------------------------------------------------------------------------------

async function kvAttempt<T>(call: () => Promise<T | "degraded">): Promise<T | "degraded"> {
  try {
    return await call();
  } catch {
    return "degraded";
  }
}

/**
 * docs/04 A8.4: every condition, with the store-derived ones evaluated only when needed. The number
 * must also be a valid Indian mobile (`normalizeIndianWhatsAppPhone`); anything else is skipped as
 * `phone_type` without failing the request.
 */
async function customerWhatsApp(record: EnquiryRecord, deps: DispatchDeps, whatsappMs: number): Promise<DeliveryOutcome> {
  const { customer, consent } = record;
  const { customerWhatsApp: cfg } = deps.config;
  const country = customer.phoneCountry;
  const facts: CustomerWhatsAppFacts = {
    enabled: cfg.enabled,
    httpStatus: 200,
    whatsappOptIn: consent.whatsappOptIn,
    turnstile: record.turnstile,
    duplicate: false,
    phoneTypeAccepted:
      normalizeIndianWhatsAppPhone(customer.phoneE164) !== null && deps.isAcceptedPhoneType(customer.phoneE164, country),
    country,
    allowedCountries: cfg.countries,
    // Neutral until read from the store below.
    optedOut: false,
    firstInWindow: true,
    dailyCount: 0,
    dailyCap: cfg.dailyCap,
  };
  const skip = (reason: SkipReason | null): DeliveryOutcome | null => (reason === null ? null : skipped(deps, reason));

  // Cheap checks first, so the store is only touched for a message that could really be sent.
  let early = skip(customerWhatsAppSkipReason(facts));
  if (early) return early;

  const subject = toMetaTo(customer.phoneE164); // digits only: the inbound webhook keys STOP the same way
  const optOut = await kvAttempt(async () => (await deps.kv.get(`wa:optout:${deps.hmac(subject)}`)) !== null);
  if (optOut === "degraded") return skipped(deps, "store_unavailable");
  early = skip(customerWhatsAppSkipReason({ ...facts, optedOut: optOut }));
  if (early) return early;

  const first = await kvAttempt(() => deps.kv.setIfAbsent(`wa:cust:ph:${deps.hmac(subject)}`, "1", CUSTOMER_PHONE_TTL_S));
  if (first === "degraded") return skipped(deps, "store_unavailable");
  early = skip(customerWhatsAppSkipReason({ ...facts, firstInWindow: first }));
  if (early) return early;

  const count = await kvAttempt(() => deps.kv.incr(`wa:cust:day:${istDay(deps.now())}`, ADMIN_DAY_TTL_S));
  if (count === "degraded") return skipped(deps, "store_unavailable");
  early = skip(customerWhatsAppSkipReason({ ...facts, dailyCount: count }));
  if (early) return early;

  const message = customerWhatsAppMessage(record);
  return withDeadline(deps, whatsappMs, (signal) => deps.whatsapp.send(message, signal));
}

function customerEmail(record: EnquiryRecord, deps: DispatchDeps, stage2Ms: number): Promise<DeliveryOutcome> {
  const to = record.customer.email;
  if (!to) return Promise.resolve(skipped(deps, "no_email"));
  return withDeadline(deps, stage2Ms, (signal) =>
    deps.email.send(
      {
        channel: "email",
        to: [to],
        template: "customer-ack",
        data: {
          ref: record.ref,
          service: record.service,
          serviceLabel: common.serviceLabels[record.service],
          firstName: firstName(record.customer.fullName),
          preferredLanguage: record.customer.preferredLanguage,
        },
        idempotencyKey: `${record.ref}:customer-ack`,
      },
      signal,
    ),
  );
}

/**
 * Stage 2 (docs/01 A5 step M). The customer email and the visitor WhatsApp run together, so the worst
 * case is the longer of the two (WORST_CASE_STAGE2_MS). Ends with repo.updateDelivery and one
 * `enquiry.delivery` log line.
 */
async function runStage2(record: EnquiryRecord, stage1: AdminOutcomes, deps: DispatchDeps): Promise<void> {
  try {
    const stage2Ms = deps.timeouts?.stage2Ms ?? STAGE2_PROVIDER_MS;
    const whatsappMs = deps.timeouts?.stage2WhatsAppMs ?? STAGE2_WHATSAPP_MS;

    const [emailResult, whatsappResult] = await Promise.allSettled([
      customerEmail(record, deps, stage2Ms),
      customerWhatsApp(record, deps, whatsappMs),
    ]);

    const report: DeliveryReport = {
      adminEmail: stage1.adminEmail,
      adminWhatsApp: stage1.adminWhatsApp,
      customerEmail: settled(emailResult, () => failed(deps, "exception")),
      customerWhatsApp: settled(whatsappResult, () => failed(deps, "exception")),
    };

    const update = await deps.repo.updateDelivery(record.ref, report).catch(() => null);
    if (update === null || !update.ok) logger.event("enquiry.repo_failed", { ref: record.ref, kind: "updateDelivery" });

    logger.event("enquiry.delivery", {
      ref: record.ref,
      service: record.service,
      outcome: (Object.keys(report) as (keyof DeliveryReport)[]).map((key) => `${key}=${outcomeCode(report[key])}`).join(" "),
    });
  } catch {
    logger.event("enquiry.delivery", { ref: record.ref, state: "stage2_error" }, "error");
  }
}
