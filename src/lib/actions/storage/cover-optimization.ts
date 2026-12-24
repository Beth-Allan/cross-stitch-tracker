/**
 * The cover-image pipeline step shared by the save path and the one-off backfill
 * of the covers already in the library.
 *
 * Deliberately **not** a `"use server"` module: every export of one of those is a
 * callable POST endpoint, and `optimizeCoverImage` re-points a chart's row at keys
 * it was handed. It belongs to its callers, which resolve the chart from an
 * ownership-checked row first, and to nobody else.
 */
import { processAndStoreImage } from "@/lib/actions/storage/image-storage";
import { prisma } from "@/lib/db";
import { discardStoredObjects } from "@/lib/r2";
import { isNoMatchingRowError } from "@/lib/utils/action-errors";
import { COVER_NOT_ON_CHART_ERROR } from "@/lib/validations/upload";

export const COVER_WARNING = "Cover photo saved, but a smaller copy could not be made";

/** The chart stopped naming the cover while it was being processed: replaced, removed or deleted. */
export const COVER_NO_LONGER_CURRENT = "The chart no longer names this cover";

export type CoverOptimizationOutcome =
  { ok: true; coverKey: string; thumbnailKey: string | null } | { ok: false; reason: string };

/**
 * Puts a cover through the same pipeline session photos use — a 1200px WebP plus
 * a 400px thumbnail — and points the chart at both. On failure this leaves the row
 * alone, so the caller's old keys are still live, unless the reason is
 * `COVER_NO_LONGER_CURRENT`: then something else has rewritten the row.
 *
 * `processAndStoreImage` signals failure by *returning*, not by throwing, so a
 * caller that only wrapped it in `try` would read every failure as a success and
 * go on to delete the objects the chart is still displaying.
 */
export async function optimizeCoverImage(
  chartId: string,
  rawKey: string,
): Promise<CoverOptimizationOutcome> {
  let result;
  try {
    result = await processAndStoreImage(chartId, rawKey, "covers");
  } catch (err) {
    console.error("Cover optimization failed (chart kept the raw upload):", err);
    return { ok: false, reason: "Failed to process image" };
  }

  if (!result.success) {
    if (result.error === COVER_NOT_ON_CHART_ERROR) {
      return { ok: false, reason: COVER_NO_LONGER_CURRENT };
    }
    console.error("Cover optimization failed (chart kept the raw upload):", result.error);
    return { ok: false, reason: result.error };
  }

  // The row names the derivatives before anything is deleted — the ordering that
  // keeps a chart from ever pointing at an object that is already gone. `where` names
  // the processed cover too, so a cover replaced in the meantime is never put back:
  // the database checks and writes in one statement, which a read beforehand could not.
  try {
    await prisma.chart.update({
      where: { id: chartId, coverImageUrl: rawKey },
      data: { coverImageUrl: result.optimizedKey, coverThumbnailUrl: result.thumbnailKey },
    });
  } catch (err) {
    // On the save path the chart itself is already committed by now, so this
    // cannot fail the save — the caller would have the user save a second copy of
    // a chart that exists.
    const noLongerCurrent = isNoMatchingRowError(err);
    if (!noLongerCurrent) {
      console.error("Cover optimization could not be recorded (chart kept the raw upload):", err);
    }
    // These two are named here and nowhere else. Dropping them now is the only
    // chance anything ever has to name them again.
    await discardStoredObjects(
      [result.optimizedKey, result.thumbnailKey],
      `chart ${chartId} unrecorded cover`,
    );
    return {
      ok: false,
      reason: noLongerCurrent ? COVER_NO_LONGER_CURRENT : "Failed to process image",
    };
  }

  return { ok: true, coverKey: result.optimizedKey, thumbnailKey: result.thumbnailKey };
}
