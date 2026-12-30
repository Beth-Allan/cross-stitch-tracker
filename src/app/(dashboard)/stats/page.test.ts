import { describe, it, expect, vi, beforeEach } from "vitest";
import type {
  StatsHeroData,
  CollectionBreakdownData,
  SizeBreakdownItem,
  DesignerBreakdownItem,
  GenreBreakdownItem,
  MonthlyTotal,
  CalendarDayData,
  SessionHistoryData,
  PaceMetricsData,
  DayOfWeekData,
} from "@/types/stats";

// Mock auth-guard
const mockRequireAuth = vi.fn();
vi.mock("@/lib/auth-guard", () => ({
  requireAuth: (...args: unknown[]) => mockRequireAuth(...args),
}));

// Mock query functions
const mockGetHeroStats = vi.fn();
const mockGetCollectionBreakdown = vi.fn();
const mockGetSizeBreakdown = vi.fn();
const mockGetDesignerBreakdown = vi.fn();
const mockGetGenreBreakdown = vi.fn();
const mockGetMonthlyTotals = vi.fn();
const mockGetCalendarDays = vi.fn();
const mockGetSessionHistory = vi.fn();
const mockGetPaceMetrics = vi.fn();
const mockGetDayOfWeekPattern = vi.fn();
const mockGetPersonalBests = vi.fn();
const mockGetFastestCompletions = vi.fn();
const mockGetThreadInsights = vi.fn();
const mockGetDesignerInsights = vi.fn();
const mockGetGenreInsights = vi.fn();
const mockGetCompletionEstimates = vi.fn();
const mockGetFirstSessionYear = vi.fn();
vi.mock("@/lib/queries/stats", () => ({
  getHeroStats: (...args: unknown[]) => mockGetHeroStats(...args),
  getCollectionBreakdown: (...args: unknown[]) => mockGetCollectionBreakdown(...args),
  getSizeBreakdown: (...args: unknown[]) => mockGetSizeBreakdown(...args),
  getDesignerBreakdown: (...args: unknown[]) => mockGetDesignerBreakdown(...args),
  getGenreBreakdown: (...args: unknown[]) => mockGetGenreBreakdown(...args),
  getMonthlyTotals: (...args: unknown[]) => mockGetMonthlyTotals(...args),
  getCalendarDays: (...args: unknown[]) => mockGetCalendarDays(...args),
  getSessionHistory: (...args: unknown[]) => mockGetSessionHistory(...args),
  getPaceMetrics: (...args: unknown[]) => mockGetPaceMetrics(...args),
  getDayOfWeekPattern: (...args: unknown[]) => mockGetDayOfWeekPattern(...args),
  getPersonalBests: (...args: unknown[]) => mockGetPersonalBests(...args),
  getFastestCompletions: (...args: unknown[]) => mockGetFastestCompletions(...args),
  getThreadInsights: (...args: unknown[]) => mockGetThreadInsights(...args),
  getDesignerInsights: (...args: unknown[]) => mockGetDesignerInsights(...args),
  getGenreInsights: (...args: unknown[]) => mockGetGenreInsights(...args),
  getCompletionEstimates: (...args: unknown[]) => mockGetCompletionEstimates(...args),
  getFirstSessionYear: (...args: unknown[]) => mockGetFirstSessionYear(...args),
  getUserTimezone: () => "America/Edmonton",
  getCurrentPeriod: () => ({ year: 2026, month: 5 }),
}));

// Mock search params cache
const mockParse = vi.fn();
vi.mock("./search-params", () => ({
  statsSearchParamsCache: {
    parse: (...args: unknown[]) => mockParse(...args),
  },
}));

// Mock prisma for project list
const mockFindMany = vi.fn();
vi.mock("@/lib/db", () => ({
  prisma: {
    project: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
    },
  },
}));

// Mock client components to avoid rendering complexity in server component tests
vi.mock("@/components/features/stats/stats-page-shell", () => ({
  StatsPageShell: () => null,
}));

vi.mock("@/components/features/stats/stats-overview", () => ({
  StatsOverview: () => null,
}));

vi.mock("@/components/features/stats/activity-overview", () => ({
  ActivityOverview: () => null,
}));

vi.mock("@/components/features/stats/records-overview", () => ({
  RecordsOverview: () => null,
}));

const mockHeroStats: StatsHeroData = {
  stitchesToday: 100,
  stitchesThisWeek: 500,
  stitchesThisMonth: 2000,
  stitchesThisYear: 10000,
  totalLifetimeStitches: 50000,
  totalSessions: 200,
  totalTimeMinutes: 6000,
  projectsCompleted: 5,
  partsFinished: 19,
  partsFinishedThisYear: 7,
  untrackedStitches: 3000,
  collectionTotalStitches: 500000,
};

const mockCollectionBreakdown: CollectionBreakdownData = {
  byStatus: [
    { status: "IN_PROGRESS", count: 3, fill: "var(--status-in-progress)" },
    { status: "FINISHED", count: 5, fill: "var(--status-finished)" },
  ],
  totalProjects: 8,
};

const mockSizeBreakdown: SizeBreakdownItem[] = [
  { category: "Mini", count: 3, fill: "var(--chart-1)" },
  { category: "Small", count: 2, fill: "var(--chart-2)" },
  { category: "Medium", count: 2, fill: "var(--chart-3)" },
  { category: "Large", count: 1, fill: "var(--chart-4)" },
  { category: "BAP", count: 0, fill: "var(--chart-5)" },
];

const mockDesignerBreakdown: DesignerBreakdownItem[] = [
  { designerId: "d1", name: "Shannon Christine", count: 5 },
  { designerId: "d2", name: "Tiny Modernist", count: 3 },
];

const mockGenreBreakdown: GenreBreakdownItem[] = [
  { genreId: "g1", name: "Fantasy", count: 4 },
  { genreId: "g2", name: "Sampler", count: 3 },
];

const mockMonthlyTotals: MonthlyTotal[] = [{ month: "Jan", totalStitches: 3000, year: 2026 }];

const mockCalendarData: CalendarDayData[] = [
  {
    date: "2026-05-15",
    sessions: [{ projectId: "p1", chartId: "c1", projectName: "Test", stitchCount: 200 }],
  },
];

const mockSessionHistory: SessionHistoryData = {
  sessions: [],
  total: 5,
  page: 1,
  pageSize: 25,
  totalPages: 1,
};

const mockPaceMetrics: PaceMetricsData = {
  avg7Day: 250,
  avg30Day: 200,
  avg90Day: 180,
  thisMonthStitches: 5000,
  lastMonthStitches: 4000,
  stitchRate: 120,
  stitchRatePrior: 110,
};

const mockDayOfWeekData: DayOfWeekData[] = [{ dayOfWeek: "Mon", avgStitches: 200 }];

describe("StatsPage server component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-123", name: "Test User" });
    mockGetHeroStats.mockResolvedValue(mockHeroStats);
    mockGetCollectionBreakdown.mockResolvedValue(mockCollectionBreakdown);
    mockGetSizeBreakdown.mockResolvedValue(mockSizeBreakdown);
    mockGetDesignerBreakdown.mockResolvedValue(mockDesignerBreakdown);
    mockGetGenreBreakdown.mockResolvedValue(mockGenreBreakdown);
    mockGetMonthlyTotals.mockResolvedValue(mockMonthlyTotals);
    mockGetCalendarDays.mockResolvedValue(mockCalendarData);
    mockGetSessionHistory.mockResolvedValue(mockSessionHistory);
    mockGetPaceMetrics.mockResolvedValue(mockPaceMetrics);
    mockGetDayOfWeekPattern.mockResolvedValue(mockDayOfWeekData);
    mockGetPersonalBests.mockResolvedValue([]);
    mockGetFastestCompletions.mockResolvedValue([]);
    mockGetThreadInsights.mockResolvedValue([]);
    mockGetDesignerInsights.mockResolvedValue([]);
    mockGetGenreInsights.mockResolvedValue([]);
    mockGetCompletionEstimates.mockResolvedValue([]);
    mockGetFirstSessionYear.mockResolvedValue(2024);
    mockParse.mockResolvedValue({
      page: 1,
      sort: "date",
      dir: "desc",
      project: "all",
      status: [],
    });
    mockFindMany.mockResolvedValue([{ id: "p1", chart: { name: "Test Project" } }]);
  });

  it("calls requireAuth() before any data fetching", async () => {
    const callOrder: string[] = [];
    mockRequireAuth.mockImplementation(async () => {
      callOrder.push("requireAuth");
      return { id: "user-123", name: "Test User" };
    });
    mockGetHeroStats.mockImplementation(async () => {
      callOrder.push("getHeroStats");
      return mockHeroStats;
    });
    mockGetCollectionBreakdown.mockImplementation(async () => {
      callOrder.push("getCollectionBreakdown");
      return mockCollectionBreakdown;
    });

    const { default: StatsPage } = await import("./page");
    await StatsPage({ searchParams: Promise.resolve({}) });

    expect(mockRequireAuth).toHaveBeenCalledTimes(1);
    expect(callOrder.indexOf("requireAuth")).toBe(0);
  });

  it("passes the authenticated user id to all 16 stats queries", async () => {
    const { default: StatsPage } = await import("./page");
    await StatsPage({ searchParams: Promise.resolve({}) });

    expect(mockGetHeroStats).toHaveBeenCalledWith("user-123");
    expect(mockGetCollectionBreakdown).toHaveBeenCalledWith("user-123");
    expect(mockGetSizeBreakdown).toHaveBeenCalledWith("user-123");
    expect(mockGetDesignerBreakdown).toHaveBeenCalledWith("user-123");
    expect(mockGetGenreBreakdown).toHaveBeenCalledWith("user-123");
    expect(mockGetMonthlyTotals).toHaveBeenCalledWith("user-123", expect.any(Number));
    expect(mockGetCalendarDays).toHaveBeenCalledWith(
      "user-123",
      expect.any(Number),
      expect.any(Number),
    );
    expect(mockGetSessionHistory).toHaveBeenCalledWith("user-123", 1, "date", "desc", null);
    expect(mockGetPaceMetrics).toHaveBeenCalledWith("user-123");
    expect(mockGetDayOfWeekPattern).toHaveBeenCalledWith("user-123");
    expect(mockGetThreadInsights).toHaveBeenCalledWith("user-123", []);
    expect(mockGetDesignerInsights).toHaveBeenCalledWith("user-123", []);
    expect(mockGetGenreInsights).toHaveBeenCalledWith("user-123", []);
    expect(mockGetPersonalBests).toHaveBeenCalledWith("user-123", "all");
    expect(mockGetFastestCompletions).toHaveBeenCalledWith("user-123", "all");
    expect(mockGetCompletionEstimates).toHaveBeenCalledWith("user-123", "all");
  });

  it("propagates auth error and does not call queries when requireAuth rejects", async () => {
    mockRequireAuth.mockRejectedValue(new Error("Unauthorized"));

    const { default: StatsPage } = await import("./page");
    await expect(StatsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("Unauthorized");

    expect(mockGetHeroStats).not.toHaveBeenCalled();
    expect(mockGetCollectionBreakdown).not.toHaveBeenCalled();
    expect(mockGetMonthlyTotals).not.toHaveBeenCalled();
    expect(mockGetPaceMetrics).not.toHaveBeenCalled();
  });

  it("calls each of the 16 stats queries exactly once per render", async () => {
    const { default: StatsPage } = await import("./page");
    await StatsPage({ searchParams: Promise.resolve({}) });

    expect(mockGetHeroStats).toHaveBeenCalledTimes(1);
    expect(mockGetCollectionBreakdown).toHaveBeenCalledTimes(1);
    expect(mockGetSizeBreakdown).toHaveBeenCalledTimes(1);
    expect(mockGetDesignerBreakdown).toHaveBeenCalledTimes(1);
    expect(mockGetGenreBreakdown).toHaveBeenCalledTimes(1);
    expect(mockGetMonthlyTotals).toHaveBeenCalledTimes(1);
    expect(mockGetCalendarDays).toHaveBeenCalledTimes(1);
    expect(mockGetSessionHistory).toHaveBeenCalledTimes(1);
    expect(mockGetPaceMetrics).toHaveBeenCalledTimes(1);
    expect(mockGetDayOfWeekPattern).toHaveBeenCalledTimes(1);
    expect(mockGetPersonalBests).toHaveBeenCalledTimes(1);
    expect(mockGetFastestCompletions).toHaveBeenCalledTimes(1);
    expect(mockGetThreadInsights).toHaveBeenCalledTimes(1);
    expect(mockGetDesignerInsights).toHaveBeenCalledTimes(1);
    expect(mockGetGenreInsights).toHaveBeenCalledTimes(1);
    expect(mockGetCompletionEstimates).toHaveBeenCalledTimes(1);
  });

  it("parses searchParams for session history pagination", async () => {
    const searchParams = Promise.resolve({ page: "2", sort: "stitches", dir: "asc" });
    mockParse.mockResolvedValue({ page: 2, sort: "stitches", dir: "asc", project: "all" });

    const { default: StatsPage } = await import("./page");
    await StatsPage({ searchParams });

    expect(mockParse).toHaveBeenCalledWith(searchParams);
    expect(mockGetSessionHistory).toHaveBeenCalledWith("user-123", 2, "stitches", "asc", null);
  });

  it("fetches project list for session table filter dropdown", async () => {
    const { default: StatsPage } = await import("./page");
    await StatsPage({ searchParams: Promise.resolve({}) });

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-123" },
        select: expect.objectContaining({ id: true }),
        orderBy: expect.anything(),
      }),
    );
  });

  it("does not throw when individual stat queries reject (Promise.allSettled)", async () => {
    mockGetHeroStats.mockRejectedValue(new Error("DB timeout"));
    mockGetCollectionBreakdown.mockRejectedValue(new Error("connection lost"));
    mockGetPaceMetrics.mockRejectedValue(new Error("query error"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { default: StatsPage } = await import("./page");
    await expect(StatsPage({ searchParams: Promise.resolve({}) })).resolves.not.toThrow();
    spy.mockRestore();
  });

  it("does not throw when all stat queries reject", async () => {
    const queryMocks = [
      mockGetHeroStats,
      mockGetCollectionBreakdown,
      mockGetSizeBreakdown,
      mockGetDesignerBreakdown,
      mockGetGenreBreakdown,
      mockGetMonthlyTotals,
      mockGetCalendarDays,
      mockGetSessionHistory,
      mockGetPaceMetrics,
      mockGetDayOfWeekPattern,
      mockGetPersonalBests,
      mockGetFastestCompletions,
      mockGetThreadInsights,
      mockGetDesignerInsights,
      mockGetGenreInsights,
      mockGetCompletionEstimates,
    ];
    queryMocks.forEach((mock) => mock.mockRejectedValue(new Error("total failure")));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { default: StatsPage } = await import("./page");
    await expect(StatsPage({ searchParams: Promise.resolve({}) })).resolves.not.toThrow();
    spy.mockRestore();
  });

  it("hands the filter no project list, rather than an empty one, when the list query fails", async () => {
    mockFindMany.mockRejectedValue(new Error("project query failed"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { default: StatsPage } = await import("./page");
    const page = await StatsPage({ searchParams: Promise.resolve({}) });
    spy.mockRestore();

    expect(page.props.activityContent.props.projects).toBeNull();
  });

  it("hands the filter each project's id and name when the list loads", async () => {
    mockFindMany.mockResolvedValue([{ id: "p1", chart: { name: "Dragon Sampler" } }]);

    const { default: StatsPage } = await import("./page");
    const page = await StatsPage({ searchParams: Promise.resolve({}) });

    expect(page.props.activityContent.props.projects).toEqual([
      { id: "p1", name: "Dragon Sampler" },
    ]);
  });

  it("starts the activity tab's year range at the user's first year with a session", async () => {
    const { default: StatsPage } = await import("./page");
    const page = await StatsPage({ searchParams: Promise.resolve({}) });

    expect(mockGetFirstSessionYear).toHaveBeenCalledWith("user-123");
    expect(page.props.activityContent.props.firstYear).toBe(2024);
  });

  it("leaves every accepted year reachable when the first year cannot be read", async () => {
    mockGetFirstSessionYear.mockRejectedValue(new Error("DB timeout"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { default: StatsPage } = await import("./page");
    const page = await StatsPage({ searchParams: Promise.resolve({}) });
    spy.mockRestore();

    expect(page.props.activityContent.props.firstYear).toBe(2020);
  });

  it("hands the records tab the stitches logged and, apart from them, the untracked ones", async () => {
    const { default: StatsPage } = await import("./page");
    const page = await StatsPage({ searchParams: Promise.resolve({}) });

    expect(page.props.recordsContent.props).toMatchObject({
      totalSessionStitches: 50000,
      untrackedStitches: 3000,
    });
  });

  it("does not throw when project list query fails", async () => {
    mockFindMany.mockRejectedValue(new Error("project query failed"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { default: StatsPage } = await import("./page");
    await expect(StatsPage({ searchParams: Promise.resolve({}) })).resolves.not.toThrow();
    spy.mockRestore();
  });
});

describe("StatsPage — calendar-date convention", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-123", name: "Test User" });
    mockParse.mockResolvedValue({
      page: 1,
      sort: "date",
      dir: "desc",
      project: "all",
      status: "all",
    });
    mockFindMany.mockResolvedValue([]);
  });

  it("asks for the calendar and yearly totals of the user's current period", async () => {
    const { default: StatsPage } = await import("./page");
    await StatsPage({ searchParams: Promise.resolve({}) });

    expect(mockGetCalendarDays).toHaveBeenCalledWith("user-123", 5, 2026);
    expect(mockGetMonthlyTotals).toHaveBeenCalledWith("user-123", 2026);
  });
});

describe("StatsPage — honest failure states", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-123", name: "Test User" });
    mockGetHeroStats.mockResolvedValue(mockHeroStats);
    mockGetCollectionBreakdown.mockResolvedValue(mockCollectionBreakdown);
    mockGetSizeBreakdown.mockResolvedValue(mockSizeBreakdown);
    mockGetDesignerBreakdown.mockResolvedValue(mockDesignerBreakdown);
    mockGetGenreBreakdown.mockResolvedValue(mockGenreBreakdown);
    mockGetMonthlyTotals.mockResolvedValue(mockMonthlyTotals);
    mockGetCalendarDays.mockResolvedValue(mockCalendarData);
    mockGetSessionHistory.mockResolvedValue(mockSessionHistory);
    mockGetPaceMetrics.mockResolvedValue(mockPaceMetrics);
    mockGetDayOfWeekPattern.mockResolvedValue(mockDayOfWeekData);
    mockGetPersonalBests.mockResolvedValue([]);
    mockGetFastestCompletions.mockResolvedValue([]);
    mockGetThreadInsights.mockResolvedValue([]);
    mockGetDesignerInsights.mockResolvedValue([]);
    mockGetGenreInsights.mockResolvedValue([]);
    mockGetCompletionEstimates.mockResolvedValue([]);
    mockGetFirstSessionYear.mockResolvedValue(2024);
    mockParse.mockResolvedValue({ page: 1, sort: "date", dir: "desc", project: "all", status: [] });
    mockFindMany.mockResolvedValue([]);
  });

  async function renderPage() {
    const { default: StatsPage } = await import("./page");
    return (await StatsPage({ searchParams: Promise.resolve({}) })) as {
      props: {
        activityContent: { props: { hasNoSessions: boolean } };
        recordsContent: { props: { hasNoSessions: boolean } };
      };
    };
  }

  it("does not claim 'no sessions' on either tab when the hero-stats query fails", async () => {
    mockGetHeroStats.mockRejectedValue(new Error("DB timeout"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await renderPage();
    spy.mockRestore();

    expect(result.props.activityContent.props.hasNoSessions).toBe(false);
    expect(result.props.recordsContent.props.hasNoSessions).toBe(false);
  });

  it("still claims 'no sessions' on both tabs for an account with zero sessions", async () => {
    mockGetHeroStats.mockResolvedValue({ ...mockHeroStats, totalSessions: 0 });

    const result = await renderPage();

    expect(result.props.activityContent.props.hasNoSessions).toBe(true);
    expect(result.props.recordsContent.props.hasNoSessions).toBe(true);
  });

  it("does not claim 'no sessions' for an account that has sessions", async () => {
    const result = await renderPage();

    expect(result.props.activityContent.props.hasNoSessions).toBe(false);
    expect(result.props.recordsContent.props.hasNoSessions).toBe(false);
  });
});
