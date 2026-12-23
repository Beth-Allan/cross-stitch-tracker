import { describe, expect, it } from "vitest";
import { formatNumber } from "./format-number";

describe("formatNumber", () => {
  it("separates thousands with commas", () => {
    expect(formatNumber(1234567)).toBe("1,234,567");
  });

  it("leaves a number under a thousand as it is", () => {
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(999)).toBe("999");
  });
});
