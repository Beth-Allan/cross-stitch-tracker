import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { getDayOfWeekPattern } from "./day-of-week";

const holder = vi.hoisted(() => ({ database: null as unknown as StatsDatabase }));

vi.mock("@/lib/db", () => ({
  get prisma() {
    return holder.database.prisma;
  },
}));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
}));

beforeAll(async () => {
  holder.database = await startStatsDatabase();
}, 60_000);

beforeEach(() => holder.database.reset());

afterAll(() => holder.database?.close());

describe("getDayOfWeekPattern", () => {
  it("returns 7 DayOfWeekData entries (Mon through Sun)", async () => {
    const result = await getDayOfWeekPattern("user-1");

    expect(result).toEqual(
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((dayOfWeek) => ({
        dayOfWeek,
        avgStitches: 0,
      })),
    );
  });

  it("avgStitches calculated correctly per day of week", async () => {
    // 2026-05-11 and 2026-05-18 are Mondays, 2026-05-12 a Tuesday
    await holder.database.seed([
      { date: "2026-05-11", stitchCount: 100 },
      { date: "2026-05-18", stitchCount: 200 },
      { date: "2026-05-12", stitchCount: 300 },
    ]);

    const result = await getDayOfWeekPattern("user-1");

    expect(result.find((d) => d.dayOfWeek === "Mon")!.avgStitches).toBe(150);
    expect(result.find((d) => d.dayOfWeek === "Tue")!.avgStitches).toBe(300);
    expect(result.find((d) => d.dayOfWeek === "Wed")!.avgStitches).toBe(0);
  });

  it("rounds an average to the nearest whole stitch, a half upwards", async () => {
    await holder.database.seed([
      { date: "2026-05-11", stitchCount: 100 },
      { date: "2026-05-18", stitchCount: 101 },
    ]);

    const result = await getDayOfWeekPattern("user-1");

    expect(result[0]).toEqual({ dayOfWeek: "Mon", avgStitches: 101 });
  });

  it("leaves out another user's sessions", async () => {
    await holder.database.seed([
      { date: "2026-05-11", stitchCount: 100 },
      { date: "2026-05-11", stitchCount: 900, project: "theirs", userId: "user-2" },
    ]);

    const result = await getDayOfWeekPattern("user-1");

    expect(result[0].avgStitches).toBe(100);
  });

  it("reads at most one row per weekday, however many sessions there are", async () => {
    await holder.database.seed(
      Array.from({ length: 28 }, (_, i) => ({
        date: `2026-05-${String(i + 1).padStart(2, "0")}`,
        stitchCount: 10,
      })),
    );

    const result = await getDayOfWeekPattern("user-1");

    expect(result.map((d) => d.avgStitches)).toEqual([10, 10, 10, 10, 10, 10, 10]);
    expect(holder.database.largestRead()).toBe(7);
  });
});

describe("getDayOfWeekPattern — calendar-date convention", () => {
  it("puts a session dated Monday on Monday, not the Sunday before", async () => {
    await holder.database.seed([{ date: "2026-05-11", stitchCount: 100 }]);

    const result = await getDayOfWeekPattern("user-1");

    expect(result.find((d) => d.dayOfWeek === "Mon")!.avgStitches).toBe(100);
    expect(result.find((d) => d.dayOfWeek === "Sun")!.avgStitches).toBe(0);
  });

  it("places every weekday correctly across a full week", async () => {
    // 2026-05-10 is a Sunday
    await holder.database.seed([
      { date: "2026-05-10", stitchCount: 70 },
      { date: "2026-05-11", stitchCount: 10 },
      { date: "2026-05-12", stitchCount: 20 },
      { date: "2026-05-13", stitchCount: 30 },
      { date: "2026-05-14", stitchCount: 40 },
      { date: "2026-05-15", stitchCount: 50 },
      { date: "2026-05-16", stitchCount: 60 },
    ]);

    const result = await getDayOfWeekPattern("user-1");

    expect(result.map((d) => d.avgStitches)).toEqual([10, 20, 30, 40, 50, 60, 70]);
  });
});
