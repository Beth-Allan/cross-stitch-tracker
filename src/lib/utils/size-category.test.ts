import { describe, expect, it } from "vitest";
import {
  calculateSizeCategory,
  chartTotal,
  countDisagreement,
  chartTotalStitches,
  getEffectiveStitchCount,
  SIZE_COLORS,
} from "./size-category";

describe("calculateSizeCategory", () => {
  it("returns Mini for 0 stitches", () => expect(calculateSizeCategory(0)).toBe("Mini"));
  it("returns Mini for 999 stitches", () => expect(calculateSizeCategory(999)).toBe("Mini"));
  it("returns Small at 1000 boundary", () => expect(calculateSizeCategory(1000)).toBe("Small"));
  it("returns Small for 4999", () => expect(calculateSizeCategory(4999)).toBe("Small"));
  it("returns Medium at 5000 boundary", () => expect(calculateSizeCategory(5000)).toBe("Medium"));
  it("returns Medium for 24999", () => expect(calculateSizeCategory(24999)).toBe("Medium"));
  it("returns Large at 25000 boundary", () => expect(calculateSizeCategory(25000)).toBe("Large"));
  it("returns Large for 49999", () => expect(calculateSizeCategory(49999)).toBe("Large"));
  it("returns BAP at 50000 boundary", () => expect(calculateSizeCategory(50000)).toBe("BAP"));
  it("returns BAP for very large counts", () => expect(calculateSizeCategory(500000)).toBe("BAP"));
});

describe("getEffectiveStitchCount", () => {
  it("uses explicit count when > 0", () => {
    expect(getEffectiveStitchCount(10000, 100, 200)).toEqual({
      count: 10000,
      approximate: false,
    });
  });
  it("calculates from dimensions when count is 0", () => {
    expect(getEffectiveStitchCount(0, 100, 200)).toEqual({
      count: 20000,
      approximate: true,
    });
  });
  it("returns 0 when no count and no dimensions", () => {
    expect(getEffectiveStitchCount(0, 0, 0)).toEqual({
      count: 0,
      approximate: false,
    });
  });
  it("ignores dimensions when only width provided", () => {
    expect(getEffectiveStitchCount(0, 100, 0)).toEqual({
      count: 0,
      approximate: false,
    });
  });
});

describe("chartTotal", () => {
  const blank = { stitchCount: 0, stitchesWide: 0, stitchesHigh: 0 };
  const sized = { ...blank, stitchesWide: 100, stitchesHigh: 150 };
  const counted = (stitchCount: number) => ({
    stitchCount,
    stitchesWide: null,
    stitchesHigh: null,
  });
  const unsized = { stitchCount: null, stitchesWide: null, stitchesHigh: null };
  const thousands = (howMany: number) => Array.from({ length: howMany }, () => counted(1000));
  const known = (count: number) => ({ count, approximate: false, soFar: false });
  const byDimensions = { count: 15000, approximate: true, soFar: false };

  it("keeps her own count over parts that add up to something else", () => {
    const project = { partsExpected: 2, parts: [counted(6000), counted(6400)] };
    expect(chartTotal({ ...sized, stitchCount: 10000 }, project)).toEqual(known(10000));
  });

  it("is the parts' sum over width × height once all twelve are in and counted", () => {
    expect(chartTotal(sized, { partsExpected: 12, parts: thousands(12) })).toEqual(known(12000));
  });

  it("is width × height while three of twelve are in", () => {
    expect(chartTotal(sized, { partsExpected: 12, parts: thousands(3) })).toEqual(byDimensions);
  });

  it("is the parts so far while three of twelve are in and nothing else is known", () => {
    const project = { partsExpected: 12, parts: thousands(3) };
    expect(chartTotal(blank, project)).toEqual({ count: 3000, approximate: false, soFar: true });
    expect(chartTotalStitches(blank, project)).toBe(0);
  });

  it("is final for a trio with no expected number", () => {
    const project = { partsExpected: null, parts: thousands(3) };
    expect(chartTotal(blank, project)).toEqual(known(3000));
    expect(chartTotalStitches(blank, project)).toBe(3000);
  });

  it("waits for a part with no size, even with all twelve in", () => {
    const project = { partsExpected: 12, parts: [...thousands(11), unsized] };
    expect(chartTotal(blank, project)).toEqual({ count: 11000, approximate: false, soFar: true });
    expect(chartTotal(sized, project)).toEqual(byDimensions);
  });

  it("counts every part when more are in than expected", () => {
    expect(chartTotal(blank, { partsExpected: 2, parts: thousands(3) })).toEqual(known(3000));
  });

  describe("a SAL whose first part, the frame, carries the whole design's width × height", () => {
    const design = { ...blank, stitchesWide: 200, stitchesHigh: 300 };
    const frame = (stitchCount: number | null) => ({
      stitchCount,
      stitchesWide: 200,
      stitchesHigh: 300,
    });
    const others = Array.from({ length: 8 }, () => counted(5000));

    it("is the design's width × height while the frame has no count", () => {
      const project = { partsExpected: 9, parts: [frame(null), ...others] };
      expect(chartTotal(design, project)).toEqual({
        count: 60000,
        approximate: true,
        soFar: false,
      });
    });

    it("is the parts' sum once the frame has a count", () => {
      const project = { partsExpected: 9, parts: [frame(9000), ...others] };
      expect(chartTotal(design, project)).toEqual(known(49000));
    });

    it("leaves the frame out of a total that is so far", () => {
      const project = { partsExpected: 9, parts: [frame(null), ...others] };
      expect(chartTotal(blank, project)).toEqual({
        count: 40000,
        approximate: false,
        soFar: true,
      });
    });
  });

  it("is unknown when the only size anywhere is a part's width × height", () => {
    const part = { stitchCount: null, stitchesWide: 50, stitchesHigh: 40 };
    expect(chartTotal(blank, { partsExpected: null, parts: [part] })).toEqual(known(0));
  });

  it("is unknown with no size anywhere", () => {
    expect(chartTotal(blank, { partsExpected: 12, parts: [] })).toEqual(known(0));
    expect(chartTotal(blank, { partsExpected: null, parts: [unsized] })).toEqual(known(0));
    expect(chartTotal(blank, null)).toEqual(known(0));
  });
});

describe("countDisagreement", () => {
  const twelve = [1000, 1000, 1000, 1000, 1100, 1100, 1000, 1000, 1100, 1100, 1000, 1000];
  const counted = (counts: (number | null)[]) =>
    counts.map((stitchCount) => ({ stitchCount, stitchesWide: null, stitchesHigh: null }));
  const typed = { stitchCount: 10000, stitchesWide: 100, stitchesHigh: 150 };
  const all = { partsExpected: 12, parts: counted(twelve), partsSumKept: null };

  it("names both figures when twelve counted parts add up to something else", () => {
    expect(countDisagreement(typed, all)).toEqual({
      ownCount: 10000,
      partsSum: 12400,
      hasDimensions: true,
    });
  });

  it.each([
    ["neither is known", 0, 0],
    ["only the width is known", 100, 0],
  ])("says the chart has no width × height when %s", (_, stitchesWide, stitchesHigh) => {
    const chart = { stitchCount: 10000, stitchesWide, stitchesHigh };
    expect(countDisagreement(chart, all)?.hasDimensions).toBe(false);
  });

  it("stays away for the sum she kept her count against, and returns for another", () => {
    expect(countDisagreement(typed, { ...all, partsSumKept: 12400 })).toBeNull();
    expect(countDisagreement(typed, { ...all, partsSumKept: 12300 })?.partsSum).toBe(12400);
  });

  it.each([
    ["she typed no count", { ...typed, stitchCount: 0 }, all],
    ["the parts add up to her count", { ...typed, stitchCount: 12400 }, all],
    ["three of twelve are in", typed, { ...all, parts: counted([1000, 1000, 1000]) }],
    ["one of twelve has no count", typed, { ...all, parts: counted([...twelve.slice(1), null]) }],
    [
      "one of twelve has only a width × height",
      typed,
      {
        ...all,
        parts: [
          ...counted(twelve.slice(1)),
          { stitchCount: null, stitchesWide: 100, stitchesHigh: 150 },
        ],
      },
    ],
    ["there are no parts", typed, { ...all, partsExpected: null, parts: [] }],
    ["there is no project", typed, null],
  ])("is nothing when %s", (_, chart, project) => {
    expect(countDisagreement(chart, project)).toBeNull();
  });
});

describe("SIZE_COLORS", () => {
  it("uses -50 shade background for Mini", () => {
    expect(SIZE_COLORS.Mini.bg).toContain("bg-blue-50");
    expect(SIZE_COLORS.Mini.bg).not.toContain("bg-blue-100");
  });

  it("uses -50 shade background for Small", () => {
    expect(SIZE_COLORS.Small.bg).toContain("bg-green-50");
    expect(SIZE_COLORS.Small.bg).not.toContain("bg-green-100");
  });

  it("uses -50 shade background for Medium", () => {
    expect(SIZE_COLORS.Medium.bg).toContain("bg-amber-50");
    expect(SIZE_COLORS.Medium.bg).not.toContain("bg-amber-100");
  });

  it("uses -50 shade background for Large", () => {
    expect(SIZE_COLORS.Large.bg).toContain("bg-orange-50");
    expect(SIZE_COLORS.Large.bg).not.toContain("bg-orange-100");
  });

  it("uses -50 shade background for BAP", () => {
    expect(SIZE_COLORS.BAP.bg).toContain("bg-red-50");
    expect(SIZE_COLORS.BAP.bg).not.toContain("bg-red-100");
  });
});
