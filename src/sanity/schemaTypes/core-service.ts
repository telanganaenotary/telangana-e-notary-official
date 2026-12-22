import { defineArrayMember, defineField, defineType, type ValidationContext } from "sanity";
import { SERVICE_KEYS } from "../../lib/domain/services/keys";
import { findBannedWord } from "../../lib/domain/services/banned-words";
import { PublicContentBanner } from "../components/public-content-banner";
import { SANITY_API_VERSION } from "../env";

// coreService: the ONLY document type (docs/03 §2.1, tech.md §6). 9 fixed documents with IDs
// coreService-<serviceKey>. The statutory sub-label and compliance note per service are NOT here:
// they are static code (src/content/en/services-static.ts) so the CMS cannot remove them.
// No image or file fields anywhere: the datasets are public.

function noBannedWords(value: string | undefined): true | string {
  if (!value) return true;
  const word = findBannedWord(value);
  return word ? `Remove "${word}": superlatives and official/approved claims are not allowed (BCI Rule 36).` : true;
}

/** displayOrder must be unique across the 9 services. Runs with the editor's own Studio session. */
async function uniqueDisplayOrder(value: number | undefined, ctx: ValidationContext): Promise<true | string> {
  const id = ctx.document?._id;
  if (typeof value !== "number" || !id) return true;
  const publishedId = id.replace(/^(?:drafts|versions\.[^.]+)\./, "");
  const clashes = await ctx.getClient({ apiVersion: SANITY_API_VERSION }).fetch<number>(
    `count(*[_type == "coreService" && displayOrder == $order && !(_id in [$published, $draft]) && !(_id in path("versions.**"))])`,
    { order: value, published: publishedId, draft: `drafts.${publishedId}` },
  );
  return clashes === 0 || `Display order ${value} is already used by another service.`;
}

export const coreService = defineType({
  name: "coreService",
  title: "Core Service",
  type: "document",
  components: { input: PublicContentBanner },
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "fees", title: "Fees" },
    { name: "faq", title: "FAQ" },
    { name: "seo", title: "SEO" },
    { name: "system", title: "System" },
  ],
  fields: [
    defineField({
      name: "serviceKey",
      title: "Service key",
      type: "string",
      group: "system",
      readOnly: true,
      options: { list: SERVICE_KEYS.map((k) => ({ title: k, value: k })) },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "slug",
      type: "slug",
      group: "system",
      readOnly: true,
      description: "Fixed. Equals the service key. Changing URLs needs a developer and a redirect.",
      validation: (r) =>
        r
          .required()
          .custom((v, ctx) => v?.current === (ctx.document as { serviceKey?: string } | undefined)?.serviceKey || "Slug must equal serviceKey"),
    }),
    defineField({
      name: "title",
      type: "string",
      group: "content",
      validation: (r) => r.required().min(3).max(60).custom(noBannedWords),
    }),
    defineField({
      name: "shortDescription",
      title: "Short description",
      type: "text",
      rows: 3,
      group: "content",
      validation: (r) => r.required().min(40).max(180).custom(noBannedWords),
    }),
    defineField({
      name: "description",
      type: "array",
      group: "content",
      of: [
        defineArrayMember({
          type: "block",
          styles: [
            { title: "Normal", value: "normal" },
            { title: "H3", value: "h3" },
          ],
          lists: [
            { title: "Bullet", value: "bullet" },
            { title: "Numbered", value: "number" },
          ],
          marks: {
            decorators: [
              { title: "Strong", value: "strong" },
              { title: "Emphasis", value: "em" },
            ],
            annotations: [], // no links: keeps copy reviewable
          },
        }),
      ],
      validation: (r) => r.required().max(40),
    }),
    defineField({
      name: "turnaround",
      type: "object",
      group: "content",
      fields: [
        defineField({ name: "label", type: "string", validation: (r) => r.required().max(80) }),
        defineField({ name: "typicalWorkingDays", title: "Typical working days", type: "number", validation: (r) => r.min(0).max(60).integer() }),
      ],
    }),
    defineField({
      name: "feeGuidance",
      title: "Fee guidance",
      type: "array",
      group: "fees",
      of: [defineArrayMember({ type: "feeLine" })],
      validation: (r) => r.max(10),
    }),
    defineField({ name: "feeNote", title: "Fee note", type: "text", rows: 2, group: "fees", validation: (r) => r.max(280) }),
    defineField({
      name: "requiredProofs",
      title: "Required proofs",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "proofItem" })],
      validation: (r) => r.max(20),
    }),
    defineField({
      name: "faqs",
      title: "FAQs",
      type: "array",
      group: "faq",
      of: [defineArrayMember({ type: "faqItem" })],
      validation: (r) => r.max(12),
    }),
    defineField({ name: "isActive", title: "Active", type: "boolean", group: "system", initialValue: true }),
    defineField({
      name: "pausedMessage",
      title: "Paused message",
      type: "string",
      group: "system",
      hidden: ({ document }) => document?.isActive !== false,
      validation: (r) => r.max(160),
    }),
    defineField({
      name: "displayOrder",
      title: "Display order",
      type: "number",
      group: "system",
      validation: (r) => r.required().integer().min(1).max(SERVICE_KEYS.length).custom(uniqueDisplayOrder),
    }),
    defineField({
      name: "seo",
      title: "SEO",
      type: "object",
      group: "seo",
      fields: [
        defineField({ name: "title", type: "string", validation: (r) => r.max(60) }),
        defineField({ name: "description", type: "text", rows: 2, validation: (r) => r.min(70).max(160) }),
      ],
    }),
  ],
  preview: {
    select: { title: "title", isActive: "isActive", order: "displayOrder" },
    prepare: ({ title, isActive, order }) => ({
      title: `${order ?? "?"}. ${title ?? "Untitled"}`,
      subtitle: isActive === false ? "PAUSED" : "Active",
    }),
  },
});
