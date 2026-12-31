import { describe, expect, it } from "vitest";
import { DMC_LINE } from "@/__tests__/mocks";
import { sharedFigures, type LineToAdd } from "./shared-figures";
import { skeinsBeforeRounding } from "./skein-calculator";

/** A line worked out from its stitches: 14 count, 2 strands, 20% waste, 273 inches a skein. */
const stitches = (stitchCount: number): LineToAdd => ({
  ...typed(0),
  need: skeinsBeforeRounding({
    stitchCount,
    strandCount: 2,
    fabricCount: 14,
    overCount: 1,
    wastePercent: 20,
    line: DMC_LINE,
  }),
});

/** A line whose need is its project's own number, or unknown. */
function typed(need: number | null): LineToAdd {
  return { projectId: "p1", need, have: 0, notInUse: false, soFar: null };
}

const unticked = (line: LineToAdd): LineToAdd => ({ ...line, notInUse: true });

const PARTS_IN = "1 of 2 parts in. More may be needed.";

describe("sharedFigures", () => {
  describe("the worked-out need", () => {
    it("adds stitches before rounding: three lines of 500 are 1 skein, where their own read 1 each", () => {
      // 1,500 × 2.4 / 3,822 = 0.942
      const figures = sharedFigures([stitches(500), stitches(500), stitches(500)], null);
      expect(figures).toMatchObject({ workedOut: 1, need: 1, typed: null, mustChoose: false });
    });

    it("gives three lines of 900 two skeins, where their own read 3", () => {
      // 2,700 × 2.4 / 3,822 = 1.695
      expect(sharedFigures([stitches(900), stitches(900), stitches(900)], null).need).toBe(2);
    });

    it("adds a need typed on a project on top: 500, 500 and a typed 2 are 3", () => {
      expect(sharedFigures([stitches(500), stitches(500), typed(2)], null).need).toBe(3);
    });

    it("adds up needs with no stitches behind them, as beads and specialty items have", () => {
      expect(sharedFigures([typed(2), typed(3)], null).need).toBe(5);
    });

    it("holds stitches that come to nothing at one skein between them, not one each", () => {
      expect(sharedFigures([stitches(0), stitches(0)], null).need).toBe(1);
    });

    it("is unknown when a ticked line's need is, whatever the others say", () => {
      const figures = sharedFigures([stitches(500), typed(null), typed(2)], null);
      expect(figures).toMatchObject({ workedOut: null, need: null, mustChoose: false });
    });
  });

  describe("a need typed for the shared projects", () => {
    it("shows both and counts the larger once the worked-out one rises above what hers was typed against", () => {
      const hers = { typedNeed: 3, workedOutNeed: 4 };
      expect(sharedFigures([typed(2), typed(2)], hers)).toMatchObject({
        workedOut: 4,
        typed: 3,
        need: 3,
        mustChoose: false,
      });
      expect(sharedFigures([typed(2), typed(2), typed(2)], hers)).toMatchObject({
        workedOut: 6,
        typed: 3,
        need: 6,
        mustChoose: true,
      });
    });

    it("counts hers when it is the larger of the two", () => {
      const figures = sharedFigures([typed(6)], { typedNeed: 10, workedOutNeed: 4 });
      expect(figures).toMatchObject({ workedOut: 6, typed: 10, need: 10, mustChoose: true });
    });

    it("leaves nothing to choose when the worked-out one rises to the number she typed", () => {
      const figures = sharedFigures([typed(6)], { typedNeed: 6, workedOutNeed: 4 });
      expect(figures).toMatchObject({ need: 6, mustChoose: false });
    });

    it("stands when the worked-out one falls", () => {
      const figures = sharedFigures([typed(1)], { typedNeed: 3, workedOutNeed: 4 });
      expect(figures).toMatchObject({ workedOut: 1, need: 3, mustChoose: false });
    });

    it("stands while the worked-out one is unknown", () => {
      const figures = sharedFigures([typed(null)], { typedNeed: 3, workedOutNeed: 1 });
      expect(figures).toMatchObject({ workedOut: null, typed: 3, need: 3, mustChoose: false });
    });

    it("typed against an unknown one, stands until that is known and higher than hers", () => {
      const hers = { typedNeed: 3, workedOutNeed: null };
      expect(sharedFigures([typed(3)], hers)).toMatchObject({ need: 3, mustChoose: false });
      expect(sharedFigures([typed(4)], hers)).toMatchObject({ need: 4, mustChoose: true });
    });
  });

  describe("an unticked line", () => {
    it("adds nothing to the need, known or not, and its have is counted", () => {
      const lines = [
        { ...typed(2), have: 1 },
        unticked({ ...typed(5), have: 2 }),
        unticked({ ...typed(null), have: 4, soFar: PARTS_IN }),
      ];
      expect(sharedFigures(lines, null)).toMatchObject({ need: 2, have: 7, soFar: [] });
    });

    it("needs nothing when no line is ticked, and her number is back when one is", () => {
      const hers = { typedNeed: 3, workedOutNeed: 2 };
      const line = { ...typed(2), have: 5 };
      expect(sharedFigures([unticked(line), unticked(typed(null))], hers)).toEqual({
        workedOut: 0,
        typed: 3,
        need: 0,
        mustChoose: false,
        have: 5,
        soFar: [],
      });
      expect(sharedFigures([line, unticked(typed(null))], hers).need).toBe(3);
    });
  });

  describe("a need that is only so far", () => {
    const soFar = { ...stitches(500), projectId: "p2", soFar: PARTS_IN };

    it("makes the shared need so far, saying whose line it is and why", () => {
      expect(sharedFigures([stitches(500), soFar], null)).toMatchObject({
        need: 1,
        soFar: [{ projectId: "p2", reason: PARTS_IN }],
      });
    });

    it("can be unknown as well", () => {
      expect(sharedFigures([typed(null), soFar], null)).toMatchObject({
        need: null,
        soFar: [{ projectId: "p2", reason: PARTS_IN }],
      });
    });

    it("is final while her number is the one counted, and so far again when the worked-out one is", () => {
      expect(sharedFigures([soFar], { typedNeed: 2, workedOutNeed: 1 }).soFar).toEqual([]);
      const risen = sharedFigures([soFar, typed(2)], { typedNeed: 2, workedOutNeed: 1 });
      expect(risen).toMatchObject({ need: 3, soFar: [{ projectId: "p2", reason: PARTS_IN }] });
    });
  });
});
