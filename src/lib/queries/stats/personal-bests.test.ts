import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { getPersonalBests } from "./personal-bests";

const holder = vi.hoisted(() => ({
  database: null as unknown as StatsDatabase,
  cacheOptions: [] as Array<{ tags?: string[]; revalidate?: number }>,
}));

vi.mock("@/lib/db", () => ({
  get prisma() {
    return holder.database.prisma;
  },
}));

vi.mock("next/cache", () => ({
  unstable_cache: (
    fn: (...args: unknown[]) => unknown,
    _keys: string[],
    options: { tags?: string[]; revalidate?: number },
  ) => {
    holder.cacheOptions.push(options);
    return fn;
  },
}));

vi.mock("./timezone", () => ({
  getUserTimezone: () => "America/Edmonton",
  getTodayCalendarDate: () => "2026-05-17",
  getCurrentPeriod: () => ({ year: 2026, month: 5 }),
}));

beforeAll(async () => {
  holder.database = await startStatsDatabase();
}, 60_000);

beforeEach(async () => {
  holder.cacheOptions.length = 0;
  await holder.database.reset();
});

afterAll(() => holder.database?.close());

async function bests(scope = "all") {
  const [bestDay, bestSession, longestStreak, currentStreak] = await getPersonalBests(
    "user-1",
    scope,
  );
  return { bestDay, bestSession, longestStreak, currentStreak };
}

describe("getPersonalBests", () => {
  it('returns 4 records (bestDay, bestSession, longestStreak, currentStreak) for "all" scope', async () => {
    const result = await getPersonalBests("user-1", "all");

    expect(result.map((r) => r.type)).toEqual([
      "bestDay",
      "bestSession",
      "longestStreak",
      "currentStreak",
    ]);
  });

  it("returns zero values when no sessions exist", async () => {
    expect(await getPersonalBests("user-1", "all")).toEqual([
      { type: "bestDay", label: "Best Day", value: 0, unit: "stitches" },
      { type: "bestSession", label: "Best Session", value: 0, unit: "stitches" },
      { type: "longestStreak", label: "Longest Streak", value: 0, unit: "days" },
      { type: "currentStreak", label: "Current Streak", value: 0, unit: "days" },
    ]);
  });

  it("best day groups sessions by local date and returns max day total", async () => {
    await holder.database.seed([
      { date: "2026-05-15T14:00:00Z", stitchCount: 200, project: "p1" },
      { date: "2026-05-15T20:00:00Z", stitchCount: 300, project: "p2" },
      { date: "2026-05-16T14:00:00Z", stitchCount: 400, project: "p3" },
    ]);

    // The day's link goes to the project with that day's biggest session
    expect((await bests()).bestDay).toEqual({
      type: "bestDay",
      label: "Best Day",
      value: 500,
      unit: "stitches",
      date: "2026-05-15",
      projectId: "p2",
      chartId: "chart-p2",
      projectName: "Chart p2",
    });
  });

  it("best session returns the single session with highest stitchCount", async () => {
    await holder.database.seed([
      { date: "2026-05-15", stitchCount: 200, project: "p1" },
      { date: "2026-05-15", stitchCount: 400, project: "p2" },
    ]);

    expect((await bests()).bestSession).toEqual({
      type: "bestSession",
      label: "Best Session",
      value: 400,
      unit: "stitches",
      date: "2026-05-15",
      projectId: "p2",
      chartId: "chart-p2",
      projectName: "Chart p2",
    });
  });

  it("gives a tie to the most recent day and the most recent session", async () => {
    await holder.database.seed([
      { date: "2026-05-12", stitchCount: 400, project: "newer" },
      { date: "2026-05-01", stitchCount: 400, project: "older" },
    ]);

    const { bestDay, bestSession } = await bests();

    expect(bestDay).toMatchObject({ value: 400, date: "2026-05-12", projectId: "newer" });
    expect(bestSession).toMatchObject({ value: 400, date: "2026-05-12", projectId: "newer" });
  });

  it("calculates longest streak from consecutive days (3 consecutive = 3)", async () => {
    await holder.database.seed([
      { date: "2026-05-13", stitchCount: 100 },
      { date: "2026-05-14", stitchCount: 100 },
      { date: "2026-05-15", stitchCount: 100 },
      { date: "2026-05-17", stitchCount: 100 },
    ]);

    expect((await bests()).longestStreak).toMatchObject({ value: 3, unit: "days" });
  });

  it("counts a day with two sessions once in a streak", async () => {
    await holder.database.seed([
      { date: "2026-05-15", stitchCount: 100 },
      { date: "2026-05-16", stitchCount: 100, project: "p1" },
      { date: "2026-05-16", stitchCount: 100, project: "p2" },
      { date: "2026-05-17", stitchCount: 100 },
    ]);

    const { longestStreak, currentStreak } = await bests();

    expect(longestStreak.value).toBe(3);
    expect(currentStreak.value).toBe(3);
  });

  it("current streak returns 0 when most recent session > 1 day ago", async () => {
    await holder.database.seed([{ date: "2026-05-14", stitchCount: 100 }]);

    expect((await bests()).currentStreak.value).toBe(0);
  });

  it("keeps a current streak alive when the last session was yesterday", async () => {
    await holder.database.seed([
      { date: "2026-05-01", stitchCount: 100 },
      { date: "2026-05-02", stitchCount: 100 },
      { date: "2026-05-03", stitchCount: 100 },
      { date: "2026-05-15", stitchCount: 100 },
      { date: "2026-05-16", stitchCount: 100 },
    ]);

    const { longestStreak, currentStreak } = await bests();

    expect(currentStreak.value).toBe(2);
    expect(longestStreak.value).toBe(3);
  });

  it("year-scoped returns null/0 for current streak", async () => {
    await holder.database.seed([
      { date: "2026-05-16", stitchCount: 100 },
      { date: "2026-05-17", stitchCount: 100 },
    ]);

    expect((await bests("2026")).currentStreak.value).toBe(0);
  });

  it('"2026" scope applies date boundaries to session query', async () => {
    await holder.database.seed([
      { date: "2025-12-30", stitchCount: 900 },
      { date: "2025-12-31", stitchCount: 900 },
      { date: "2026-01-01", stitchCount: 100 },
      { date: "2026-01-02", stitchCount: 200 },
      { date: "2026-12-31", stitchCount: 150 },
      { date: "2027-01-01", stitchCount: 900 },
    ]);

    const { bestDay, bestSession, longestStreak } = await bests("2026");

    expect(bestDay).toMatchObject({ value: 200, date: "2026-01-02" });
    expect(bestSession).toMatchObject({ value: 200, date: "2026-01-02" });
    expect(longestStreak.value).toBe(2);
  });

  it("leaves out another user's sessions", async () => {
    await holder.database.seed([
      { date: "2026-05-16", stitchCount: 100 },
      { date: "2026-05-16", stitchCount: 900, project: "theirs", userId: "user-2" },
      { date: "2026-05-17", stitchCount: 900, project: "theirs", userId: "user-2" },
    ]);

    const { bestDay, bestSession, longestStreak, currentStreak } = await bests();

    expect(bestDay).toMatchObject({ value: 100, projectId: "p1" });
    expect(bestSession).toMatchObject({ value: 100, projectId: "p1" });
    expect(longestStreak.value).toBe(1);
    expect(currentStreak.value).toBe(1);
  });

  it("reads one row per record, however many sessions there are", async () => {
    await holder.database.seed(
      Array.from({ length: 17 }, (_, i) => ({
        date: `2026-05-${String(i + 1).padStart(2, "0")}`,
        stitchCount: 100 + i,
      })),
    );

    const { bestDay, bestSession, longestStreak, currentStreak } = await bests();

    expect(bestDay.value).toBe(116);
    expect(bestSession.value).toBe(116);
    expect(longestStreak.value).toBe(17);
    expect(currentStreak.value).toBe(17);
    expect(holder.database.largestRead()).toBe(1);
  });
});

describe("getPersonalBests — calendar-date convention", () => {
  it("dates the best day by its stored calendar date, not the previous local day", async () => {
    await holder.database.seed([{ date: "2026-05-01", stitchCount: 900 }]);

    expect((await bests()).bestDay).toMatchObject({ date: "2026-05-01" });
  });

  it("dates the best session by its stored calendar date", async () => {
    await holder.database.seed([{ date: "2026-03-08", stitchCount: 900 }]);

    expect((await bests()).bestSession).toMatchObject({ date: "2026-03-08" });
  });

  it("counts consecutive calendar days as a streak across a DST transition", async () => {
    await holder.database.seed([
      { date: "2026-03-07", stitchCount: 100 },
      { date: "2026-03-08", stitchCount: 100 },
      { date: "2026-03-09", stitchCount: 100 },
    ]);

    expect((await bests()).longestStreak.value).toBe(3);
  });

  it("counts a current streak that runs up to today", async () => {
    await holder.database.seed([
      { date: "2026-05-15", stitchCount: 100 },
      { date: "2026-05-16", stitchCount: 100 },
      { date: "2026-05-17", stitchCount: 100 },
    ]);

    expect((await bests()).currentStreak.value).toBe(3);
  });

  it("breaks the current streak when the last session is more than a day old", async () => {
    await holder.database.seed([
      { date: "2026-05-14", stitchCount: 100 },
      { date: "2026-05-15", stitchCount: 100 },
    ]);

    expect((await bests()).currentStreak.value).toBe(0);
  });

  it("uses 300s revalidate for the current year and 3600s for a past year", async () => {
    await getPersonalBests("user-1", "2026");
    await getPersonalBests("user-1", "2025");

    expect(holder.cacheOptions).toEqual([
      { tags: ["stats"], revalidate: 300 },
      { tags: ["stats"], revalidate: 3600 },
    ]);
  });
});
