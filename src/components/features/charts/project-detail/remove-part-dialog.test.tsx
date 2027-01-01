import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import type { PartData } from "@/types/chart";
import { RemovePartDialog } from "./remove-part-dialog";
import type { PartFigures } from "./remove-part-changes";

vi.mock("@/lib/actions/part-actions", () => ({ removePart: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const NOTHING_ELSE = "Everything else on the project stays as it is.";
const NO_COUNT = { stitchCount: 0, stitchesWide: 200, stitchesHigh: 150, isFormalKit: false };
const OWN_COUNT = { ...NO_COUNT, stitchCount: 5000 };
/** A thread whose skeins come from the stitches typed part by part, with two in hand */
const BLACK = {
  id: "black",
  stitchCount: 0,
  isNeedOverridden: false,
  quantityRequired: 3,
  quantityAcquired: 2,
};

const trio = (over: Partial<PartData> = {}) =>
  ["January", "February", "March"].map((name) =>
    createMockPart({ id: name, name, stitchCount: 1000, ...over }),
  );

/** The box asked about the first part, unless told another */
function boxFor(parts: PartData[], figures: Partial<PartFigures> = {}, part = parts[0]) {
  render(
    <RemovePartDialog
      open
      onOpenChange={vi.fn()}
      projectId="proj-1"
      part={part}
      parts={parts}
      figures={{ chart: OWN_COUNT, partsExpected: null, threads: [], ...figures }}
      fileCount={0}
    />,
  );
  return screen.getByRole("dialog");
}

describe("the project's total", () => {
  it("goes down with a part when it is the parts added up", () => {
    const box = boxFor(trio(), { chart: NO_COUNT });
    expect(box).toHaveTextContent("The project's total goes from 3,000 to 2,000 stitches.");
    expect(box).not.toHaveTextContent(NOTHING_ELSE);
  });

  it("is not mentioned when she typed the count herself", () => {
    const box = boxFor(trio());
    expect(box).not.toHaveTextContent("total");
    expect(box).toHaveTextContent(NOTHING_ELSE);
  });

  it("falls back to width × height when an expected part goes", () => {
    const box = boxFor(trio(), { chart: NO_COUNT, partsExpected: 3 });
    expect(box).toHaveTextContent(
      "The project's total goes from 3,000 to 30,000 stitches, its width × height.",
    );
    expect(box).not.toHaveTextContent(NOTHING_ELSE);
  });

  it("changes from width × height to the parts' sum when the one uncounted part goes", () => {
    const [january, ...others] = trio();
    const box = boxFor([{ ...january, stitchCount: null }, ...others], { chart: NO_COUNT });
    expect(box).toHaveTextContent("The project's total goes from 30,000 to 2,000 stitches.");
  });

  it("is not mentioned while it is width × height before and after", () => {
    const box = boxFor(trio(), { chart: NO_COUNT, partsExpected: 12 });
    expect(box).not.toHaveTextContent("total");
    expect(box).toHaveTextContent(NOTHING_ELSE);
  });
});

describe("the stitches logged for the part", () => {
  it("stay on the project", () => {
    expect(boxFor(trio({ stitched: 420 }))).toHaveTextContent(
      "The 420 stitches logged for it stay on the project.",
    );
  });

  it("reads right for one", () => {
    expect(boxFor(trio({ stitched: 1 }))).toHaveTextContent(
      "The 1 stitch logged for it stays on the project.",
    );
  });

  it("are not mentioned when there are none", () => {
    expect(boxFor(trio())).not.toHaveTextContent("logged");
  });
});

describe("the colours counted part by part", () => {
  const counted = trio({ colourIds: ["black"], colourStitches: { black: 100 } });
  const SO_FAR = "of the project's colours goes back to “so far” until every part is in";

  it("go back to so far when an expected part goes, whichever part it is", () => {
    const [january, february, march] = counted;
    const unticked = { ...march, colourIds: [], colourStitches: {} };
    const box = boxFor(
      [january, february, unticked],
      { threads: [BLACK], partsExpected: 3 },
      unticked,
    );
    expect(box).toHaveTextContent(
      `1 ${SO_FAR}, and skeins you have for it don't count as kitted until then.`,
    );
    expect(box).not.toHaveTextContent("colour ticks");
    expect(box).not.toHaveTextContent(NOTHING_ELSE);
  });

  it("counts them when there are several", () => {
    const both = trio({ colourIds: ["black", "red"], colourStitches: { black: 100, red: 50 } });
    const box = boxFor(both, { threads: [BLACK, { ...BLACK, id: "red" }], partsExpected: 3 });
    expect(box).toHaveTextContent(
      "2 of the project's colours go back to “so far” until every part is in, and skeins you have for them don't count",
    );
  });

  it.each([
    ["none are in hand", { threads: [{ ...BLACK, quantityAcquired: 0 }] }],
    ["its need is unknown", { threads: [{ ...BLACK, quantityRequired: null }] }],
    [
      "the kit came with its floss",
      { threads: [BLACK], chart: { ...OWN_COUNT, isFormalKit: true } },
    ],
  ])("says nothing of kitting when %s", (_, figures) => {
    const box = boxFor(counted, { partsExpected: 3, ...figures });
    expect(box).toHaveTextContent(`1 ${SO_FAR}.`);
    expect(box).not.toHaveTextContent("kitted");
  });

  describe("on a project that shares the colour", () => {
    /** Nothing on its own line, and what they need in hand between them, unless told otherwise */
    const shared = { need: 3, have: 3, typed: null, soFar: [] };
    const box = (line: Partial<typeof BLACK>, over: Partial<PartFigures["threads"][0]["shared"]>) =>
      boxFor(counted, {
        partsExpected: 3,
        threads: [{ ...BLACK, ...line, shared: { ...shared, ...over } }],
      });

    it("warns when another project holds the skeins", () => {
      expect(box({ quantityAcquired: 0 }, {})).toHaveTextContent(
        `1 ${SO_FAR}, and skeins you have for it don't count as kitted until then.`,
      );
    });

    it.each([
      ["she typed a need for them all", { typed: 3 }],
      ["another project's line leaves the need unknown", { need: null }],
      ["another project's colour is so far already", { soFar: ["Guitar: 1 part not counted"] }],
      ["none of them has any", { have: 0 }],
    ])("says nothing of kitting when %s", (_, over) => {
      const asked = box({ quantityAcquired: 2 }, over);
      expect(asked).toHaveTextContent(`1 ${SO_FAR}.`);
      expect(asked).not.toHaveTextContent("kitted");
    });
  });

  it.each([
    ["she expects no number of parts", { threads: [BLACK], partsExpected: null }],
    ["parts were still to come", { threads: [BLACK], partsExpected: 12 }],
    [
      "she typed the colour's count",
      { threads: [{ ...BLACK, stitchCount: 300 }], partsExpected: 3 },
    ],
    [
      "she typed the colour's need",
      { threads: [{ ...BLACK, isNeedOverridden: true }], partsExpected: 3 },
    ],
  ])("are not mentioned when %s", (_, figures) => {
    expect(boxFor(counted, figures)).not.toHaveTextContent("so far");
  });

  it("stop being so far when the one part without a figure goes", () => {
    const [january, ...others] = counted;
    const box = boxFor([{ ...january, colourStitches: {} }, ...others], { threads: [BLACK] });
    expect(box).toHaveTextContent("1 of the project's colours is no longer “so far”.");
  });
});

it("never says nothing else changes beside ticks that go", () => {
  const box = boxFor(trio({ colourIds: ["black"] }), { threads: [BLACK] });
  expect(box).toHaveTextContent("Its colour ticks go");
  expect(box).not.toHaveTextContent(NOTHING_ELSE);
});
