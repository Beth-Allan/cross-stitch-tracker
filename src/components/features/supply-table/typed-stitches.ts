import { formatNumber } from "@/lib/utils/format-number";

/** For a box that takes a colour off its parts: what she typed for it on them goes with the ticks. */
export function typedStitchesGo(count: number): string {
  if (count === 0) return "";
  return `The ${formatNumber(count)} ${count === 1 ? "stitch" : "stitches"} you typed for it there ${count === 1 ? "goes" : "go"} too.`;
}
