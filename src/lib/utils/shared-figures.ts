import { roundedUpTogether, type SkeinFraction } from "@/lib/utils/skein-calculator";
import type { SharedFigures } from "@/types/shared-projects";

/** One project's line for a supply it shares. */
export interface LineToAdd {
  projectId: string;
  /**
   * Skeins before rounding where its stitches say, else the number its project holds. Null is
   * unknown.
   */
  need: SkeinFraction | number | null;
  have: number;
  /** Unticked: only its have counts */
  notInUse: boolean;
  soFar: string | null;
}

/** A need she typed for the shared projects, and the worked-out one it was typed against. */
export interface TypedNeed {
  typedNeed: number;
  workedOutNeed: number | null;
}

/**
 * Adds one supply's lines up across the projects that share it. What she typed for them all wins
 * until the worked-out need rises above the one hers was typed against; then the larger counts, so
 * a project that joins later is never bought short.
 */
export function sharedFigures(lines: LineToAdd[], hers: TypedNeed | null): SharedFigures {
  const have = lines.reduce((sum, line) => sum + line.have, 0);
  const typed = hers?.typedNeed ?? null;
  const ticked = lines.filter(({ notInUse }) => !notInUse);
  if (ticked.length === 0) {
    return { workedOut: 0, typed, need: 0, mustChoose: false, have, soFar: [] };
  }

  const workedOut = addNeeds(ticked.map(({ need }) => need));
  const mustChoose = hers !== null && hasRisen(workedOut, hers);
  const countsHers = typed !== null && !(mustChoose && workedOut !== null && workedOut > typed);

  return {
    workedOut,
    typed,
    need: countsHers ? typed : workedOut,
    mustChoose,
    have,
    // A number of hers is never so far, on a project or here
    soFar: countsHers
      ? []
      : ticked.flatMap(({ projectId, soFar }) =>
          soFar === null ? [] : [{ projectId, reason: soFar }],
        ),
  };
}

/** Stitches are added before rounding, and are a skein at least between them, not one a line. */
function addNeeds(needs: LineToAdd["need"][]): number | null {
  const fractions: SkeinFraction[] = [];
  let whole = 0;
  for (const need of needs) {
    if (need === null) return null;
    if (typeof need === "number") whole += need;
    else fractions.push(need);
  }
  return fractions.length === 0 ? whole : whole + Math.max(1, roundedUpTogether(fractions));
}

/** Typed while the worked-out need was unknown, hers is compared with it directly. */
function hasRisen(workedOut: number | null, { typedNeed, workedOutNeed }: TypedNeed): boolean {
  if (workedOut === null || workedOut === typedNeed) return false;
  return workedOut > (workedOutNeed ?? typedNeed);
}
