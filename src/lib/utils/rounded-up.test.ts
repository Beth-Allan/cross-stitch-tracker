import { describe, expect, it } from "vitest";
import { roundedUp } from "./rounded-up";

describe("roundedUp", () => {
  it.each([
    ["2.1", 3],
    ["2", 2],
    ["0.5", 1],
    ["1e3", 1000],
  ])("reads %s as %d", (typed, whole) => {
    expect(roundedUp(typed)).toBe(whole);
  });

  it.each(["", "   ", "abc"])("reads %j as no number", (typed) => {
    expect(roundedUp(typed)).toBeNaN();
  });
});
