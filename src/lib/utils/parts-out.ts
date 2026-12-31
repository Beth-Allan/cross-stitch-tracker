import type { ProjectStatus } from "@/generated/prisma/client";
import { calculateProgressPercent } from "./progress";
import {
  chartTotalStitches,
  countedPartsSum,
  PART_SIZE_SELECT,
  type ProjectParts,
  type SizeFigures,
} from "./size-category";

export interface PartsOut {
  /** Every part that is out is finished, so there is nothing to stitch until the next release */
  caughtUp: boolean;
  /** How many parts are out */
  count: number;
  /** How far along she is with them */
  percent: number;
  /** The project's own percentage, null while its total is not known */
  wholePercent: number | null;
}

/** What `partsOut` reads of each part. */
export const PARTS_OUT_SELECT = { ...PART_SIZE_SELECT, finishedAt: true } as const;

export type PartOut = SizeFigures & { finishedAt: Date | null };

interface StitchedProject extends ProjectParts {
  status: ProjectStatus;
  stitchesCompleted: number;
  parts: PartOut[];
}

/**
 * How far along she is with the parts that are out, on a project being stitched or on hold with
 * more parts still to come. A second figure beside the project's percentage, which stays
 * measured against the whole design.
 *
 * Caught up needs no stitch counts. Short of that it takes a real count on every part that is out,
 * as the total does (`chartTotal`), and is null without. Every stitch on the project counts, given
 * to a part or not: she can only have stitched a part that is out.
 */
export function partsOut(chart: SizeFigures, project: StitchedProject | null): PartsOut | null {
  if (!project || (project.status !== "IN_PROGRESS" && project.status !== "ON_HOLD")) return null;

  const { parts, partsExpected, stitchesCompleted } = project;
  if (parts.length === 0 || parts.length >= (partsExpected ?? 0)) return null;

  const total = chartTotalStitches(chart, project);
  const wholePercent = total > 0 ? calculateProgressPercent(stitchesCompleted, total) : null;
  const count = parts.length;

  if (parts.every(({ finishedAt }) => finishedAt !== null)) {
    return { caughtUp: true, count, percent: 100, wholePercent };
  }
  const outStitches = countedPartsSum({ parts, partsExpected: null });
  if (outStitches === null) return null;
  return {
    caughtUp: false,
    count,
    // A full bar is kept for caught up: stitches past one part's count can reach the others'
    percent: Math.min(99, calculateProgressPercent(stitchesCompleted, outStitches)),
    wholePercent,
  };
}
