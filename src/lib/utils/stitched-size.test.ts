import { describe, expect, it } from "vitest";
import { formatSize, stitchedSize } from "./stitched-size";

const design = (stitchesWide: number, stitchesHigh: number, overCount: number) => ({
  stitchesWide,
  stitchesHigh,
  overCount,
});

describe("stitchedSize", () => {
  it.each([
    [28, 2, 10, 7],
    [14, 1, 10, 7],
    [28, 1, 5, 3.5],
  ])("sizes 140 x 98 stitches on %i count over %i as %f x %f inches", (count, over, wide, high) => {
    expect(stitchedSize(design(140, 98, over), count)).toEqual({ wide, high });
  });

  it.each([
    [0, 98],
    [140, 0],
    [0, 0],
  ])("gives no size for %i x %i stitches, never a size of 0", (wide, high) => {
    expect(stitchedSize(design(wide, high, 1), 14)).toBeNull();
  });
});

describe("formatSize", () => {
  it("rounds up to a tenth of an inch, as every size the app works out does", () => {
    // 58 and 50 stitches at 14 to the inch are 4.142 and 3.571
    expect(formatSize({ wide: 58 / 14, high: 50 / 14 })).toBe('4.2" x 3.6"');
    expect(formatSize({ wide: 10, high: 7 })).toBe('10.0" x 7.0"');
  });
});
