import { CoreServiceContent } from "./content-schema";
import { SERVICE_KEYS, type ServiceKey } from "./keys";

// Merge of Sanity documents with the static fallback (docs/03 A3 rule 3). Pure: no I/O, no logging.
// Always returns exactly 9 services, so even a Sanity dataset edited through the API cannot break a page.
//   valid document      -> used as is, source 'sanity'
//   missing or invalid  -> fallback entry, source 'fallback', and one issue for the caller to log
// Issues carry Zod paths only, never field values (docs/01 A4.3).

export type FallbackContent = Readonly<Record<ServiceKey, Omit<CoreServiceContent, "source">>>;

export interface MergeIssue {
  readonly key: ServiceKey;
  /** `missing`: no document for the key. `invalid`: a document exists but failed validation. */
  readonly kind: "missing" | "invalid";
  /** Dotted Zod issue paths. Empty for `missing`. `(root)` marks an issue on the document itself. */
  readonly zodPaths: readonly string[];
}

export interface MergeResult {
  /** Exactly 9 entries, sorted by displayOrder, then SERVICE_KEYS order. */
  readonly services: readonly CoreServiceContent[];
  readonly issues: readonly MergeIssue[];
}

const KEY_SET: ReadonlySet<string> = new Set(SERVICE_KEYS);
const ARRAYS_NULL_AS_EMPTY: ReadonlySet<string> = new Set(["feeGuidance", "requiredProofs", "faqs"]);
const METADATA_KEYS: ReadonlySet<string> = new Set(["_id", "_type", "_rev", "_createdAt", "_updatedAt"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** GROQ returns null for unset optional fields. The schema models those as absent. */
function dropNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(dropNulls);
  if (!isRecord(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (v !== null) out[k] = dropNulls(v);
  }
  return out;
}

function normalise(doc: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc)) {
    if (k === "_updatedAt") {
      // The one metadata field the pages use (sitemap lastmod). Anything but a string is dropped.
      if (typeof v === "string") out.updatedAt = v;
      continue;
    }
    if (METADATA_KEYS.has(k)) continue;
    out[k] = v === null && ARRAYS_NULL_AS_EMPTY.has(k) ? [] : v;
  }
  const cleaned = dropNulls(out);
  return isRecord(cleaned) ? { ...cleaned, source: "sanity" } : {};
}

function pathOf(path: readonly PropertyKey[]): string {
  return path.length === 0 ? "(root)" : path.map(String).join(".");
}

type Candidate = { readonly ok: true; readonly value: CoreServiceContent } | { readonly ok: false; readonly zodPaths: string[] };

function validate(doc: Record<string, unknown>, key: ServiceKey): Candidate {
  const parsed = CoreServiceContent.safeParse(normalise(doc));
  if (!parsed.success) {
    return { ok: false, zodPaths: [...new Set(parsed.error.issues.map((issue) => pathOf(issue.path)))] };
  }
  const problems: string[] = [];
  if (parsed.data.key !== key) problems.push("key");
  if (parsed.data.slug !== parsed.data.key) problems.push("slug");
  return problems.length > 0 ? { ok: false, zodPaths: problems } : { ok: true, value: parsed.data };
}

export function mergeServiceContent(rawDocs: unknown[], fallback: FallbackContent): MergeResult {
  // First document per key wins. The query orders by displayOrder, so this is deterministic.
  const byKey = new Map<ServiceKey, Record<string, unknown>>();
  for (const doc of rawDocs) {
    if (!isRecord(doc)) continue;
    const key = doc.key;
    if (typeof key !== "string" || !KEY_SET.has(key)) continue;
    const typedKey = SERVICE_KEYS.find((k) => k === key);
    if (typedKey && !byKey.has(typedKey)) byKey.set(typedKey, doc);
  }

  const services: CoreServiceContent[] = [];
  const issues: MergeIssue[] = [];

  for (const key of SERVICE_KEYS) {
    const doc = byKey.get(key);
    if (doc === undefined) {
      issues.push({ key, kind: "missing", zodPaths: [] });
      services.push({ ...fallback[key], source: "fallback" });
      continue;
    }
    const result = validate(doc, key);
    if (result.ok) {
      services.push(result.value);
    } else {
      issues.push({ key, kind: "invalid", zodPaths: result.zodPaths });
      services.push({ ...fallback[key], source: "fallback" });
    }
  }

  const rank = (key: ServiceKey) => SERVICE_KEYS.indexOf(key);
  services.sort((a, b) => a.displayOrder - b.displayOrder || rank(a.key) - rank(b.key));
  return { services, issues };
}
