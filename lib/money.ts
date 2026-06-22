// Money helpers. All amounts are integer minor units (øre). Currency: DKK.
// Prices in the catalog are stored VAT-INCLUSIVE (priceMinor), which matches how
// a Danish shop quotes prices to customers. VAT is extracted from the gross.

export const DEFAULT_VAT_RATE = 25; // MOMS, percent

const dkk = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
});

/** Format minor units (øre) as a DKK string, e.g. 12500 -> "125,00 kr." */
export function formatMoney(minor: number): string {
  return dkk.format(minor / 100);
}

/** Parse a user-entered amount like "125,00" or "125.5" into øre. */
export function parseMoneyToMinor(input: string): number {
  const normalized = input.trim().replace(/\s/g, "").replace(",", ".");
  const value = Number(normalized);
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid money value: ${input}`);
  }
  return Math.round(value * 100);
}

/**
 * Extract the VAT portion from a VAT-inclusive gross amount.
 * vat = gross - gross / (1 + rate/100)
 */
export function vatFromGross(grossMinor: number, ratePercent = DEFAULT_VAT_RATE): number {
  const net = Math.round(grossMinor / (1 + ratePercent / 100));
  return grossMinor - net;
}

/** Net (ex-VAT) portion of a VAT-inclusive gross amount. */
export function netFromGross(grossMinor: number, ratePercent = DEFAULT_VAT_RATE): number {
  return grossMinor - vatFromGross(grossMinor, ratePercent);
}
