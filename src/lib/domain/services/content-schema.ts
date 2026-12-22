import { z } from "zod";
import { SERVICE_KEYS } from "./keys";

// Content contract for the 9 core services (docs/03 A3). Mirrors the Sanity schema limits in
// src/sanity/schemaTypes/**. Pure Zod: importable by the fallback, the merge and the adapters.
// Relative imports only, so `sanity exec` can load this module without path aliases.

export const FeeLine = z
  .strictObject({
    label: z.string().min(1).max(60),
    payableTo: z.enum(["government", "operator", "notary", "advocate"]),
    amountType: z.enum(["fixed", "from", "range", "actuals", "on_request"]),
    amountMin: z.number().int().nonnegative().optional(),
    amountMax: z.number().int().nonnegative().optional(),
    note: z.string().max(120).optional(),
  })
  .refine((line) => line.amountMin === undefined || line.amountMax === undefined || line.amountMax >= line.amountMin, {
    path: ["amountMax"],
    message: "amountMax must be at least amountMin",
  });
export type FeeLine = z.infer<typeof FeeLine>;

export const ProofItem = z.strictObject({
  label: z.string().min(1).max(80),
  necessity: z.enum(["usually", "if_applicable"]),
  note: z.string().max(140).optional(),
});
export type ProofItem = z.infer<typeof ProofItem>;

export const FaqItem = z.strictObject({
  question: z.string().min(1).max(120),
  answer: z.string().min(1).max(600),
});
export type FaqItem = z.infer<typeof FaqItem>;

// Structural Portable Text: only what the coreService schema can produce. Decorators are limited
// to strong and em, styles to normal and h3, and `markDefs` must be empty (no links, no annotations).
const PortableTextSpan = z.strictObject({
  _type: z.literal("span"),
  _key: z.string().min(1).max(64),
  text: z.string().max(2000),
  marks: z.array(z.enum(["strong", "em"])).max(2),
});

export const PortableTextBlock = z.strictObject({
  _type: z.literal("block"),
  _key: z.string().min(1).max(64),
  style: z.enum(["normal", "h3"]),
  listItem: z.enum(["bullet", "number"]).optional(),
  level: z.number().int().min(1).max(3).optional(),
  markDefs: z.array(z.never()).max(0),
  children: z.array(PortableTextSpan).min(1).max(50),
});
export type PortableTextBlock = z.infer<typeof PortableTextBlock>;

export const CoreServiceContent = z.strictObject({
  key: z.enum(SERVICE_KEYS),
  slug: z.enum(SERVICE_KEYS),
  title: z.string().min(3).max(60),
  shortDescription: z.string().min(40).max(180),
  description: z.array(PortableTextBlock).max(40),
  turnaround: z.strictObject({
    label: z.string().min(1).max(80),
    typicalWorkingDays: z.number().int().min(0).max(60).optional(),
  }),
  feeGuidance: z.array(FeeLine).max(10),
  feeNote: z.string().max(280).optional(),
  requiredProofs: z.array(ProofItem).max(20),
  faqs: z.array(FaqItem).max(12),
  isActive: z.boolean(),
  pausedMessage: z.string().max(160).optional(),
  displayOrder: z.number().int().min(1).max(SERVICE_KEYS.length),
  seo: z.strictObject({
    title: z.string().max(60).optional(),
    description: z.string().max(160).optional(),
  }),
  /** Sanity `_updatedAt` (ISO 8601), kept for sitemap `lastmod`. Absent on fallback content. */
  updatedAt: z.string().max(40).optional(),
  /** Added by the repository. Never stored in Sanity. */
  source: z.enum(["sanity", "fallback"]),
});
export type CoreServiceContent = z.infer<typeof CoreServiceContent>;
