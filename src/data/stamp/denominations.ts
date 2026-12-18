// Preset stamp denominations (docs/03 section 8, docs/05 section 4), confirmed by the owner (T2.1).
// The portal's "Other" option is not a preset. The form models it as a manual amount
// (`{ kind: 'other', amountInr }`, docs/03 section 5.3), so it never appears in DENOMINATIONS.
// The customer pays the government face value only. There is no mark-up on stamp value.

export const DENOMINATIONS = [
  { id: "inr-10", faceValueInr: 10, label: "₹10" },
  { id: "inr-20", faceValueInr: 20, label: "₹20" },
  { id: "inr-50", faceValueInr: 50, label: "₹50" },
  { id: "inr-100", faceValueInr: 100, label: "₹100" },
  { id: "inr-500", faceValueInr: 500, label: "₹500" },
  { id: "inr-1000", faceValueInr: 1000, label: "₹1,000" },
] as const satisfies readonly { id: string; faceValueInr: number; label: string }[];

export type Denomination = (typeof DENOMINATIONS)[number];

export const DENOMINATION_IDS = ["inr-10", "inr-20", "inr-50", "inr-100", "inr-500", "inr-1000"] as const;
export type DenominationId = (typeof DENOMINATION_IDS)[number];

/** Government stamp value in rupees: face value x quantity. Pure, no mark-up. */
export function stampValueInr(id: DenominationId, quantity: number): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError("quantity must be a positive integer");
  }
  const d = DENOMINATIONS.find((x) => x.id === id);
  if (!d) throw new RangeError(`unknown denomination: ${id}`);
  return d.faceValueInr * quantity;
}
