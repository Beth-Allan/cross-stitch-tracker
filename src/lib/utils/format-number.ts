const numberFormatter = new Intl.NumberFormat("en-US");

/** A whole number with thousands separators, as every count on screen is written: 12,500. */
export function formatNumber(n: number): string {
  return numberFormatter.format(n);
}
