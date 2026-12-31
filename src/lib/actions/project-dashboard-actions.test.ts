import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createMockPrisma, NO_PARTS } from "@/__tests__/mocks";
import type { ProjectDashboardData } from "@/types/dashboard";

// Mock auth - default to authenticated
const mockAuth = vi.fn();
vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

/** 8 pm on New Year's Eve 2026 in Edmonton, when it is already 2027 in UTC: Beth's year is 2026. */
function onNewYearsEve2026() {
  vi.stubEnv("STATS_TIMEZONE", "America/Edmonton");
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-01T03:00:00.000Z") });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

/** Build a mock project with chart + sessions + junction tables for findMany results */
function mockProject(overrides: {
  id?: string;
  status?: string;
  stitchesCompleted?: number;
  startDate?: Date | null;
  finishDate?: Date | null;
  chartName?: string;
  stitchCount?: number;
  stitchesWide?: number;
  stitchesHigh?: number;
  coverThumbnailUrl?: string | null;
  designerName?: string | null;
  sessions?: Array<{ date: Date; stitchCount: number }>;
  projectThreads?: Array<{ id: string }>;
  projectBeads?: Array<{ id: string }>;
  projectSpecialty?: Array<{ id: string }>;
  fabricName?: string | null;
  fabricBrandName?: string | null;
  genres?: Array<{ name: string }>;
}) {
  const {
    id = "proj-1",
    status = "IN_PROGRESS",
    stitchesCompleted = 0,
    startDate = null,
    finishDate = null,
    chartName = "Test Chart",
    stitchCount = 10000,
    stitchesWide = 0,
    stitchesHigh = 0,
    coverThumbnailUrl = null,
    designerName = null,
    sessions = [],
    projectThreads = [],
    projectBeads = [],
    projectSpecialty = [],
    fabricName = null,
    fabricBrandName = null,
    genres = [],
  } = overrides;

  return {
    id,
    userId: "user-1",
    status,
    stitchesCompleted,
    startDate,
    finishDate,
    ...NO_PARTS,
    chart: {
      id: `chart-${id}`,
      name: chartName,
      stitchCount,
      stitchesWide,
      stitchesHigh,
      coverThumbnailUrl,
      designer: designerName ? { name: designerName } : null,
      genres,
    },
    _count: {
      projectThreads: projectThreads.length,
      projectBeads: projectBeads.length,
      projectSpecialty: projectSpecialty.length,
    },
    fabric:
      fabricName && fabricBrandName ? { name: fabricName, brand: { name: fabricBrandName } } : null,
    // Not part of the row the action selects — kept so a fixture's sessions can drive the
    // per-day groupBy the action reads them through.
    sessions: sessions.map((s, i) => ({ id: `sess-${i}`, ...s })),
  };
}

type MockProject = ReturnType<typeof mockProject>;

/**
 * Mocks both reads getProjectDashboardData makes, from one fixture list: the project rows
 * (without their sessions) and the per-day session groups.
 */
function mockProjects(projects: MockProject[]) {
  mockPrisma.project.findMany.mockResolvedValue(
    projects.map((p) => {
      const row: Partial<MockProject> = { ...p };
      delete row.sessions;
      return row;
    }),
  );
  mockPrisma.stitchSession.groupBy.mockResolvedValue(
    projects.flatMap((p) =>
      [...new Set(p.sessions.map((s) => s.date.getTime()))].map((time) => ({
        projectId: p.id,
        date: new Date(time),
        _sum: {
          stitchCount: p.sessions
            .filter((s) => s.date.getTime() === time)
            .reduce((sum, s) => sum + s.stitchCount, 0),
        },
      })),
    ),
  );
}

describe("project-dashboard-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Test", email: "test@test.com" },
    });
  });

  describe("getProjectDashboardData", () => {
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getProjectDashboardData } = await import("./project-dashboard-actions");
      await expect(getProjectDashboardData()).rejects.toThrow("Unauthorized");
    });

    describe("heroStats", () => {
      it("totalWIPs counts only IN_PROGRESS projects", async () => {
        mockProjects([
          mockProject({ id: "p1", status: "IN_PROGRESS", stitchesCompleted: 100 }),
          mockProject({ id: "p2", status: "IN_PROGRESS", stitchesCompleted: 200 }),
          mockProject({ id: "p3", status: "UNSTARTED" }),
          mockProject({ id: "p4", status: "FINISHED" }),
          mockProject({ id: "p5", status: "ON_HOLD", stitchesCompleted: 50 }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.totalWIPs).toBe(2);
      });

      it("averageProgress computes mean of all WIP progressPercent values, 0 when no WIPs", async () => {
        // Two WIPs: 50% and 80% -> average = 65%
        mockProjects([
          mockProject({
            id: "p1",
            status: "IN_PROGRESS",
            stitchesCompleted: 5000,
            stitchCount: 10000,
          }),
          mockProject({
            id: "p2",
            status: "IN_PROGRESS",
            stitchesCompleted: 8000,
            stitchCount: 10000,
          }),
          mockProject({ id: "p3", status: "UNSTARTED" }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.averageProgress).toBe(65);
      });

      it("averageProgress returns 0 when no WIPs exist", async () => {
        mockProjects([mockProject({ id: "p1", status: "UNSTARTED" })]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.averageProgress).toBe(0);
      });

      it("closestToCompletion returns the WIP with highest progressPercent, null when no WIPs", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "IN_PROGRESS",
            stitchesCompleted: 5000,
            stitchCount: 10000,
            chartName: "Half Done",
          }),
          mockProject({
            id: "p2",
            status: "IN_PROGRESS",
            stitchesCompleted: 9000,
            stitchCount: 10000,
            chartName: "Almost Done",
          }),
          mockProject({
            id: "p3",
            status: "FINISHED",
            stitchesCompleted: 10000,
            stitchCount: 10000,
            chartName: "Done",
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.closestToCompletion).toEqual({
          projectId: "p2",
          name: "Almost Done",
          percent: 90,
        });
      });

      it("closestToCompletion returns null when no WIPs exist", async () => {
        mockProjects([mockProject({ id: "p1", status: "UNSTARTED" })]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.closestToCompletion).toBeNull();
      });

      it("finishedThisYear counts projects with finishDate in current year", async () => {
        onNewYearsEve2026();
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            finishDate: new Date("2026-03-15"),
          }),
          mockProject({
            id: "p2",
            status: "FFO",
            finishDate: new Date("2026-01-10"),
          }),
          mockProject({
            id: "p3",
            status: "FINISHED",
            finishDate: new Date("2025-12-31"),
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.finishedThisYear).toBe(2);
      });

      it("finishedAllTime counts all FINISHED + FFO projects", async () => {
        mockProjects([
          mockProject({ id: "p1", status: "FINISHED" }),
          mockProject({ id: "p2", status: "FFO" }),
          mockProject({ id: "p3", status: "FINISHED" }),
          mockProject({ id: "p4", status: "IN_PROGRESS" }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.finishedAllTime).toBe(3);
      });

      it("totalStitchesAllProjects sums stitchesCompleted across every project", async () => {
        mockProjects([
          mockProject({ id: "p1", stitchesCompleted: 1000 }),
          mockProject({ id: "p2", stitchesCompleted: 2500 }),
          mockProject({ id: "p3", stitchesCompleted: 500 }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.heroStats.totalStitchesAllProjects).toBe(4000);
      });
    });

    describe("a chart with no stitch count (SES-003)", () => {
      // 100 wide by 100 high, so 10,000 stitches in all
      const uncounted = { stitchCount: 0, stitchesWide: 100, stitchesHigh: 100 };

      it("measures every progress figure against width × height", async () => {
        mockProjects([
          mockProject({ id: "wip", stitchesCompleted: 6000, chartName: "Wip", ...uncounted }),
          mockProject({
            id: "done",
            status: "FINISHED",
            stitchesCompleted: 10000,
            finishDate: new Date("2026-04-01"),
            ...uncounted,
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result = await getProjectDashboardData();

        expect(result.heroStats.averageProgress).toBe(60);
        expect(result.heroStats.closestToCompletion).toEqual({
          projectId: "wip",
          name: "Wip",
          percent: 60,
        });
        const bucket = result.progressBuckets.find((b) => b.id === "50-75")!;
        expect(bucket.projects[0]).toMatchObject({ progressPercent: 60, totalStitches: 10000 });
        expect(result.finishedProjects[0].totalStitches).toBe(10000);
        expect(mockPrisma.project.findMany.mock.calls[0][0].include.chart.select).toMatchObject({
          stitchesWide: true,
          stitchesHigh: true,
        });
      });
    });

    describe("progressBuckets", () => {
      it("assigns UNSTARTED project to 'unstarted' bucket", async () => {
        mockProjects([mockProject({ id: "p1", status: "UNSTARTED", stitchesCompleted: 0 })]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        const unstartedBucket = result.progressBuckets.find((b) => b.id === "unstarted");
        expect(unstartedBucket!.count).toBe(1);
        expect(unstartedBucket!.projects[0].projectId).toBe("p1");
      });

      it("assigns KITTING and KITTED projects to 'unstarted' bucket", async () => {
        mockProjects([
          mockProject({ id: "p1", status: "KITTING" }),
          mockProject({ id: "p2", status: "KITTED" }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        const unstartedBucket = result.progressBuckets.find((b) => b.id === "unstarted");
        expect(unstartedBucket!.count).toBe(2);
      });

      it("assigns 15% project to '0-25' bucket, 40% to '25-50', 60% to '50-75', 85% to '75-100'", async () => {
        mockProjects([
          // 15% = 1500/10000
          mockProject({
            id: "p15",
            status: "IN_PROGRESS",
            stitchesCompleted: 1500,
            stitchCount: 10000,
          }),
          // 40% = 4000/10000
          mockProject({
            id: "p40",
            status: "IN_PROGRESS",
            stitchesCompleted: 4000,
            stitchCount: 10000,
          }),
          // 60% = 6000/10000
          mockProject({
            id: "p60",
            status: "IN_PROGRESS",
            stitchesCompleted: 6000,
            stitchCount: 10000,
          }),
          // 85% = 8500/10000
          mockProject({
            id: "p85",
            status: "IN_PROGRESS",
            stitchesCompleted: 8500,
            stitchCount: 10000,
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        const bucket0_25 = result.progressBuckets.find((b) => b.id === "0-25");
        expect(bucket0_25!.projects.some((p) => p.projectId === "p15")).toBe(true);

        const bucket25_50 = result.progressBuckets.find((b) => b.id === "25-50");
        expect(bucket25_50!.projects.some((p) => p.projectId === "p40")).toBe(true);

        const bucket50_75 = result.progressBuckets.find((b) => b.id === "50-75");
        expect(bucket50_75!.projects.some((p) => p.projectId === "p60")).toBe(true);

        const bucket75_100 = result.progressBuckets.find((b) => b.id === "75-100");
        expect(bucket75_100!.projects.some((p) => p.projectId === "p85")).toBe(true);
      });

      it("each bucket has correct label and range strings", async () => {
        mockProjects([]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        const bucketMap = new Map(result.progressBuckets.map((b) => [b.id, b]));

        expect(bucketMap.get("unstarted")!.label).toBe("Unstarted");
        expect(bucketMap.get("unstarted")!.range).toBe("0%");

        expect(bucketMap.get("0-25")!.label).toBe("Just Getting Started");
        expect(bucketMap.get("0-25")!.range).toBe("1-25%");

        expect(bucketMap.get("25-50")!.label).toBe("Making Progress");
        expect(bucketMap.get("25-50")!.range).toBe("25-50%");

        expect(bucketMap.get("50-75")!.label).toBe("Over Halfway");
        expect(bucketMap.get("50-75")!.range).toBe("50-75%");

        expect(bucketMap.get("75-100")!.label).toBe("Almost There");
        expect(bucketMap.get("75-100")!.range).toBe("75-100%");
      });

      it("excludes FINISHED and FFO projects from buckets", async () => {
        mockProjects([
          mockProject({ id: "p1", status: "FINISHED" }),
          mockProject({ id: "p2", status: "FFO" }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        const totalInBuckets = result.progressBuckets.reduce((sum, b) => sum + b.count, 0);
        expect(totalInBuckets).toBe(0);
      });
    });

    describe("finishedProjects", () => {
      it("includes startToFinishDays calculated as days between startDate and finishDate", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            startDate: new Date("2026-01-01"),
            finishDate: new Date("2026-03-15"),
            stitchesCompleted: 10000,
            stitchCount: 10000,
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        // Jan 1 to Mar 15 = 73 days
        expect(result.finishedProjects[0].startToFinishDays).toBe(73);
      });

      it("startToFinishDays is null when startDate or finishDate is missing", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            startDate: null,
            finishDate: new Date("2026-03-15"),
            stitchesCompleted: 5000,
            stitchCount: 10000,
          }),
          mockProject({
            id: "p2",
            status: "FINISHED",
            startDate: new Date("2026-01-01"),
            finishDate: null,
            stitchesCompleted: 5000,
            stitchCount: 10000,
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.finishedProjects.map((p) => p.startToFinishDays)).toEqual([null, null]);
      });

      it("includes stitchingDays from distinct session dates", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            stitchesCompleted: 10000,
            stitchCount: 10000,
            // Times of day are deliberate: writes go through parseCalendarDate, so a stored
            // date should always be UTC midnight — but nothing in the database enforces that,
            // and every sibling module folds by calendar day rather than trusting it. This
            // fixture is what keeps these two dashboards folding the same way.
            sessions: [
              { date: new Date("2026-01-01T10:00:00Z"), stitchCount: 100 },
              { date: new Date("2026-01-01T15:00:00Z"), stitchCount: 50 }, // same day
              { date: new Date("2026-01-02T10:00:00Z"), stitchCount: 200 },
              { date: new Date("2026-01-03T10:00:00Z"), stitchCount: 150 },
            ],
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        // 3 distinct dates (Jan 1, Jan 2, Jan 3)
        expect(result.finishedProjects[0].stitchingDays).toBe(3);
      });

      it("includes threadCount, beadCount, specialtyCount from junction table lengths", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            stitchesCompleted: 10000,
            stitchCount: 10000,
            projectThreads: [{ id: "pt1" }, { id: "pt2" }, { id: "pt3" }],
            projectBeads: [{ id: "pb1" }],
            projectSpecialty: [{ id: "ps1" }, { id: "ps2" }],
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.finishedProjects[0].threadCount).toBe(3);
        expect(result.finishedProjects[0].beadCount).toBe(1);
        expect(result.finishedProjects[0].specialtyCount).toBe(2);
      });

      it("averages a finished project's logged stitches over every day from first session to finish", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            // 9,000 of these were stitched before the project was added to the app
            stitchesCompleted: 12000,
            stitchCount: 12000,
            finishDate: new Date("2026-01-30"),
            sessions: [
              { date: new Date("2026-01-01"), stitchCount: 1000 },
              { date: new Date("2026-01-02"), stitchCount: 1000 },
              { date: new Date("2026-01-20"), stitchCount: 1000 },
            ],
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        // 3000 logged stitches over 1-30 January
        expect(result.finishedProjects[0].avgDailyStitches).toBe(100);
      });

      it.each([
        ["has no finish date", null],
        ["was finished before its last session", new Date("2026-01-05")],
        ["has a finish year typed with an extra digit", new Date("20266-01-15")],
      ])(
        "ends the daily average at the last session when the project %s",
        async (_case, finish) => {
          mockProjects([
            mockProject({
              id: "p1",
              status: "FINISHED",
              stitchesCompleted: 3000,
              finishDate: finish,
              sessions: [
                { date: new Date("2026-01-01"), stitchCount: 1000 },
                { date: new Date("2026-01-10"), stitchCount: 2000 },
              ],
            }),
          ]);

          const { getProjectDashboardData } = await import("./project-dashboard-actions");
          const result: ProjectDashboardData = await getProjectDashboardData();

          // 3000 stitches over 1-10 January
          expect(result.finishedProjects[0].avgDailyStitches).toBe(300);
        },
      );

      it("asks the database for each day's stitches", async () => {
        mockProjects([]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        await getProjectDashboardData();

        expect(mockPrisma.stitchSession.groupBy).toHaveBeenCalledWith(
          expect.objectContaining({ _sum: { stitchCount: true } }),
        );
      });

      it("avgDailyStitches is 0 when no sessions (zero stitching days)", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            stitchesCompleted: 5000,
            stitchCount: 5000,
            sessions: [],
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.finishedProjects[0].avgDailyStitches).toBe(0);
      });

      it("includes genres from chart", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            stitchesCompleted: 10000,
            stitchCount: 10000,
            genres: [{ name: "Fantasy" }, { name: "Animals" }],
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.finishedProjects[0].genres).toEqual(["Fantasy", "Animals"]);
      });

      it("includes fabricDescription from linked fabric", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            stitchesCompleted: 10000,
            stitchCount: 10000,
            fabricName: "White Aida 14ct",
            fabricBrandName: "Zweigart",
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.finishedProjects[0].fabricDescription).toBe("Zweigart White Aida 14ct");
      });

      it("sorts finishedProjects by finishDate DESC (most recent first)", async () => {
        mockProjects([
          mockProject({
            id: "p1",
            status: "FINISHED",
            finishDate: new Date("2026-01-15"),
            chartName: "Older Finish",
            stitchesCompleted: 5000,
            stitchCount: 5000,
          }),
          mockProject({
            id: "p2",
            status: "FINISHED",
            finishDate: new Date("2026-03-20"),
            chartName: "Newer Finish",
            stitchesCompleted: 5000,
            stitchCount: 5000,
          }),
          mockProject({
            id: "p3",
            status: "FFO",
            finishDate: new Date("2026-02-10"),
            chartName: "Middle Finish",
            stitchesCompleted: 5000,
            stitchCount: 5000,
          }),
        ]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        const result: ProjectDashboardData = await getProjectDashboardData();

        expect(result.finishedProjects[0].projectName).toBe("Newer Finish");
        expect(result.finishedProjects[1].projectName).toBe("Middle Finish");
        expect(result.finishedProjects[2].projectName).toBe("Older Finish");
      });
    });

    describe("security", () => {
      it("all queries filter by userId", async () => {
        mockProjects([]);

        const { getProjectDashboardData } = await import("./project-dashboard-actions");
        await getProjectDashboardData();

        expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
          expect.objectContaining({
            where: expect.objectContaining({
              userId: "user-1",
            }),
          }),
        );

        // Data isolation rests on both reads, so both are asserted — dropping the scope from
        // the session groupBy would otherwise change nothing that any test can see.
        expect(mockPrisma.stitchSession.groupBy).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { project: { userId: "user-1" } },
          }),
        );
      });
    });
  });
});

describe("getProjectDashboardData — calendar-date convention", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("counts a project finished on January 1st in that year, not the previous one", async () => {
    onNewYearsEve2026();
    mockProjects([
      mockProject({
        id: "p1",
        status: "FINISHED",
        finishDate: new Date("2026-01-01T00:00:00.000Z"),
      }),
    ]);

    const { getProjectDashboardData } = await import("./project-dashboard-actions");
    const result: ProjectDashboardData = await getProjectDashboardData();

    expect(result.heroStats.finishedThisYear).toBe(1);
  });

  it("does not count a project finished on December 31st of the previous year", async () => {
    onNewYearsEve2026();
    mockProjects([
      mockProject({
        id: "p1",
        status: "FINISHED",
        finishDate: new Date("2025-12-31T00:00:00.000Z"),
      }),
    ]);

    const { getProjectDashboardData } = await import("./project-dashboard-actions");
    const result: ProjectDashboardData = await getProjectDashboardData();

    expect(result.heroStats.finishedThisYear).toBe(0);
  });
  describe("bounded reads", () => {
    it("counts supplies in the database instead of loading the junction rows", async () => {
      mockProjects([
        mockProject({
          id: "p1",
          projectThreads: [{ id: "pt1" }, { id: "pt2" }, { id: "pt3" }],
          projectBeads: [{ id: "pb1" }],
          projectSpecialty: [],
          status: "FINISHED",
          finishDate: new Date("2026-03-01"),
        }),
      ]);

      const { getProjectDashboardData } = await import("./project-dashboard-actions");
      const result = await getProjectDashboardData();

      const [args] = mockPrisma.project.findMany.mock.calls[0] as [
        { include?: Record<string, unknown> },
      ];
      expect(args.include?._count).toEqual({
        select: {
          projectThreads: { where: { notInUse: false } },
          projectBeads: { where: { notInUse: false } },
          projectSpecialty: { where: { notInUse: false } },
          parts: { where: { finishedAt: { not: null } } },
        },
      });
      expect(args.include?.projectThreads).toBeUndefined();
      expect(args.include?.projectBeads).toBeUndefined();
      expect(args.include?.projectSpecialty).toBeUndefined();
      expect(result.finishedProjects[0].threadCount).toBe(3);
      expect(result.finishedProjects[0].beadCount).toBe(1);
      expect(result.finishedProjects[0].specialtyCount).toBe(0);
    });

    it("aggregates sessions per day instead of loading every session row", async () => {
      mockProjects([
        mockProject({
          id: "p1",
          status: "IN_PROGRESS",
          stitchesCompleted: 500,
          sessions: [
            { date: new Date("2026-04-10"), stitchCount: 100 },
            { date: new Date("2026-04-10"), stitchCount: 150 },
            { date: new Date("2026-04-12"), stitchCount: 200 },
          ],
        }),
      ]);

      const { getProjectDashboardData } = await import("./project-dashboard-actions");
      const result = await getProjectDashboardData();

      const [args] = mockPrisma.project.findMany.mock.calls[0] as [
        { include?: Record<string, unknown> },
      ];
      expect(args.include?.sessions).toBeUndefined();
      expect(mockPrisma.stitchSession.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ by: ["projectId", "date"] }),
      );

      const bucketed = result.progressBuckets
        .flatMap((b) => b.projects)
        .find((p) => p.projectId === "p1")!;
      expect(bucketed.stitchingDays).toBe(2);
      expect(bucketed.lastSessionDate).toEqual(new Date("2026-04-12"));
    });
  });
});
