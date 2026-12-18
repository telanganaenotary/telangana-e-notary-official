// The summary of a request that could not be sent (docs/01 A6, docs/02 FallbackSummaryDialog).
// Kept in sessionStorage so a reload does not lose what the person typed. sessionStorage is per tab
// and is cleared when the tab closes. Nothing here is sent anywhere.
//
// `getPendingSnapshot` returns the raw stored string (stable between calls), so it works with
// useSyncExternalStore. Client-only: every function is safe to call where storage is blocked.

const KEY = "ten.pending-summary";
const CHANGE_EVENT = "ten:pending-summary";

export interface PendingSummary {
  readonly service: string;
  /** Present for a 503 (the server issued a reference). */
  readonly ref?: string;
  readonly summary: string;
}

// Used when sessionStorage is blocked, so the dialog still works for this page view.
let memory: string | null = null;

export function getPendingSnapshot(): string | null {
  try {
    return window.sessionStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function subscribePending(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const getPendingServerSnapshot = (): string | null => null;

export function savePending(value: PendingSummary): void {
  const raw = JSON.stringify(value);
  memory = raw;
  try {
    window.sessionStorage.setItem(KEY, raw);
  } catch {
    // keep the in-memory copy only
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearPending(): void {
  memory = null;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Parses a stored snapshot. Anything that is not a well-formed value is treated as absent. */
export function parsePending(raw: string | null): PendingSummary | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { service, ref, summary } = value as Record<string, unknown>;
    if (typeof service !== "string" || typeof summary !== "string" || summary.length > 3000) return null;
    return { service, summary, ...(typeof ref === "string" ? { ref } : {}) };
  } catch {
    return null;
  }
}
