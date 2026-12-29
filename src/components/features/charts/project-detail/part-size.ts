import type { PartData } from "@/types/chart";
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

export function stitchesText(count: number): string {
  return `${formatNumber(count)} ${count === 1 ? "stitch" : "stitches"}`;
}

export function partSizeText(part: PartData): string {
  const { count, approximate } = partSize(part);
  if (count === 0) return "No stitch count yet";
  return `${stitchesText(count)}${approximate ? " (approx.)" : ""}`;
}

/** The one line under a part's name: its size, and how far into it she is once she has started. */
export function partLine(part: PartData): string {
  if (part.stitched === 0) return partSizeText(part);
  const { count } = partSize(part);
  if (count === 0) return `${stitchesText(part.stitched)} · no stitch count yet`;
  return `${formatNumber(part.stitched)} of ${stitchesText(count)}`;
}

/** Null for a part with no size: there is nothing to measure it against. */
export function partPercent(part: PartData): number | null {
  const { count } = partSize(part);
  return count === 0 ? null : calculateProgressPercent(part.stitched, count);
}
