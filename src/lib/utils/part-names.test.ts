import { describe, it, expect } from "vitest";
import { nextPartName, patternName } from "./part-names";

describe("patternName", () => {
  it("names months in order from the starting month, and wraps past December", () => {
    expect([0, 1, 2, 3].map((i) => patternName("Months", i, "November"))).toEqual([
      "November",
      "December",
      "January",
      "February",
    ]);
  });

  it("numbers parts from 1", () => {
    expect([0, 1, 2].map((i) => patternName("Part 1, 2, 3", i, "January"))).toEqual([
      "Part 1",
      "Part 2",
      "Part 3",
    ]);
  });

  it("leaves her own names blank for her to type", () => {
    expect(patternName("My own", 0, "January")).toBe("");
  });
});

describe("nextPartName", () => {
  it.each([
    ["Part 3", "Part 4"],
    ["Part 9", "Part 10"],
    ["Window 11", "Window 12"],
    ["March", "April"],
    ["December", "January"],
    ["Border", ""],
    ["2026", ""],
  ])("after %s comes '%s'", (last, next) => {
    expect(nextPartName(last)).toBe(next);
  });

  it("starts at Part 1 when there are none", () => {
    expect(nextPartName(undefined)).toBe("Part 1");
  });
});
