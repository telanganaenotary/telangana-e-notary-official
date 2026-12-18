import type { ServiceKey } from "@/lib/domain/services/keys";

// Turnstile `action` for a service form (docs/04 A4.2): "enq_" plus the service key with hyphens
// turned into underscores, at most 32 characters of [a-z0-9_-]. Kept in its own tiny module so the
// browser widget (T8.35) and the server verifier import the same function without pulling in the
// rest of guards.ts. Pure TypeScript, no imports other than a type.

export function turnstileAction(service: ServiceKey): string {
  return `enq_${service.replaceAll("-", "_")}`;
}
