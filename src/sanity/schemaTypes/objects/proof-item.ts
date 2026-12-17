import { defineField, defineType } from "sanity";

// proofItem (docs/03 §2.1). The site renders "Bring originals to the office. Do not send copies
// online." with every list; no uploads exist in Phase 1.

export const proofItem = defineType({
  name: "proofItem",
  title: "Required proof",
  type: "object",
  fields: [
    defineField({ name: "label", type: "string", validation: (r) => r.required().max(80) }),
    defineField({
      name: "necessity",
      type: "string",
      options: {
        list: [
          { title: "Usually needed", value: "usually" },
          { title: "If applicable", value: "if_applicable" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    defineField({ name: "note", type: "string", validation: (r) => r.max(140) }),
  ],
  preview: { select: { title: "label", subtitle: "necessity" } },
});
