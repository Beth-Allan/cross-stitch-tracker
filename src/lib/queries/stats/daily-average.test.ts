import { describe, expect, it } from "vitest";
import { dailyAverage } from "./daily-average";

describe("dailyAverage", () => {
  it("counts every calendar day in the stretch, the first and the last included", () => {
    // SES-004's own example: 300 stitches, Monday 2026-12-07 to Friday 2026-12-11
    expect(dailyAverage(300, "2026-12-07", "2026-12-11")).toBe(60);
  });

  it("gives a stretch that starts and ends on the same day one day", () => {
    expect(dailyAverage(120, "2026-12-07", "2026-12-07")).toBe(120);
  });

  it("counts calendar days across a daylight-saving change", () => {
    // 2026-03-07 to 2026-03-09 spans Edmonton's 23-hour day
    expect(dailyAverage(300, "2026-03-07", "2026-03-09")).toBe(100);
  });

  it("has no average when the stretch starts after it ends", () => {
    // a session logged ahead of Edmonton is dated tomorrow there
    expect(dailyAverage(100, "2026-12-08", "2026-12-07")).toBeNull();
    expect(dailyAverage(100, "2026-12-10", "2026-12-07")).toBeNull();
  });
});
