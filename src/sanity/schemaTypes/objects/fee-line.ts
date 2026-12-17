import { defineField, defineType } from "sanity";

// feeLine (docs/03 §2.1). Every line states who receives the money (docs/02 §6 rule 5).
// Fallback content uses amountType 'on_request' until the owner confirms prices.

export const feeLine = defineType({
  name: "feeLine",
  title: "Fee line",
  type: "object",
  fields: [
    defineField({ name: "label", type: "string", validation: (r) => r.required().max(60) }),
    defineField({
      name: "payableTo",
      title: "Payable to",
      type: "string",
      options: {
        list: [
          { title: "Government", value: "government" },
          { title: "Operator (service charge)", value: "operator" },
          { title: "Notary", value: "notary" },
          { title: "Advocate", value: "advocate" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "amountType",
      title: "Amount type",
      type: "string",
      options: {
        list: [
          { title: "Fixed", value: "fixed" },
          { title: "From", value: "from" },
          { title: "Range", value: "range" },
          { title: "At actuals", value: "actuals" },
          { title: "On request", value: "on_request" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    defineField({ name: "amountMin", title: "Amount (min, ₹)", type: "number", validation: (r) => r.min(0).integer() }),
    defineField({
      name: "amountMax",
      title: "Amount (max, ₹)",
      type: "number",
      validation: (r) =>
        r.min(0).integer().custom((max, ctx) => {
          const min = (ctx.parent as { amountMin?: unknown } | undefined)?.amountMin;
          if (typeof max !== "number" || typeof min !== "number") return true;
          return max >= min || "Max must be at least the min amount.";
        }),
    }),
    defineField({ name: "note", type: "string", validation: (r) => r.max(120) }),
  ],
  preview: {
    select: { title: "label", payableTo: "payableTo", amountType: "amountType" },
    prepare: ({ title, payableTo, amountType }) => ({ title, subtitle: [payableTo, amountType].filter(Boolean).join(" · ") }),
  },
});
