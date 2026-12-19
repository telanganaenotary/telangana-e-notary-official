import type { ErrorPageDictionary } from "@/lib/i18n/types";

// Copy for src/app/(site)/error.tsx. Kept in its own small module because that boundary is a
// Client Component and must not pull the whole dictionary into the shared client bundle.
// Banned-word rules (tech.md A6) apply to this file.

export const errorPage = {
  title: "Something went wrong",
  body: "This page could not load. Try again. If the problem continues, write to us and we will help.",
  retryLabel: "Try again",
  contactTemplate: "Email us at {email}.",
} as const satisfies ErrorPageDictionary;
