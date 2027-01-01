import { formatNumber } from "@/lib/utils/format-number";
import { topUpSize } from "@/lib/utils/part-top-ups";
import { chartTotal, type SizeFigures } from "@/lib/utils/size-category";
import type { PartData } from "@/types/chart";
import type { SharedSupplyRow } from "@/types/shared-projects";
import type { ProjectThreadWithThread } from "@/types/supply";
import { threadStitches, type PartThread } from "./part-colours";
import { stitchesText } from "./part-size";

/** What of the project is worked out from its parts, so its figures can change when one goes. */
export interface PartFigures {
  chart: SizeFigures & { isFormalKit: boolean };
  partsExpected: number | null;
  threads: (PartThread &
    Pick<ProjectThreadWithThread, "quantityRequired" | "quantityAcquired"> & {
      /** The colour's figures on the shared list, on a project that shares it */
      shared?: Pick<SharedSupplyRow, "need" | "have" | "typed" | "soFar">;
    })[];
}

/** The total by the one rule for it, asked with the part and without. */
function totalChange(
  parts: PartData[],
  remaining: PartData[],
  { chart, partsExpected }: PartFigures,
): string | null {
  const before = chartTotal(chart, { parts, partsExpected });
  const after = chartTotal(chart, { parts: remaining, partsExpected });
  if (before.count === after.count) return null;
  const source = after.approximate ? ", its width × height" : "";
  return `The project's total goes from ${formatNumber(before.count)} to ${stitchesText(after.count)}${source}.`;
}

/**
 * Its sessions then belong to no part, and stitches for no part that had covered it are free again,
 * so either may be what another finished part was topped up by, and that top-up shrinks.
 */
function progressChange(part: PartData, remaining: PartData[]): string | null {
  const covered = part.finishedAt !== null && part.stitched + part.untracked < topUpSize(part);
  const canDropFurther =
    (part.stitched > 0 || covered) && remaining.some(({ untracked }) => untracked > 0);
  const because = "since its stitches may then count for another part";

  if (part.untracked > 0) {
    const goes = `Its ${formatNumber(part.untracked)} untracked ${part.untracked === 1 ? "stitch goes" : "stitches go"} with it.`;
    return canDropFurther ? `${goes} The project's progress can drop further, ${because}.` : goes;
  }
  return canDropFurther ? `The project's progress can drop, ${because}.` : null;
}

/**
 * Whether skeins in hand count as kitted now and would not once the colour is so far. An unknown
 * need never counted them (KIT-007). A need she typed for the shared projects is never so far, and
 * one that another of them already leaves so far counts for nothing yet.
 */
function stopsCounting({
  quantityRequired,
  quantityAcquired,
  shared,
}: PartFigures["threads"][number]): boolean {
  if (!shared) return quantityRequired !== null && quantityAcquired > 0;
  const countsHers = shared.typed !== null && shared.need === shared.typed;
  return !countsHers && shared.need !== null && shared.soFar.length === 0 && shared.have > 0;
}

/** A colour's skeins are only so far while a part is still to come or has no figure for it. */
function soFarChanges(
  parts: PartData[],
  remaining: PartData[],
  { chart, partsExpected, threads }: PartFigures,
): string[] {
  const changes = threads.map((thread) => ({
    thread,
    before: threadStitches(thread, { parts, partsExpected }),
    after: threadStitches(thread, { parts: remaining, partsExpected }),
  }));
  const back = changes.filter(({ before, after }) => !before.soFar && after.soFar);
  const settled = changes.filter(
    ({ before, after }) => before.soFar && !after.soFar && after.count > 0,
  );

  const sentences: string[] = [];
  if (back.length > 0) {
    const [go, them] = back.length === 1 ? ["goes", "it"] : ["go", "them"];
    // A formal kit's floss always counts (KIT-008)
    const losesKitting = !chart.isFormalKit && back.some(({ thread }) => stopsCounting(thread));
    const kitting = losesKitting
      ? `, and skeins you have for ${them} don't count as kitted until then`
      : "";
    sentences.push(
      `${back.length} of the project's colours ${go} back to “so far” until every part is in${kitting}.`,
    );
  }
  if (settled.length > 0) {
    sentences.push(
      `${settled.length} of the project's colours ${settled.length === 1 ? "is" : "are"} no longer “so far”.`,
    );
  }
  return sentences;
}

/**
 * What removing a part does to the rest of the project, a sentence for each thing that is
 * true of it. Only when none is does it promise that the rest stays as it is.
 */
export function removePartChanges(
  part: PartData,
  parts: PartData[],
  figures: PartFigures,
): string[] {
  const remaining = parts.filter(({ id }) => id !== part.id);
  const changes = [
    totalChange(parts, remaining, figures),
    progressChange(part, remaining),
    part.colourIds.length > 0 &&
      "Its colour ticks go too, and the colours stay on the project's Supplies list.",
    Object.keys(part.colourStitches).length > 0 &&
      "The stitches you typed for them go as well, so any skeins worked out from their stitches change.",
    ...soFarChanges(parts, remaining, figures),
  ].filter((sentence) => typeof sentence === "string");

  return [
    ...(part.stitched > 0
      ? [
          `The ${stitchesText(part.stitched)} logged for it ${part.stitched === 1 ? "stays" : "stay"} on the project.`,
        ]
      : []),
    ...(changes.length > 0 ? changes : ["Everything else on the project stays as it is."]),
  ];
}
