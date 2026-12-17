import { defineField, defineType } from "sanity";

// faqItem (docs/03 §2.1). Rendered as native <details> on the site; no FAQPage markup (docs/06 §3).

export const faqItem = defineType({
  name: "faqItem",
  title: "FAQ",
  type: "object",
  fields: [
    defineField({ name: "question", type: "string", validation: (r) => r.required().max(120) }),
    defineField({ name: "answer", type: "text", rows: 4, validation: (r) => r.required().max(600) }),
  ],
  preview: { select: { title: "question", subtitle: "answer" } },
});
