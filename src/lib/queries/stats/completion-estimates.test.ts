import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockPrisma, NO_PARTS } from "@/__tests__/mocks";

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
}));

vi.mock("./timezone", () => ({
  getUserTimezone: () => "America/Edmonton",
  getTodayCalendarDate: () => "2026-05-17",
  getCurrentPeriod: () => ({ year: 2026, month: 5 }),
}));

// getTodayCalendarDate is mocked to 2026-05-17, so fixtures are anchored to that date
const TODAY_MS = new Date("2026-05-17T00:00:00.000Z").getTime();
const daysBeforeToday = (n: number) => new Date(TODAY_MS - n * 24 * 60 * 60 * 1000);

describe("getCompletionEstimates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("returns active projects with estimate when sufficient data exists", async () => {
    const firstSessionDate = daysBeforeToday(30);

    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 3000,
        chart: { id: "c1", name: "Big Project", stitchCount: 10000 },
        sessions: [
          { date: firstSessionDate, stitchCount: 1000 },
          { date: daysBeforeToday(20), stitchCount: 1000 },
          { date: daysBeforeToday(10), stitchCount: 1000 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result).toHaveLength(1);
    expect(result[0].projectId).toBe("p1");
    expect(result[0].chartId).toBe("c1");
    expect(result[0].projectName).toBe("Big Project");
    expect(result[0].stitchesCompleted).toBe(3000);
    expect(result[0].totalStitches).toBe(10000);
    expect(result[0].percentComplete).toBe(30);
    // 3000 stitches over 2026-04-17 to 2026-05-17, 31 calendar days with today counted
    expect(result[0].avgPerDay).toBe(96.8);
    // 7000 remaining / 96.8 per day = 73 days; 2026-05-17 + 73 days = 2026-07-29
    expect(result[0].estimatedDate).toBe("Jul 2026");
  });

  it("excludes projects with fewer than 3 sessions", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 500,
        chart: { id: "c1", name: "Too Few Sessions", stitchCount: 5000 },
        sessions: [
          { date: new Date("2026-01-01"), stitchCount: 250 },
          { date: new Date("2026-01-02"), stitchCount: 250 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result).toEqual([]);
  });

  it("excludes projects without chart.stitchCount (0)", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 500,
        ...NO_PARTS,
        chart: { id: "c1", name: "No Count", stitchCount: 0 },
        sessions: [
          { date: new Date("2026-01-01"), stitchCount: 100 },
          { date: new Date("2026-01-02"), stitchCount: 200 },
          { date: new Date("2026-01-03"), stitchCount: 200 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result).toEqual([]);
  });

  it('formats estimated date as "~Mon YYYY"', async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 5000,
        chart: { id: "c1", name: "Test", stitchCount: 10000 },
        sessions: [
          { date: daysBeforeToday(100), stitchCount: 2000 },
          { date: daysBeforeToday(50), stitchCount: 1500 },
          { date: daysBeforeToday(10), stitchCount: 1500 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result[0].estimatedDate).toMatch(/^[A-Z][a-z]{2} \d{4}$/);
  });

  it("sorts by soonest estimated date first", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 1000,
        chart: { id: "c1", name: "Far Away", stitchCount: 50000 },
        sessions: [
          { date: daysBeforeToday(30), stitchCount: 300 },
          { date: daysBeforeToday(20), stitchCount: 300 },
          { date: daysBeforeToday(10), stitchCount: 400 },
        ],
      },
      {
        id: "p2",
        chartId: "c2",
        status: "IN_PROGRESS",
        stitchesCompleted: 4000,
        chart: { id: "c2", name: "Almost Done", stitchCount: 5000 },
        sessions: [
          { date: daysBeforeToday(30), stitchCount: 1500 },
          { date: daysBeforeToday(20), stitchCount: 1500 },
          { date: daysBeforeToday(10), stitchCount: 1000 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result).toHaveLength(2);
    expect(result[0].projectName).toBe("Almost Done");
    expect(result[1].projectName).toBe("Far Away");
  });

  it("returns empty array when no active projects exist", async () => {
    mockPrisma.project.findMany.mockResolvedValue([]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result).toEqual([]);
  });

  it("excludes projects where stitchesCompleted equals totalStitches (100% complete)", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 5000,
        chart: { id: "c1", name: "Fully Done", stitchCount: 5000 },
        sessions: [
          { date: daysBeforeToday(30), stitchCount: 2000 },
          { date: daysBeforeToday(20), stitchCount: 2000 },
          { date: daysBeforeToday(10), stitchCount: 1000 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result).toEqual([]);
  });

  it("excludes projects where stitchesCompleted exceeds totalStitches (over 100%)", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 5500,
        chart: { id: "c1", name: "Over-stitched", stitchCount: 5000 },
        sessions: [
          { date: daysBeforeToday(30), stitchCount: 2000 },
          { date: daysBeforeToday(20), stitchCount: 2000 },
          { date: daysBeforeToday(10), stitchCount: 1500 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result).toEqual([]);
  });
});

describe("getProjectCompletionEstimate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("returns single estimate for a project with sufficient data", async () => {
    const firstSessionDate = daysBeforeToday(30);

    mockPrisma.project.findUnique.mockResolvedValue({
      id: "p1",
      chartId: "c1",
      status: "IN_PROGRESS",
      stitchesCompleted: 3000,
      chart: { id: "c1", name: "Big Project", stitchCount: 10000 },
      sessions: [
        { date: firstSessionDate, stitchCount: 1000 },
        { date: daysBeforeToday(20), stitchCount: 1000 },
        { date: daysBeforeToday(10), stitchCount: 1000 },
      ],
    });

    const { getProjectCompletionEstimate } = await import("./completion-estimates");
    const result = await getProjectCompletionEstimate("user-1", "p1");

    expect(result).not.toBeNull();
    expect(result!.projectId).toBe("p1");
    expect(result!.chartId).toBe("c1");
    expect(result!.projectName).toBe("Big Project");
    expect(result!.percentComplete).toBe(30);
    expect(result!.avgPerDay).toBe(96.8);
    expect(result!.estimatedDate).toBe("Jul 2026");
  });

  it("returns null when project has no target stitches", async () => {
    mockPrisma.project.findUnique.mockResolvedValue({
      id: "p1",
      chartId: "c1",
      status: "IN_PROGRESS",
      stitchesCompleted: 500,
      ...NO_PARTS,
      chart: { id: "c1", name: "No Count", stitchCount: 0 },
      sessions: [
        { date: new Date("2026-01-01"), stitchCount: 100 },
        { date: new Date("2026-01-02"), stitchCount: 200 },
        { date: new Date("2026-01-03"), stitchCount: 200 },
      ],
    });

    const { getProjectCompletionEstimate } = await import("./completion-estimates");
    const result = await getProjectCompletionEstimate("user-1", "p1");

    expect(result).toBeNull();
  });

  it("returns null when project has fewer than 3 sessions", async () => {
    mockPrisma.project.findUnique.mockResolvedValue({
      id: "p1",
      chartId: "c1",
      status: "IN_PROGRESS",
      stitchesCompleted: 500,
      chart: { id: "c1", name: "Too Few", stitchCount: 5000 },
      sessions: [
        { date: new Date("2026-01-01"), stitchCount: 250 },
        { date: new Date("2026-01-02"), stitchCount: 250 },
      ],
    });

    const { getProjectCompletionEstimate } = await import("./completion-estimates");
    const result = await getProjectCompletionEstimate("user-1", "p1");

    expect(result).toBeNull();
  });

  it("returns null when project not found", async () => {
    mockPrisma.project.findUnique.mockResolvedValue(null);

    const { getProjectCompletionEstimate } = await import("./completion-estimates");
    const result = await getProjectCompletionEstimate("user-1", "p-nonexistent");

    expect(result).toBeNull();
  });
});

describe("getCompletionEstimates — calendar-date convention", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("counts the days since the first session on calendar dates, DST included", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        id: "p1",
        chartId: "c1",
        status: "IN_PROGRESS",
        stitchesCompleted: 300,
        chart: { id: "c1", name: "Big Project", stitchCount: 1300 },
        sessions: [
          { date: new Date("2026-03-08T00:00:00.000Z"), stitchCount: 100 },
          { date: new Date("2026-03-09T00:00:00.000Z"), stitchCount: 100 },
          { date: new Date("2026-03-10T00:00:00.000Z"), stitchCount: 100 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    // 2026-03-08 to 2026-05-17 is 71 calendar days, today counted; 300 stitches / 71 days
    expect(result[0].avgPerDay).toBe(4.2);
  });
});

describe("getCompletionEstimates — absurdly slow projects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("still returns the other projects when one project's projection runs off the calendar", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        // 60 stitches in two years on a 400k chart -> a projection thousands of years out
        id: "p-slow",
        chartId: "c-slow",
        status: "IN_PROGRESS",
        stitchesCompleted: 60,
        chart: { id: "c-slow", name: "Glacial BAP", stitchCount: 400000 },
        sessions: [
          { date: new Date("2024-05-17T00:00:00.000Z"), stitchCount: 20 },
          { date: new Date("2025-05-17T00:00:00.000Z"), stitchCount: 20 },
          { date: new Date("2026-05-16T00:00:00.000Z"), stitchCount: 20 },
        ],
      },
      {
        id: "p-normal",
        chartId: "c-normal",
        status: "IN_PROGRESS",
        stitchesCompleted: 3000,
        chart: { id: "c-normal", name: "Big Project", stitchCount: 10000 },
        sessions: [
          { date: new Date("2026-04-17T00:00:00.000Z"), stitchCount: 1000 },
          { date: new Date("2026-04-27T00:00:00.000Z"), stitchCount: 1000 },
          { date: new Date("2026-05-07T00:00:00.000Z"), stitchCount: 1000 },
        ],
      },
    ]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const result = await getCompletionEstimates("user-1", "all");

    expect(result.map((r) => r.projectId)).toContain("p-normal");
    expect(result.find((r) => r.projectId === "p-normal")!.estimatedDate).toBe("Jul 2026");
    // the glacial one still reports, with a projection the calendar can represent
    expect(result.find((r) => r.projectId === "p-slow")!.estimatedDate).toMatch(
      /^[A-Z][a-z]{2} \d{4}$/,
    );
  });
});

describe("completion estimates — which projects are read", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    mockPrisma.project.findMany.mockResolvedValue([]);
    mockPrisma.project.findUnique.mockResolvedValue(null);
  });

  it("reads only the user's own projects that are in progress or on hold", async () => {
    const { getCompletionEstimates } = await import("./completion-estimates");
    await getCompletionEstimates("user-1", "all");

    expect(mockPrisma.project.findMany.mock.calls[0][0].where).toEqual({
      userId: "user-1",
      status: { in: ["IN_PROGRESS", "ON_HOLD"] },
    });
  });

  it("limits a year's estimates to projects stitched on in that year", async () => {
    const { getCompletionEstimates } = await import("./completion-estimates");
    await getCompletionEstimates("user-1", "2025");

    expect(mockPrisma.project.findMany.mock.calls[0][0].where).toEqual({
      userId: "user-1",
      status: { in: ["IN_PROGRESS", "ON_HOLD"] },
      sessions: {
        some: {
          date: {
            gte: new Date("2025-01-01T00:00:00.000Z"),
            lt: new Date("2026-01-01T00:00:00.000Z"),
          },
        },
      },
    });
  });

  it("looks a single project up by its owner as well as its id", async () => {
    const { getProjectCompletionEstimate } = await import("./completion-estimates");
    await getProjectCompletionEstimate("user-1", "p1");

    expect(mockPrisma.project.findUnique.mock.calls[0][0].where).toEqual({
      id: "p1",
      userId: "user-1",
    });
  });
});

describe("completion estimates — a chart with no stitch count", () => {
  // 100 wide by 100 high, so 10,000 stitches in all
  const uncounted = {
    id: "p1",
    chartId: "c1",
    status: "IN_PROGRESS",
    stitchesCompleted: 3000,
    ...NO_PARTS,
    chart: { id: "c1", name: "Uncounted", stitchCount: 0, stitchesWide: 100, stitchesHigh: 100 },
    sessions: [
      { date: daysBeforeToday(30), stitchCount: 1000 },
      { date: daysBeforeToday(20), stitchCount: 1000 },
      { date: daysBeforeToday(10), stitchCount: 1000 },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("is estimated in the list from its width and height", async () => {
    mockPrisma.project.findMany.mockResolvedValue([uncounted]);

    const { getCompletionEstimates } = await import("./completion-estimates");
    const [estimate] = await getCompletionEstimates("user-1", "all");

    expect(estimate).toMatchObject({
      totalStitches: 10000,
      percentComplete: 30,
      estimatedDate: "Jul 2026",
    });
  });

  it("is estimated on its own page from its width and height", async () => {
    mockPrisma.project.findUnique.mockResolvedValue(uncounted);

    const { getProjectCompletionEstimate } = await import("./completion-estimates");
    const estimate = await getProjectCompletionEstimate("user-1", "p1");

    expect(estimate).toMatchObject({
      totalStitches: 10000,
      percentComplete: 30,
      estimatedDate: "Jul 2026",
    });
  });

  it("asks the database for the width and height on both paths", async () => {
    mockPrisma.project.findMany.mockResolvedValue([]);
    mockPrisma.project.findUnique.mockResolvedValue(null);

    const { getCompletionEstimates, getProjectCompletionEstimate } =
      await import("./completion-estimates");
    await getCompletionEstimates("user-1", "all");
    await getProjectCompletionEstimate("user-1", "p1");

    const size = { stitchCount: true, stitchesWide: true, stitchesHigh: true };
    expect(mockPrisma.project.findMany.mock.calls[0][0].include.chart.select).toMatchObject(size);
    expect(mockPrisma.project.findUnique.mock.calls[0][0].include.chart.select).toMatchObject(size);
  });
});

describe("completion estimates — where the daily average starts and ends", () => {
  const startedOn = (first: string) => ({
    id: "p1",
    chartId: "c1",
    status: "IN_PROGRESS",
    stitchesCompleted: 300,
    chart: { id: "c1", name: "New Start", stitchCount: 1500 },
    sessions: [
      { date: new Date(`${first}T00:00:00.000Z`), stitchCount: 100 },
      { date: new Date("2026-05-18T00:00:00.000Z"), stitchCount: 100 },
      { date: new Date("2026-05-18T00:00:00.000Z"), stitchCount: 100 },
    ],
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("gives a project first stitched today a one-day stretch, in the list and on its own page", async () => {
    mockPrisma.project.findMany.mockResolvedValue([startedOn("2026-05-17")]);
    mockPrisma.project.findUnique.mockResolvedValue(startedOn("2026-05-17"));

    const { getCompletionEstimates, getProjectCompletionEstimate } =
      await import("./completion-estimates");
    const [listed] = await getCompletionEstimates("user-1", "all");
    const single = await getProjectCompletionEstimate("user-1", "p1");

    // 300 stitches in one day; 1200 left is 4 more days
    expect(listed).toMatchObject({ avgPerDay: 300, estimatedDate: "May 2026" });
    expect(single).toEqual(listed);
  });

  it("gives no estimate while the first session is dated tomorrow", async () => {
    mockPrisma.project.findMany.mockResolvedValue([startedOn("2026-05-18")]);
    mockPrisma.project.findUnique.mockResolvedValue(startedOn("2026-05-18"));

    const { getCompletionEstimates, getProjectCompletionEstimate } =
      await import("./completion-estimates");

    expect(await getCompletionEstimates("user-1", "all")).toEqual([]);
    expect(await getProjectCompletionEstimate("user-1", "p1")).toBeNull();
  });
});
