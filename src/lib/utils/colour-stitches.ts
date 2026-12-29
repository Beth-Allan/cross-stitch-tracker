/** One thread on a project's list, with what the parts it is ticked on say of it. */
interface ColourLine {
  /** Her count for the whole project: 0 when she has typed none */
  stitchCount: number;
  isNeedOverridden: boolean;
  /** One for each part it is ticked on: null where the pattern gives no figure */
  partCounts: readonly (number | null)[];
}

interface PartsIn {
  partsIn: number;
  partsExpected: number | null;
}

interface ColourStitches {
  /** What its skeins are worked out from: 0 when nothing is known */
  count: number;
  partsSum: number;
  /** Why its need may still grow, in words for the screen; null when the need is final */
  soFar: string | null;
}

function sumOfParts(partCounts: ColourLine["partCounts"]): number {
  return partCounts.reduce<number>((sum, count) => sum + (count ?? 0), 0);
}

/** Why a saved line's need is only so far, by `colourStitches`; null when it is final. */
export function soFarOf(
  line: {
    stitchCount: number;
    isNeedOverridden: boolean;
    parts: { stitchCount: number | null }[];
  },
  parts: PartsIn,
): string | null {
  const partCounts = line.parts.map(({ stitchCount }) => stitchCount);
  return colourStitches({ ...line, partCounts }, parts).soFar;
}

/** A saved line's stitches: her own count, else its parts' sum. */
export function stitchesOf(line: {
  stitchCount: number;
  parts: { stitchCount: number | null }[];
}): number {
  return line.stitchCount || sumOfParts(line.parts.map(({ stitchCount }) => stitchCount));
}

/**
 * How many stitches a colour has: her own count, else its parts' sum. That sum is only "so far"
 * until each part it is ticked on is counted and every part she expects is in, because a colour
 * read as final would be bought short. A need she typed is hers, so it is never so far.
 */
export function colourStitches(
  { stitchCount, isNeedOverridden, partCounts }: ColourLine,
  { partsIn, partsExpected }: PartsIn,
): ColourStitches {
  const partsSum = sumOfParts(partCounts);
  if (stitchCount > 0) return { count: stitchCount, partsSum, soFar: null };
  if (partsSum === 0 || isNeedOverridden) return { count: partsSum, partsSum, soFar: null };

  const counted = partCounts.filter((count) => count !== null).length;
  const reason =
    counted < partCounts.length
      ? `${counted} of its ${partCounts.length} parts counted`
      : partsExpected !== null && partsIn < partsExpected
        ? `${partsIn} of ${partsExpected} parts in`
        : null;
  return { count: partsSum, partsSum, soFar: reason && `${reason}. More may be needed.` };
}
