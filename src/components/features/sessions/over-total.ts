import { formatNumber } from "@/lib/utils/format-number";
import type { LoggingPart } from "@/types/session";

/** One thing a save takes past 100%: a part, or the project itself. */
export interface OverTotal {
  name: string;
  isProject: boolean;
  projected: number;
  total: number;
}

/**
 * The part past its own size, or null when it stays within it or has none. `alreadyGiven` is what
 * the sessions being saved had given it before, which its figure already counts.
 */
export function partPastSize(
  part: LoggingPart,
  { alreadyGiven, stitches }: { alreadyGiven: number; stitches: number },
): OverTotal | null {
  const projected = part.stitched - alreadyGiven + stitches;
  if (part.size <= 0 || projected <= part.size) return null;
  return { name: part.name, isProject: false, projected, total: part.size };
}

/** What the logging box and the give-to-a-part bar both say before they ask. */
export function overTotalText(overTotals: OverTotal[]): string {
  return overTotals
    .map(
      ({ name, projected, total }) =>
        `This takes ${name} past 100% — ${formatNumber(projected)} of ${formatNumber(total)} stitches.`,
    )
    .join(" ");
}
