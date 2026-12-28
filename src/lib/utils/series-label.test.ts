import { describe, expect, it } from "vitest";
import { seriesLabel } from "./series-label";

describe("seriesLabel", () => {
  it("says the name is a series", () => {
    expect(seriesLabel("Mini Bottles")).toBe("Mini Bottles series");
  });

  it.each(["Mini Bottles Series", "Celtic Santas series"])(
    "leaves %s alone, which already says so",
    (name) => {
      expect(seriesLabel(name)).toBe(name);
    },
  );

  it("still labels a name that only has series inside it", () => {
    expect(seriesLabel("Miniseries")).toBe("Miniseries series");
    expect(seriesLabel("Series of Santas")).toBe("Series of Santas series");
  });
});
