/**
 * The name of a supply's line as it is shown, or null when there is none to show. A brand with
 * one kind of thread has one line named `""`, never shown, and DMC's ordinary floss keeps its
 * blank name beside its named Light Effects line, so a blank name is what marks a line shown by
 * its brand alone: no count of the brand's lines is needed.
 */
export function lineNameOf(name: string | null | undefined): string | null {
  const trimmed = name?.trim();
  return trimmed ? trimmed : null;
}

/** The brand as a supply's label names it: "Kreinik · Very Fine #4 Braid", or "DMC" alone. */
export function brandWithLine(brandName: string, lineName: string | null | undefined): string {
  return [brandName, lineNameOf(lineName)].filter(Boolean).join(" · ");
}

/**
 * The brand a supply made with no brand chosen is filed under, one per supply type: "Custom
 * (Thread)". The server makes it on first use; quick-add's brand picker names it before then.
 */
export function customBrandName(supplyType: "THREAD" | "BEAD" | "SPECIALTY"): string {
  return `Custom (${supplyType.charAt(0) + supplyType.slice(1).toLowerCase()})`;
}
