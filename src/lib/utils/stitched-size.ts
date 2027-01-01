import { calculateEffectiveCount, formatRequiredInches } from "@/lib/utils/fabric-calculator";

/** What a design's stitched size is worked out from. Width and height are 0 when not recorded. */
export interface DesignToSize {
  stitchesWide: number;
  stitchesHigh: number;
  overCount: number;
}

/** A size in inches, exact. */
export interface Inches {
  wide: number;
  high: number;
}

/**
 * A design's stitched size on fabric of this count, with no margin added: how much bare fabric to
 * leave round it is hers to say. Null without both a width and a height, never a size of 0.
 */
export function stitchedSize(
  { stitchesWide, stitchesHigh, overCount }: DesignToSize,
  fabricCount: number,
): Inches | null {
  if (stitchesWide <= 0 || stitchesHigh <= 0) return null;
  // Prisma types overCount as Int; a check in the database holds it to 1 or 2
  const stitchesPerInch = calculateEffectiveCount(fabricCount, overCount as 1 | 2);
  return { wide: stitchesWide / stitchesPerInch, high: stitchesHigh / stitchesPerInch };
}

/** `4.6" x 3.6"`, rounded up to a tenth of an inch so it is never shown smaller than it stitches. */
export const formatSize = ({ wide, high }: Inches): string =>
  `${formatRequiredInches(wide)}" x ${formatRequiredInches(high)}"`;
