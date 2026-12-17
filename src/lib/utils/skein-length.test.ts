import { describe, expect, it } from "vitest";
import { skeinLengthForDisplay, skeinLengthToMm } from "./skein-length";

describe("skeinLengthToMm", () => {
  it("reads metres as thousands of millimetres", () => {
    // THR-008: a DMC skein is 8 m
    expect(skeinLengthToMm(8, "m")).toBe(8000);
  });

  it("reads a yard as 914.4 millimetres, so 5 yd is exact", () => {
    // THR-009: a Weeks Dye Works skein is 5 yd = 4572 mm (the F-16a note's own figure)
    expect(skeinLengthToMm(5, "yd")).toBe(4572);
  });

  it("rounds to the whole millimetre the column holds", () => {
    // 11 yd = 10058.4 mm
    expect(skeinLengthToMm(11, "yd")).toBe(10058);
    // 8.7 yd = 7955.28 mm
    expect(skeinLengthToMm(8.7, "yd")).toBe(7955);
    expect(skeinLengthToMm(0.0004, "m")).toBe(0);
  });
});

describe("skeinLengthForDisplay", () => {
  it("shows a whole number of metres in metres", () => {
    expect(skeinLengthForDisplay(8000)).toEqual({ value: "8", unit: "m" });
    expect(skeinLengthForDisplay(50000)).toEqual({ value: "50", unit: "m" });
  });

  it("shows a length typed in yards in yards", () => {
    expect(skeinLengthForDisplay(4572)).toEqual({ value: "5", unit: "yd" });
    expect(skeinLengthForDisplay(10058)).toEqual({ value: "11", unit: "yd" });
    expect(skeinLengthForDisplay(7955)).toEqual({ value: "8.7", unit: "yd" });
  });

  it("falls back to metres, to the millimetre, for any other length", () => {
    expect(skeinLengthForDisplay(1234)).toEqual({ value: "1.234", unit: "m" });
    expect(skeinLengthForDisplay(8500)).toEqual({ value: "8.5", unit: "m" });
  });

  it("shows an unknown length as a blank box in metres", () => {
    expect(skeinLengthForDisplay(null)).toEqual({ value: "", unit: "m" });
  });
});
