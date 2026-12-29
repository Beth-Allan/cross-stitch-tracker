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

/** One size by itself, a part's or the boxes of a form. A chart's total is `chartTotal`. */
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

/** A size as it is stored: a part's boxes are null when unknown, a chart's are 0. */
export interface SizeFigures {
  stitchCount: number | null;
  stitchesWide: number | null;
  stitchesHigh: number | null;
}

/** A part is sized as a chart is: its count, or width × height when that is all there is. */
export function partSize(part: SizeFigures) {
  return getEffectiveStitchCount(
    part.stitchCount ?? 0,
    part.stitchesWide ?? 0,
    part.stitchesHigh ?? 0,
  );
}

/** What a project's parts say about its total: select it with `PROJECT_PARTS_SELECT`. */
export interface ProjectParts {
  partsExpected: number | null;
  parts: SizeFigures[];
}

export const PART_SIZE_SELECT = {
  stitchCount: true,
  stitchesWide: true,
  stitchesHigh: true,
} as const;

export const PROJECT_PARTS_SELECT = {
  partsExpected: true,
  parts: { select: PART_SIZE_SELECT },
} as const;

export interface StitchTotal {
  count: number;
  /** Worked out from width × height. */
  approximate: boolean;
  /** Only the parts known today: more stitches will come, so nothing is measured against it. */
  soFar: boolean;
}

const partCounts = (project: ProjectParts) => project.parts.map((part) => part.stitchCount ?? 0);

const sumOf = (counts: number[]) => counts.reduce((total, count) => total + count, 0);

/** The parts' sum, or null until every part she expects is in and has a count of its own. */
export function countedPartsSum(project: ProjectParts | null): number | null {
  if (!project || project.parts.length === 0) return null;

  const counts = partCounts(project);
  const allIn = counts.length >= (project.partsExpected ?? 0);
  const allCounted = counts.every((count) => count > 0);
  return allIn && allCounted ? sumOf(counts) : null;
}

/**
 * A chart's total stitches, on every screen (SES-003): her own count; else its parts' sum, once
 * every part she expects is in and has a count; else width × height; else the parts so far. Only a
 * part's own count is ever added up: a SAL's frame has the whole design's width × height, which
 * would count the parts inside it twice. A count of 0 means nothing is known. The project is asked
 * for, not optional, so that a query which forgets the parts does not compile.
 */
export function chartTotal(chart: SizeFigures, project: ProjectParts | null): StitchTotal {
  const own = getEffectiveStitchCount(
    chart.stitchCount ?? 0,
    chart.stitchesWide ?? 0,
    chart.stitchesHigh ?? 0,
  );
  const hasOwnCount = own.count > 0 && !own.approximate;
  if (hasOwnCount || !project || project.parts.length === 0) return { ...own, soFar: false };

  const counted = countedPartsSum(project);
  if (counted !== null) return { count: counted, approximate: false, soFar: false };

  if (own.count > 0) return { ...own, soFar: false };
  const sum = sumOf(partCounts(project));
  return { count: sum, approximate: false, soFar: sum > 0 };
}

/** Whether a chart has a width × height, which it needs before its own count can be cleared. */
export function hasDimensions({ stitchesWide, stitchesHigh }: SizeFigures): boolean {
  return (stitchesWide ?? 0) > 0 && (stitchesHigh ?? 0) > 0;
}

export interface CountDisagreement {
  ownCount: number;
  partsSum: number;
  hasDimensions: boolean;
}

/**
 * Her own count and the parts' sum, when they differ and she has not kept hers against that same
 * sum. Null while the parts could not give the total anyway: a set still coming in is no argument.
 */
export function countDisagreement(
  chart: SizeFigures,
  project: (ProjectParts & { partsSumKept: number | null }) | null,
): CountDisagreement | null {
  const ownCount = chart.stitchCount ?? 0;
  const partsSum = countedPartsSum(project);
  if (ownCount <= 0 || partsSum === null || partsSum === ownCount) return null;
  if (partsSum === project?.partsSumKept) return null;

  return { ownCount, partsSum, hasDimensions: hasDimensions(chart) };
}

/** The part of a total that progress can be measured against: 0, for unknown, while it is so far. */
export function measurableStitches(total: StitchTotal): number {
  return total.soFar ? 0 : total.count;
}

/** The one figure a chart's progress is measured against. 0 means it is not known. */
export function chartTotalStitches(chart: SizeFigures, project: ProjectParts | null): number {
  return measurableStitches(chartTotal(chart, project));
}

/**
 * Matches the charts with no count of their own, for a query that sums or orders the stored count
 * and so has to work these ones out itself.
 */
export const UNCOUNTED = { stitchCount: { lte: 0 } };
