import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { detectBrokenRecords } from "./record-detection";

const holder = vi.hoisted(() => ({ database: null as unknown as StatsDatabase }));

vi.mock("@/lib/db", () => ({
  get prisma() {
    return holder.database.prisma;
  },
}));

beforeAll(async () => {
  holder.database = await startStatsDatabase();
}, 60_000);

beforeEach(() => holder.database.reset());

afterAll(() => holder.database?.close());

/** Saves the session and then looks for records, the order `createSession` works in. */
async function log(date: string, stitchCount: number) {
  await holder.database.seed([{ date, stitchCount }]);
  return detectBrokenRecords("user-1", { date: new Date(date), stitchCount, projectId: "p1" });
}

describe("detectBrokenRecords", () => {
  it("returns empty array when session does not break any record", async () => {
    await holder.database.seed([
      { date: "2026-05-10", stitchCount: 200 },
      { date: "2026-05-11", stitchCount: 100 },
    ]);

    expect(await log("2026-05-17", 100)).toEqual([]);
  });

  it("returns bestDay record when today's total exceeds previous best day", async () => {
    await holder.database.seed([
      { date: "2026-05-10T14:00:00Z", stitchCount: 300 },
      { date: "2026-05-10T20:00:00Z", stitchCount: 200 },
      { date: "2026-05-11", stitchCount: 100 },
      { date: "2026-05-17", stitchCount: 290 },
    ]);

    // 290 already that day and 280 now: a best day without a best session
    expect(await log("2026-05-17", 280)).toEqual([
      { type: "bestDay", label: "Best Day", oldValue: 500, newValue: 570, unit: "stitches" },
    ]);
  });

  it("returns bestSession record when new session exceeds all previous sessions", async () => {
    await holder.database.seed([
      { date: "2026-05-10", stitchCount: 400 },
      { date: "2026-05-10", stitchCount: 300 },
      { date: "2026-05-11", stitchCount: 200 },
    ]);

    expect(await log("2026-05-17", 500)).toEqual([
      {
        type: "bestSession",
        label: "Best Session",
        oldValue: 400,
        newValue: 500,
        unit: "stitches",
      },
    ]);
  });

  it("returns longestStreak record when new session extends streak beyond previous longest", async () => {
    await holder.database.seed(
      ["2026-05-01", "2026-05-02", "2026-05-03", "2026-05-14", "2026-05-15", "2026-05-16"].map(
        (date) => ({ date, stitchCount: 100 }),
      ),
    );

    expect(await log("2026-05-17", 50)).toEqual([
      { type: "longestStreak", label: "Longest Streak", oldValue: 3, newValue: 4, unit: "days" },
    ]);
  });

  it("counts the two runs a back-dated session joins as one streak", async () => {
    await holder.database.seed(
      ["2026-05-01", "2026-05-02", "2026-05-04", "2026-05-05"].map((date) => ({
        date,
        stitchCount: 100,
      })),
    );

    expect(await log("2026-05-03", 50)).toEqual([
      { type: "longestStreak", label: "Longest Streak", oldValue: 2, newValue: 5, unit: "days" },
    ]);
  });

  it("announces a day's streak again for a second session on that day", async () => {
    await holder.database.seed([
      { date: "2026-05-16", stitchCount: 500 },
      { date: "2026-05-17", stitchCount: 10 },
    ]);

    const records = await log("2026-05-17", 20);

    // The whole day is set aside when looking for the previous longest, not just this session
    expect(records).toEqual([
      { type: "longestStreak", label: "Longest Streak", oldValue: 1, newValue: 2, unit: "days" },
    ]);
  });

  it("returns multiple broken records when session breaks both bestDay and bestSession", async () => {
    await holder.database.seed([
      { date: "2026-05-10T14:00:00Z", stitchCount: 300 },
      { date: "2026-05-10T20:00:00Z", stitchCount: 200 },
      { date: "2026-05-11", stitchCount: 400 },
    ]);

    expect(await log("2026-05-17", 1000)).toEqual([
      { type: "bestDay", label: "Best Day", oldValue: 500, newValue: 1000, unit: "stitches" },
      {
        type: "bestSession",
        label: "Best Session",
        oldValue: 400,
        newValue: 1000,
        unit: "stitches",
      },
    ]);
  });

  it("does NOT compare against today's own sessions for bestDay (avoids self-comparison)", async () => {
    await holder.database.seed([{ date: "2026-05-17T10:00:00Z", stitchCount: 100 }]);

    const records = await log("2026-05-17T14:00:00Z", 100);

    expect(records.find((r) => r.type === "bestDay")).toMatchObject({ oldValue: 0, newValue: 200 });
  });

  it("handles two sessions on same day with identical stitch counts without false positives", async () => {
    await holder.database.seed([
      { date: "2026-05-16T20:00:00Z", stitchCount: 500 },
      { date: "2026-05-16T14:00:00Z", stitchCount: 500 },
    ]);

    expect(await log("2026-05-18", 500)).toEqual([]);
  });

  it("uses timezone-aware date boundaries for 'today' calculation", async () => {
    await holder.database.seed([
      { date: "2026-05-16T23:59:59.999Z", stitchCount: 1 },
      { date: "2026-05-17T00:00:00Z", stitchCount: 10 },
      { date: "2026-05-17T23:59:59.999Z", stitchCount: 20 },
      { date: "2026-05-18T00:00:00Z", stitchCount: 1 },
    ]);

    const records = await log("2026-05-17T14:00:00Z", 100);

    expect(records.find((r) => r.type === "bestDay")).toMatchObject({ oldValue: 1, newValue: 130 });
  });

  it("leaves out another user's sessions", async () => {
    await holder.database.seed([
      { date: "2026-05-15", stitchCount: 900, project: "theirs", userId: "user-2" },
      { date: "2026-05-16", stitchCount: 900, project: "theirs", userId: "user-2" },
    ]);

    expect(await log("2026-05-17", 100)).toEqual([
      { type: "bestDay", label: "Best Day", oldValue: 0, newValue: 100, unit: "stitches" },
      { type: "bestSession", label: "Best Session", oldValue: 0, newValue: 100, unit: "stitches" },
      { type: "longestStreak", label: "Longest Streak", oldValue: 0, newValue: 1, unit: "days" },
    ]);
  });

  it("reads at most two rows, however many sessions there are", async () => {
    await holder.database.seed(
      Array.from({ length: 16 }, (_, i) => ({
        date: `2026-05-${String(i + 1).padStart(2, "0")}`,
        stitchCount: 100 + i,
      })),
    );

    const records = await log("2026-05-17", 200);

    expect(records.map((r) => [r.oldValue, r.newValue])).toEqual([
      [115, 200],
      [115, 200],
      [16, 17],
    ]);
    expect(holder.database.largestRead()).toBeLessThanOrEqual(2);
  });
});

describe("detectBrokenRecords — calendar-date convention", () => {
  it("aggregates the session's own calendar day, not the previous one", async () => {
    await holder.database.seed([
      { date: "2026-04-30", stitchCount: 60 },
      { date: "2026-05-02", stitchCount: 70 },
    ]);

    const records = await log("2026-05-01", 100);

    expect(records.find((r) => r.type === "bestDay")).toMatchObject({
      oldValue: 70,
      newValue: 100,
    });
  });

  it("does not compare the new session's day against itself", async () => {
    const records = await log("2026-05-01", 100);

    expect(records.find((r) => r.type === "bestDay")).toMatchObject({ oldValue: 0, newValue: 100 });
  });

  it("counts a streak across a DST transition as consecutive days", async () => {
    await holder.database.seed([
      { date: "2026-03-07", stitchCount: 500 },
      { date: "2026-03-08", stitchCount: 500 },
    ]);

    expect(await log("2026-03-09", 10)).toEqual([
      { type: "longestStreak", label: "Longest Streak", oldValue: 2, newValue: 3, unit: "days" },
    ]);
  });
});
