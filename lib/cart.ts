import { DEFAULT_VAT_RATE, vatFromGross } from "./money";

// Shared cart math. Imported by both the POS client and the checkout server
// action so the customer-facing total and the recorded total can never diverge.

export type CartLineInput = {
  type: "part" | "labor";
  productId?: string;
  description: string;
  qty: number;
  unitPriceMinor: number; // VAT-inclusive
  lineDiscountMinor: number;
};

export function lineGross(line: CartLineInput): number {
  return Math.max(0, line.unitPriceMinor * line.qty - line.lineDiscountMinor);
}

export type CartTotals = {
  grossBeforeOrderDiscount: number;
  totalMinor: number;
  vatMinor: number;
  subtotalMinor: number;
};

export function computeTotals(
  lines: CartLineInput[],
  orderDiscountMinor: number,
): CartTotals {
  const grossBeforeOrderDiscount = lines.reduce((sum, l) => sum + lineGross(l), 0);
  const totalMinor = Math.max(0, grossBeforeOrderDiscount - Math.max(0, orderDiscountMinor));
  const vatMinor = vatFromGross(totalMinor, DEFAULT_VAT_RATE);
  const subtotalMinor = totalMinor - vatMinor;
  return { grossBeforeOrderDiscount, totalMinor, vatMinor, subtotalMinor };
}
