import type { PartData } from "@/types/chart";
import { formatCalendarDate } from "@/lib/utils/calendar-date";
import { formatNumber } from "@/lib/utils/format-number";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { partSize } from "@/lib/utils/size-category";

/** A part's size boxes as she typed them: text, so an empty box and a 0 stay apart until saved. */
export interface PartSizeText {
  width: string;
  height: string;
  count: string;
}

export const NO_SIZE_TEXT: PartSizeText = { width: "", height: "", count: "" };

const toText = (figure: number | null) => (figure === null ? "" : String(figure));
const toFigure = (text: string) => (text === "" ? null : Number(text));

export function sizeTextOf(part: PartData): PartSizeText {
  return {
    width: toText(part.stitchesWide),
    height: toText(part.stitchesHigh),
    count: toText(part.stitchCount),
  };
}

export function sizeInputOf(size: PartSizeText) {
  return {
    stitchCount: toFigure(size.count),
    stitchesWide: toFigure(size.width),
    stitchesHigh: toFigure(size.height),
  };
}

export interface NameAndSize extends ReturnType<typeof sizeInputOf> {
  name: string;
}

/**
 * What to save of a part's name and size: only what she changed, and nothing at all where none did.
 * A box in `sentBefore` goes again even when it is back to what it was: a save whose answer was lost
 * may have been kept.
 */
export function nameAndSizeChange(
  before: NameAndSize,
  typed: NameAndSize,
  sentBefore: Partial<NameAndSize>,
): Partial<NameAndSize> {
  const goes = (box: keyof NameAndSize) => typed[box] !== before[box] || box in sentBefore;
  return {
    ...(goes("name") && { name: typed.name }),
    ...(goes("stitchCount") && { stitchCount: typed.stitchCount }),
    ...(goes("stitchesWide") && { stitchesWide: typed.stitchesWide }),
    ...(goes("stitchesHigh") && { stitchesHigh: typed.stitchesHigh }),
  };
}

export function stitchesText(count: number): string {
  return `${formatNumber(count)} ${count === 1 ? "stitch" : "stitches"}`;
}

export function partSizeText(part: PartData): string {
  const { count, approximate } = partSize(part);
  if (count === 0) return "No stitch count yet";
  return `${stitchesText(count)}${approximate ? " (approx.)" : ""}`;
}

/** The one line under a part's name: when it was finished, or its size and how far into it she is. */
export function partLine(part: PartData): string {
  if (part.finishedAt) {
    return part.finishDate
      ? `Finished ${formatCalendarDate(part.finishDate)}`
      : "Finished · no date";
  }
  if (part.stitched === 0) return partSizeText(part);
  const { count } = partSize(part);
  if (count === 0) return `${stitchesText(part.stitched)} · no stitch count yet`;
  return `${formatNumber(part.stitched)} of ${stitchesText(count)}`;
}

/** What counts as stitched: a finished part is all of its size, whatever its sessions say. */
export function countedStitches(part: PartData): number {
  return part.finishedAt ? Math.max(part.stitched, partSize(part).count) : part.stitched;
}

/** Null for a part with no size: there is nothing to measure it against. */
export function partPercent(part: PartData): number | null {
  const { count } = partSize(part);
  return count === 0 ? null : calculateProgressPercent(countedStitches(part), count);
}
