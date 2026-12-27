import type { PartData } from "@/types/chart";
import { getEffectiveStitchCount } from "@/lib/utils/size-category";
import { formatNumber } from "@/lib/utils/format-number";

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

/** A part is sized as a chart is: its count, or width × height when that is all there is. */
export function partSize(part: PartData) {
  return getEffectiveStitchCount(
    part.stitchCount ?? 0,
    part.stitchesWide ?? 0,
    part.stitchesHigh ?? 0,
  );
}

export function partSizeText(part: PartData): string {
  const { count, approximate } = partSize(part);
  if (count === 0) return "No stitch count yet";
  return `${formatNumber(count)} ${count === 1 ? "stitch" : "stitches"}${approximate ? " (approx.)" : ""}`;
}
