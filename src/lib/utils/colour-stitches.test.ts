import { describe, expect, it } from "vitest";
import { colourStitches } from "./colour-stitches";

const NO_MORE_PARTS = { partsIn: 3, partsExpected: null };
const line = (stitchCount: number, partCounts: (number | null)[], isNeedOverridden = false) => ({
  stitchCount,
  partCounts,
  isNeedOverridden,
});

describe("colourStitches", () => {
  it("adds up its parts when it has no count of its own", () => {
    expect(colourStitches(line(0, [420, 260]), NO_MORE_PARTS)).toEqual({
      count: 680,
      partsSum: 680,
      soFar: null,
    });
  });

  it("takes its own count over the parts', which then leave nothing open", () => {
    expect(colourStitches(line(700, [420, null]), NO_MORE_PARTS)).toEqual({
      count: 700,
      partsSum: 420,
      soFar: null,
    });
  });

  it("is so far while one of its parts is uncounted, and says how many are", () => {
    expect(colourStitches(line(0, [420, null, 260]), NO_MORE_PARTS)).toMatchObject({
      count: 680,
      soFar: "2 of its 3 parts counted. More may be needed.",
    });
  });

  it("is so far while parts she expects are still to come, though each one in is counted", () => {
    const parts = { partsIn: 3, partsExpected: 12 };

    expect(colourStitches(line(0, [420, 260, 96]), parts).soFar).toBe(
      "3 of 12 parts in. More may be needed.",
    );
    expect(colourStitches(line(0, [420, 260, 96]), { ...parts, partsIn: 12 }).soFar).toBeNull();
  });

  it("names the uncounted parts first when parts are missing too", () => {
    expect(colourStitches(line(0, [420, null]), { partsIn: 3, partsExpected: 12 }).soFar).toBe(
      "1 of its 2 parts counted. More may be needed.",
    );
  });

  it("says nothing of a colour with no count anywhere", () => {
    const nothing = { count: 0, partsSum: 0, soFar: null };
    const stillComing = { partsIn: 3, partsExpected: 12 };

    expect(colourStitches(line(0, []), stillComing)).toEqual(nothing);
    expect(colourStitches(line(0, [null, null]), stillComing)).toEqual(nothing);
  });

  it("never calls a need she typed so far", () => {
    expect(colourStitches(line(0, [420, null], true), NO_MORE_PARTS)).toMatchObject({
      count: 420,
      soFar: null,
    });
  });
});
