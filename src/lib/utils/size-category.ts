export type SizeCategory = "Mini" | "Small" | "Medium" | "Large" | "BAP";

export const SIZE_COLORS: Record<SizeCategory, { bg: string; text: string }> = {
  Mini: { bg: "bg-blue-50 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-300" },
  Small: { bg: "bg-green-50 dark:bg-green-900/30", text: "text-green-700 dark:text-green-300" },
  Medium: { bg: "bg-amber-50 dark:bg-amber-900/30", text: "text-amber-700 dark:text-amber-300" },
  Large: { bg: "bg-orange-50 dark:bg-orange-900/30", text: "text-orange-700 dark:text-orange-300" },
  BAP: { bg: "bg-red-50 dark:bg-red-900/30", text: "text-red-700 dark:text-red-300" },
};

export function calculateSizeCategory(stitchCount: number): SizeCategory {
  if (stitchCount >= 50_000) return "BAP";
  if (stitchCount >= 25_000) return "Large";
  if (stitchCount >= 5_000) return "Medium";
  if (stitchCount >= 1_000) return "Small";
  return "Mini";
}

export function getEffectiveStitchCount(
  stitchCount: number,
  stitchesWide: number,
  stitchesHigh: number,
): { count: number; approximate: boolean } {
  if (stitchCount > 0) return { count: stitchCount, approximate: false };
  if (stitchesWide > 0 && stitchesHigh > 0)
    return { count: stitchesWide * stitchesHigh, approximate: true };
  return { count: 0, approximate: false };
}

/** The columns a chart's total is worked out from: select all three wherever a total is shown. */
export interface ChartSize {
  stitchCount: number;
  stitchesWide: number;
  stitchesHigh: number;
}

/**
 * A chart's total stitches, the one figure progress is measured against: its stitch count, or
 * width × height when none was entered (SES-003). 0 means neither is known.
 */
export function chartTotalStitches(chart: ChartSize): number {
  return getEffectiveStitchCount(chart.stitchCount, chart.stitchesWide, chart.stitchesHigh).count;
}

/**
 * Matches the charts whose total comes from width × height, for a query that sums or orders the
 * stored count and so has to work these ones out itself.
 */
export const SIZED_BUT_UNCOUNTED = {
  stitchCount: { lte: 0 },
  stitchesWide: { gt: 0 },
  stitchesHigh: { gt: 0 },
};
