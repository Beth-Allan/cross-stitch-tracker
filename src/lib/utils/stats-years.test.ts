import { describe, expect, it } from "vitest";
import { firstStatsYear } from "./stats-years";

describe("firstStatsYear", () => {
  it.each([
    ["the first year with a session", 2023, 2023],
    ["the earliest year the stats actions accept, when the first session is older", 2018, 2020],
    ["the current year, when the only session is dated in the next one", 2027, 2026],
    ["the earliest accepted year, when the first session's year is not known", null, 2020],
  ])("is %s", (_case, firstSessionYear, expected) => {
    expect(firstStatsYear(firstSessionYear, 2026)).toBe(expected);
  });
});
