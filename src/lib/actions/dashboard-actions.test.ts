import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMockPrisma, NO_PARTS } from "@/__tests__/mocks";
import type { CurrentlyStitchingProject, BuriedTreasure } from "@/types/dashboard";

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

describe("dashboard-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Test", email: "test@test.com" },
    });
    // Empty defaults for the aggregate reads, so each test mocks only what it asserts on
    mockPrisma.project.groupBy.mockResolvedValue([]);
    mockPrisma.project.findFirst.mockResolvedValue(null);
    mockPrisma.project.count.mockResolvedValue(0);
    mockPrisma.stitchSession.groupBy.mockResolvedValue([]);
    mockPrisma.chart.count.mockResolvedValue(0);
  });

  /** True when a findFirst call's orderBy list sorts on the named key. */
  function orderedBy(args: unknown, key: string): boolean {
    const orderBy = (args as { orderBy?: unknown })?.orderBy;
    const clauses = Array.isArray(orderBy) ? orderBy : orderBy ? [orderBy] : [];
    return clauses.some((clause) => key in (clause as Record<string, unknown>));
  }

  type StatsProject = {
    id: string;
    status: string;
    stitchesCompleted: number;
    finishDate: Date | null;
    chart: { name: string; stitchCount: number };
  };

  /** Stands in for `project.groupBy({ by: ["status"] })` over a fixture. */
  function statusGroupsFrom(projects: StatsProject[]) {
    const byStatus = new Map<string, { count: number; stitches: number }>();
    for (const p of projects) {
      const row = byStatus.get(p.status) ?? { count: 0, stitches: 0 };
      byStatus.set(p.status, {
        count: row.count + 1,
        stitches: row.stitches + p.stitchesCompleted,
      });
    }
    return [...byStatus].map(([status, row]) => ({
      status,
      _count: { _all: row.count },
      _sum: { stitchesCompleted: row.stitches },
    }));
  }

  /** Stands in for the two ordered `project.findFirst` reads over a fixture. */
  function orderedProjectsFrom(projects: StatsProject[]) {
    return async (args: unknown) => {
      if (orderedBy(args, "finishDate")) {
        const finished = projects
          .filter((p) => ["FINISHED", "FFO"].includes(p.status) && p.finishDate !== null)
          .sort((a, b) => b.finishDate!.getTime() - a.finishDate!.getTime());
        return finished[0]
          ? {
              id: finished[0].id,
              finishDate: finished[0].finishDate,
              chart: { name: finished[0].chart.name },
            }
          : null;
      }
      const largest = [...projects].sort((a, b) => b.chart.stitchCount - a.chart.stitchCount)[0];
      return largest
        ? {
            id: largest.id,
            chart: { name: largest.chart.name, stitchCount: largest.chart.stitchCount },
          }
        : null;
    };
  }

  describe("getMainDashboardData", () => {
    // Test 1: Auth guard
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getMainDashboardData } = await import("./dashboard-actions");
      await expect(getMainDashboardData()).rejects.toThrow("Unauthorized");
    });

    it("reports today as Edmonton's calendar date on a winter evening, a day behind UTC", async () => {
      // 2026-12-11T02:00Z is 19:00 MST on 2026-12-10 (UTC−7 in winter, worked out by hand)
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-11T02:00:00.000Z"));
      const savedZone = process.env.STATS_TIMEZONE;
      delete process.env.STATS_TIMEZONE;
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.chart.findMany.mockResolvedValue([]);

      try {
        const { getMainDashboardData } = await import("./dashboard-actions");
        const result = await getMainDashboardData();
        expect(result.today).toBe("2026-12-10");
      } finally {
        vi.useRealTimers();
        if (savedZone !== undefined) process.env.STATS_TIMEZONE = savedZone;
      }
    });

    // Test 2: Currently stitching returns IN_PROGRESS and ON_HOLD only
    it("currentlyStitching returns IN_PROGRESS and ON_HOLD projects only", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 1000,
          ...NO_PARTS,
          chart: {
            id: "c1",
            name: "Active Chart",
            stitchCount: 5000,
            coverThumbnailUrl: null,
            designer: { name: "Designer A" },
          },
        },
        {
          id: "p2",
          userId: "user-1",
          status: "ON_HOLD",
          stitchesCompleted: 500,
          ...NO_PARTS,
          chart: {
            id: "c2",
            name: "Paused Chart",
            stitchCount: 3000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
      ]);
      // Mock other queries needed by getMainDashboardData
      mockPrisma.chart.findMany.mockResolvedValue([]); // startNext + buriedTreasures
      mockPrisma.project.count.mockResolvedValue(0); // spotlight

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(result.currentlyStitching).toHaveLength(2);
      const statuses = result.currentlyStitching.map((p: CurrentlyStitchingProject) => p.status);
      expect(statuses).toContain("IN_PROGRESS");
      expect(statuses).toContain("ON_HOLD");
      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user-1", status: { in: ["IN_PROGRESS", "ON_HOLD"] } },
        }),
      );
    });

    // Test 3: Currently stitching sorts by most recent session date DESC, null last
    it("currentlyStitching sorts by most recent session date DESC, null dates last", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 100,
          ...NO_PARTS,
          chart: {
            id: "c1",
            name: "No Sessions",
            stitchCount: 5000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p2",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 200,
          ...NO_PARTS,
          chart: {
            id: "c2",
            name: "Older Session",
            stitchCount: 3000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p3",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 300,
          ...NO_PARTS,
          chart: {
            id: "c3",
            name: "Recent Session",
            stitchCount: 8000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
      ]);
      mockPrisma.stitchSession.groupBy.mockResolvedValue([
        { projectId: "p2", date: new Date("2026-04-01"), _sum: { timeSpentMinutes: 30 } },
        { projectId: "p3", date: new Date("2026-04-15"), _sum: { timeSpentMinutes: 45 } },
      ]);
      mockPrisma.chart.findMany.mockResolvedValue([]);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      // Most recent first, null last
      expect(result.currentlyStitching[0].projectName).toBe("Recent Session");
      expect(result.currentlyStitching[1].projectName).toBe("Older Session");
      expect(result.currentlyStitching[2].projectName).toBe("No Sessions");
      expect(result.currentlyStitching[2].lastSessionDate).toBeNull();
    });

    // Test 4: progressPercent capped at 100, 0 when stitchCount is 0
    it("currentlyStitching progressPercent capped at 100 and 0 when stitchCount is 0", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 6000, // Over total (110% raw)
          ...NO_PARTS,
          chart: {
            id: "c1",
            name: "Over 100%",
            stitchCount: 5000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p2",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 100,
          ...NO_PARTS,
          chart: {
            id: "c2",
            name: "Zero Stitch Count",
            stitchCount: 0, // Edge case
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p3",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 2500,
          ...NO_PARTS,
          chart: {
            id: "c3",
            name: "Normal Progress",
            stitchCount: 10000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
      ]);
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.project.count.mockResolvedValue(0);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      const over100 = result.currentlyStitching.find(
        (p: CurrentlyStitchingProject) => p.projectName === "Over 100%",
      )!;
      expect(over100.progressPercent).toBe(100); // Capped

      const zeroCount = result.currentlyStitching.find(
        (p: CurrentlyStitchingProject) => p.projectName === "Zero Stitch Count",
      )!;
      expect(zeroCount.progressPercent).toBe(0); // 0 when stitchCount is 0

      const normal = result.currentlyStitching.find(
        (p: CurrentlyStitchingProject) => p.projectName === "Normal Progress",
      )!;
      expect(normal.progressPercent).toBe(25); // 2500/10000 = 25%
    });

    // Test 5: startNextProjects returns every wantToStartNext=true project not yet started
    it("startNextProjects returns every starred project that is UNSTARTED, KITTING or KITTED", async () => {
      mockPrisma.project.findMany.mockResolvedValue([]); // currently stitching
      mockPrisma.chart.findMany.mockImplementation(
        async (args: { where?: { project?: { wantToStartNext?: boolean } }; take?: number }) => {
          // Start Next query has wantToStartNext filter
          if (args?.where?.project?.wantToStartNext === true) {
            return [
              {
                id: "c1",
                name: "Start Me",
                coverThumbnailUrl: null,
                coverImageUrl: null,
                stitchCount: 5000,
                dateAdded: new Date("2026-01-01"),
                designer: { name: "Designer A" },
                genres: [{ name: "Landscape" }],
                project: {
                  id: "p1",
                  status: "UNSTARTED",
                  wantToStartNext: true,
                },
              },
              {
                id: "c2",
                name: "Start Me Too",
                coverThumbnailUrl: null,
                coverImageUrl: null,
                stitchCount: 3000,
                dateAdded: new Date("2026-02-01"),
                designer: null,
                genres: [],
                project: {
                  id: "p2",
                  status: "KITTED",
                  wantToStartNext: true,
                },
              },
            ];
          }
          return []; // buried treasures
        },
      );
      mockPrisma.project.count.mockResolvedValue(0);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(result.startNextProjects).toHaveLength(2);
      expect(result.startNextProjects[0].projectName).toBe("Start Me");
      expect(result.startNextProjects[1].projectName).toBe("Start Me Too");
      expect(mockPrisma.chart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            project: {
              userId: "user-1",
              wantToStartNext: true,
              status: { in: ["UNSTARTED", "KITTING", "KITTED"] },
            },
          },
        }),
      );
      const startNextQuery = mockPrisma.chart.findMany.mock.calls
        .map(([args]) => args)
        .find((args) => args.where?.project?.wantToStartNext === true);
      expect(startNextQuery).not.toHaveProperty("take");
    });

    // Test 6: buriedTreasures returns oldest 10% of UNSTARTED, max 5, sorted oldest-first
    it("buriedTreasures returns the oldest 10% of UNSTARTED charts, oldest-first", async () => {
      // Create 20 unstarted charts so 10% = 2
      const charts = Array.from({ length: 20 }, (_, i) => ({
        id: `c${i}`,
        name: `Chart ${i}`,
        coverThumbnailUrl: null,
        stitchCount: 5000,
        dateAdded: new Date(`2025-${String(i + 1).padStart(2, "0")}-01`),
        designer: null,
        genres: [],
        project: i < 10 ? { id: `p${i}`, status: "UNSTARTED" } : null, // Half have projects
      }));

      mockPrisma.project.findMany.mockResolvedValue([]); // currently stitching
      mockPrisma.chart.findMany.mockImplementation(
        async (args: { where?: { project?: { wantToStartNext?: boolean } }; take?: number }) => {
          if (args?.where?.project?.wantToStartNext === true) {
            return []; // start next
          }
          return charts.slice(0, args?.take ?? charts.length); // buried treasures
        },
      );
      mockPrisma.chart.count.mockResolvedValue(charts.length);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      // 10% of 20 = 2
      expect(result.buriedTreasures.length).toBe(2);
      // Sorted oldest-first
      const dates = result.buriedTreasures.map((b: BuriedTreasure) => b.dateAdded);
      expect(dates[0].getTime()).toBeLessThan(dates[1].getTime());
    });

    it("buriedTreasures caps at 5 however large the library gets", async () => {
      const charts = Array.from({ length: 80 }, (_, i) => ({
        id: `c${i}`,
        name: `Chart ${i}`,
        coverThumbnailUrl: null,
        stitchCount: 5000,
        dateAdded: new Date(2025, 0, 1 + i),
        designer: null,
        genres: [],
        project: { id: `p${i}`, status: "UNSTARTED" },
      }));

      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.chart.findMany.mockImplementation(
        async (args: { where?: { project?: { wantToStartNext?: boolean } }; take?: number }) => {
          if (args?.where?.project?.wantToStartNext === true) {
            return [];
          }
          return charts.slice(0, args?.take ?? charts.length);
        },
      );
      mockPrisma.chart.count.mockResolvedValue(charts.length);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      // 10% of 80 is 8; the cap is what decides the answer.
      expect(result.buriedTreasures.length).toBe(5);
    });

    // Test 7: buriedTreasures returns at least 1 even when 10% rounds to 0
    it("buriedTreasures returns at least 1 even when 10% rounds to 0", async () => {
      // Only 5 unstarted charts; 10% = 0.5 -> Math.ceil -> 1
      const charts = Array.from({ length: 5 }, (_, i) => ({
        id: `c${i}`,
        name: `Chart ${i}`,
        coverThumbnailUrl: null,
        stitchCount: 5000,
        dateAdded: new Date(`2025-0${i + 1}-01`),
        designer: null,
        genres: [],
        project: { id: `p${i}`, status: "UNSTARTED" },
      }));

      mockPrisma.project.findMany.mockResolvedValue([]); // currently stitching
      mockPrisma.chart.findMany.mockImplementation(
        async (args: { where?: { project?: { wantToStartNext?: boolean } }; take?: number }) => {
          if (args?.where?.project?.wantToStartNext === true) {
            return []; // start next
          }
          return charts.slice(0, args?.take ?? charts.length);
        },
      );
      mockPrisma.chart.count.mockResolvedValue(charts.length);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      // Math.max(Math.ceil(5 * 0.1), 1) = Math.max(1, 1) = 1
      expect(result.buriedTreasures.length).toBeGreaterThanOrEqual(1);
    });

    // Test 8: collectionStats returns correct counts
    it("collectionStats returns correct counts for totalProjects, totalWIP, totalOnHold, totalUnstarted, totalFinished", async () => {
      const allProjects = [
        {
          id: "p1",
          status: "IN_PROGRESS",
          stitchesCompleted: 1000,
          finishDate: null,
          chart: {
            id: "c1",
            name: "C1",
            stitchCount: 5000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p2",
          status: "IN_PROGRESS",
          stitchesCompleted: 2000,
          finishDate: null,
          chart: {
            id: "c2",
            name: "C2",
            stitchCount: 8000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p3",
          status: "ON_HOLD",
          stitchesCompleted: 500,
          finishDate: null,
          chart: {
            id: "c3",
            name: "C3",
            stitchCount: 3000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p4",
          status: "UNSTARTED",
          stitchesCompleted: 0,
          finishDate: null,
          chart: { id: "c4", name: "C4", stitchCount: 1000 },
        },
        {
          id: "p5",
          status: "KITTING",
          stitchesCompleted: 0,
          finishDate: null,
          chart: { id: "c5", name: "C5", stitchCount: 2000 },
        },
        {
          id: "p6",
          status: "KITTED",
          stitchesCompleted: 0,
          finishDate: null,
          chart: { id: "c6", name: "C6", stitchCount: 4000 },
        },
        {
          id: "p7",
          status: "FINISHED",
          stitchesCompleted: 10000,
          finishDate: new Date("2026-03-01"),
          chart: { id: "c7", name: "C7", stitchCount: 10000 },
        },
        {
          id: "p8",
          status: "FFO",
          stitchesCompleted: 6000,
          finishDate: new Date("2026-04-01"),
          chart: { id: "c8", name: "C8", stitchCount: 6000 },
        },
      ];

      // Currently stitching query filters by status IN, collection stats has no status filter
      mockPrisma.project.groupBy.mockResolvedValue(statusGroupsFrom(allProjects));
      mockPrisma.project.findFirst.mockImplementation(orderedProjectsFrom(allProjects));
      mockPrisma.chart.findMany.mockResolvedValue([]); // start next + buried treasures
      mockPrisma.project.count.mockResolvedValue(0);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(result.collectionStats.totalProjects).toBe(8);
      expect(result.collectionStats.totalWIP).toBe(2); // IN_PROGRESS
      expect(result.collectionStats.totalOnHold).toBe(1); // ON_HOLD
      expect(result.collectionStats.totalUnstarted).toBe(3); // UNSTARTED + KITTING + KITTED
      expect(result.collectionStats.totalFinished).toBe(2); // FINISHED + FFO
    });

    // Test 9: collectionStats totalStitchesCompleted
    it("collectionStats returns totalStitchesCompleted sum across all projects", async () => {
      const allProjects = [
        {
          id: "p1",
          status: "IN_PROGRESS",
          stitchesCompleted: 1000,
          finishDate: null,
          chart: {
            id: "c1",
            name: "C1",
            stitchCount: 5000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
        {
          id: "p2",
          status: "FINISHED",
          stitchesCompleted: 8000,
          finishDate: new Date("2026-03-01"),
          chart: { id: "c2", name: "C2", stitchCount: 8000 },
        },
        {
          id: "p3",
          status: "UNSTARTED",
          stitchesCompleted: 0,
          finishDate: null,
          chart: { id: "c3", name: "C3", stitchCount: 3000 },
        },
      ];

      mockPrisma.project.groupBy.mockResolvedValue(statusGroupsFrom(allProjects));
      mockPrisma.project.findFirst.mockImplementation(orderedProjectsFrom(allProjects));
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.project.count.mockResolvedValue(0);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(result.collectionStats.totalStitchesCompleted).toBe(9000); // 1000 + 8000 + 0
    });

    // Test 10: collectionStats mostRecentFinish and largestProject
    it("collectionStats returns mostRecentFinish and largestProject", async () => {
      const allProjects = [
        {
          id: "p1",
          status: "FINISHED",
          stitchesCompleted: 5000,
          finishDate: new Date("2026-02-01"),
          chart: { id: "c1", name: "Old Finish", stitchCount: 5000 },
        },
        {
          id: "p2",
          status: "FFO",
          stitchesCompleted: 3000,
          finishDate: new Date("2026-04-10"),
          chart: { id: "c2", name: "Recent Finish", stitchCount: 3000 },
        },
        {
          id: "p3",
          status: "IN_PROGRESS",
          stitchesCompleted: 1000,
          finishDate: null,
          chart: {
            id: "c3",
            name: "Big WIP",
            stitchCount: 50000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
      ];

      mockPrisma.project.groupBy.mockResolvedValue(statusGroupsFrom(allProjects));
      mockPrisma.project.findFirst.mockImplementation(orderedProjectsFrom(allProjects));
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.project.count.mockResolvedValue(0);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      // Most recent finish is "Recent Finish" on 2026-04-10
      expect(result.collectionStats.mostRecentFinish).toEqual({
        projectId: "p2",
        name: "Recent Finish",
        finishDate: new Date("2026-04-10"),
      });

      // Largest project by chart.stitchCount is "Big WIP" at 50000
      expect(result.collectionStats.largestProject).toEqual({
        projectId: "p3",
        name: "Big WIP",
        stitchCount: 50000,
      });
    });

    // Test 13: All queries filter by userId from requireAuth()
    it("all queries filter by userId from requireAuth()", async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.project.count.mockResolvedValue(0);
      // With none counted, the charts themselves are never read
      mockPrisma.chart.count.mockResolvedValue(1);
      mockPrisma.project.findFirst.mockResolvedValue(null);

      const { getMainDashboardData } = await import("./dashboard-actions");
      await getMainDashboardData();

      // Verify currently stitching query includes userId filter
      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: "user-1",
          }),
        }),
      );

      // The aggregate reads carry their own scoping — collection stats no longer calls
      // project.findMany at all, so without these three the scope could vanish unnoticed.
      expect(mockPrisma.project.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user-1" } }),
      );
      expect(mockPrisma.stitchSession.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { project: expect.objectContaining({ userId: "user-1" }) },
        }),
      );
      expect(mockPrisma.project.findFirst).toHaveBeenCalledTimes(2);
      for (const [args] of mockPrisma.project.findFirst.mock.calls as Array<
        [{ where?: { userId?: string } }]
      >) {
        expect(args.where?.userId).toBe("user-1");
      }

      expect(mockPrisma.chart.count).toHaveBeenCalledWith({
        where: { OR: [{ project: { userId: "user-1", status: "UNSTARTED" } }, { project: null }] },
      });
      expect(mockPrisma.chart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [{ project: { userId: "user-1", status: "UNSTARTED" } }, { project: null }],
          },
        }),
      );
    });
  });

  describe("bounded reads", () => {
    function mockEmptyDashboard() {
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.project.groupBy.mockResolvedValue([]);
      mockPrisma.project.findFirst.mockResolvedValue(null);
      mockPrisma.project.count.mockResolvedValue(0);
      mockPrisma.stitchSession.groupBy.mockResolvedValue([]);
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.chart.count.mockResolvedValue(0);
    }

    it("currentlyStitching aggregates sessions per day instead of loading every session row", async () => {
      mockEmptyDashboard();

      const { getMainDashboardData } = await import("./dashboard-actions");
      await getMainDashboardData();

      expect(mockPrisma.stitchSession.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ by: ["projectId", "date"] }),
      );
      for (const [args] of mockPrisma.project.findMany.mock.calls as Array<
        [{ include?: { sessions?: unknown } }]
      >) {
        expect(args.include?.sessions).toBeUndefined();
      }
    });

    it("currentlyStitching derives lastSessionDate, totalTimeMinutes and stitchingDays from the per-day rows", async () => {
      mockEmptyDashboard();
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          userId: "user-1",
          status: "IN_PROGRESS",
          stitchesCompleted: 1000,
          ...NO_PARTS,
          chart: {
            id: "c1",
            name: "Active Chart",
            stitchCount: 5000,
            coverThumbnailUrl: null,
            designer: null,
          },
        },
      ]);
      mockPrisma.stitchSession.groupBy.mockResolvedValue([
        { projectId: "p1", date: new Date("2026-04-10"), _sum: { timeSpentMinutes: 60 } },
        { projectId: "p1", date: new Date("2026-04-12"), _sum: { timeSpentMinutes: 45 } },
        { projectId: "p1", date: new Date("2026-04-11"), _sum: { timeSpentMinutes: null } },
      ]);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(result.currentlyStitching[0].lastSessionDate).toEqual(new Date("2026-04-12"));
      expect(result.currentlyStitching[0].totalTimeMinutes).toBe(105);
      expect(result.currentlyStitching[0].stitchingDays).toBe(3);
    });

    it("buriedTreasures asks the database only for the rows it will render", async () => {
      mockEmptyDashboard();
      mockPrisma.chart.count.mockResolvedValue(20);
      mockPrisma.chart.findMany.mockImplementation(
        async (args: { where?: { project?: { wantToStartNext?: boolean } }; take?: number }) => {
          if (args?.where?.project?.wantToStartNext === true) return [];
          return Array.from({ length: args?.take ?? 0 }, (_, i) => ({
            id: `c${i}`,
            name: `Chart ${i}`,
            coverThumbnailUrl: null,
            focalPointX: null,
            focalPointY: null,
            dateAdded: new Date(2025, 0, 1 + i),
            designer: null,
            genres: [],
            project: { id: `p${i}` },
          }));
        },
      );

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      const treasureCall = mockPrisma.chart.findMany.mock.calls.find(
        ([args]) => (args as { where?: { OR?: unknown } }).where?.OR !== undefined,
      );
      // 10% of 20 is 2 — the database is asked for 2 rows, not for all 20
      expect((treasureCall![0] as { take?: number }).take).toBe(2);
      expect(mockPrisma.chart.count).toHaveBeenCalled();
      expect(result.buriedTreasures).toHaveLength(2);
    });

    it("collectionStats counts by status without loading a project row per project", async () => {
      mockEmptyDashboard();
      mockPrisma.project.groupBy.mockResolvedValue([
        { status: "IN_PROGRESS", _count: { _all: 2 }, _sum: { stitchesCompleted: 3000 } },
        { status: "ON_HOLD", _count: { _all: 1 }, _sum: { stitchesCompleted: 500 } },
        { status: "UNSTARTED", _count: { _all: 1 }, _sum: { stitchesCompleted: 0 } },
        { status: "KITTING", _count: { _all: 1 }, _sum: { stitchesCompleted: 0 } },
        { status: "KITTED", _count: { _all: 1 }, _sum: { stitchesCompleted: 0 } },
        { status: "FINISHED", _count: { _all: 1 }, _sum: { stitchesCompleted: 10000 } },
        { status: "FFO", _count: { _all: 1 }, _sum: { stitchesCompleted: 6000 } },
      ]);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(mockPrisma.project.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ by: ["status"], where: { userId: "user-1" } }),
      );
      expect(result.collectionStats.totalProjects).toBe(8);
      expect(result.collectionStats.totalWIP).toBe(2);
      expect(result.collectionStats.totalOnHold).toBe(1);
      expect(result.collectionStats.totalUnstarted).toBe(3);
      expect(result.collectionStats.totalFinished).toBe(2);
      expect(result.collectionStats.totalStitchesCompleted).toBe(19500);
    });

    it("collectionStats asks the database for the most recent finish and the largest project", async () => {
      mockEmptyDashboard();
      mockPrisma.project.findFirst.mockImplementation(async (args: unknown) => {
        if (orderedBy(args, "finishDate")) {
          return {
            id: "p2",
            finishDate: new Date("2026-04-10"),
            chart: { name: "Recent Finish" },
          };
        }
        if (orderedBy(args, "chart")) {
          return { id: "p3", chart: { name: "Big WIP", stitchCount: 50000 } };
        }
        return null;
      });

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(result.collectionStats.mostRecentFinish).toEqual({
        projectId: "p2",
        name: "Recent Finish",
        finishDate: new Date("2026-04-10"),
      });
      expect(result.collectionStats.largestProject).toEqual({
        projectId: "p3",
        name: "Big WIP",
        stitchCount: 50000,
      });

      // The mock does the sorting, so only the query itself can be trusted to exclude an
      // unfinished project that still carries a finish date — assert the filter, not the
      // answer the mock chose to give.
      const finishCall = mockPrisma.project.findFirst.mock.calls.find(([args]) =>
        orderedBy(args, "finishDate"),
      );
      expect((finishCall![0] as { where?: unknown }).where).toEqual({
        userId: "user-1",
        status: { in: ["FINISHED", "FFO"] },
        finishDate: { not: null },
      });
    });

    it("collectionStats reports no largest project when the biggest chart has no stitch count", async () => {
      mockEmptyDashboard();
      mockPrisma.project.findFirst.mockImplementation(async (args: unknown) =>
        orderedBy(args, "chart")
          ? { id: "p1", ...NO_PARTS, chart: { name: "Unmeasured", stitchCount: 0 } }
          : null,
      );

      const { getMainDashboardData } = await import("./dashboard-actions");
      const result = await getMainDashboardData();

      expect(result.collectionStats.largestProject).toBeNull();
    });
  });

  describe("a chart with no stitch count (SES-003)", () => {
    // 100 wide by 80 high, so 8,000 stitches in all
    const uncounted = { stitchCount: 0, stitchesWide: 100, stitchesHigh: 80 };
    const sizeColumns = { stitchCount: true, stitchesWide: true, stitchesHigh: true };

    /** Answers the largest-project reads; every other project list is empty. */
    function mockLargest(counted: { id: string; name: string; stitchCount: number } | null) {
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.project.findFirst.mockImplementation(async (args: unknown) =>
        counted && orderedBy(args, "chart")
          ? {
              id: counted.id,
              ...NO_PARTS,
              chart: {
                name: counted.name,
                stitchCount: counted.stitchCount,
                stitchesWide: 0,
                stitchesHigh: 0,
              },
            }
          : null,
      );
      mockPrisma.project.findMany.mockImplementation(
        async (args: { where?: { chart?: unknown } }) =>
          args.where?.chart
            ? [
                {
                  id: "small",
                  ...NO_PARTS,
                  chart: { name: "Small", ...uncounted, stitchesWide: 10 },
                },
                { id: "big", ...NO_PARTS, chart: { name: "Big", ...uncounted } },
              ]
            : [],
      );
    }

    it("currentlyStitching measures progress against width × height", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          status: "IN_PROGRESS",
          stitchesCompleted: 2000,
          ...NO_PARTS,
          chart: { id: "c1", name: "Uncounted", coverThumbnailUrl: null, ...uncounted },
        },
      ]);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const { currentlyStitching } = await getMainDashboardData();

      expect(currentlyStitching[0]).toMatchObject({ totalStitches: 8000, progressPercent: 25 });
      expect(mockPrisma.project.findMany.mock.calls[0][0].include.chart.select).toMatchObject(
        sizeColumns,
      );
    });

    it("startNextProjects shows width × height as the total", async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Uncounted",
          ...uncounted,
          coverThumbnailUrl: null,
          coverImageUrl: null,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          genres: [],
          project: { id: "p1", status: "KITTED", ...NO_PARTS },
        },
      ]);

      const { getMainDashboardData } = await import("./dashboard-actions");
      const { startNextProjects } = await getMainDashboardData();

      expect(startNextProjects[0].totalStitches).toBe(8000);
    });

    it("largestProject is the uncounted chart when its width × height is bigger", async () => {
      mockLargest({ id: "p1", name: "Counted", stitchCount: 7999 });

      const { getMainDashboardData } = await import("./dashboard-actions");
      const { collectionStats } = await getMainDashboardData();

      expect(collectionStats.largestProject).toEqual({
        projectId: "big",
        name: "Big",
        stitchCount: 8000,
      });
      const blankCall = mockPrisma.project.findMany.mock.calls.find(([args]) => args.where?.chart);
      expect(blankCall![0].where).toEqual({
        userId: "user-1",
        chart: { stitchCount: { lte: 0 } },
      });
    });

    it("largestProject stays the counted chart when it is bigger", async () => {
      mockLargest({ id: "p1", name: "Counted", stitchCount: 8001 });

      const { getMainDashboardData } = await import("./dashboard-actions");
      const { collectionStats } = await getMainDashboardData();

      expect(collectionStats.largestProject).toEqual({
        projectId: "p1",
        name: "Counted",
        stitchCount: 8001,
      });
    });

    it("getSpotlightProject measures progress against width × height", async () => {
      mockPrisma.project.count.mockResolvedValue(1);
      mockPrisma.project.findFirst.mockResolvedValue({
        id: "p1",
        status: "IN_PROGRESS",
        stitchesCompleted: 4000,
        ...NO_PARTS,
        chart: { id: "c1", name: "Uncounted", designer: null, genres: [], ...uncounted },
      });

      const { getSpotlightProject } = await import("./dashboard-actions");
      const result = await getSpotlightProject();

      expect(result).toMatchObject({ totalStitches: 8000, progressPercent: 50 });
      expect(mockPrisma.project.findFirst.mock.calls[0][0].include.chart.select).toMatchObject(
        sizeColumns,
      );
    });
  });

  describe("getSpotlightProject", () => {
    // Test 11: Auth guard
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getSpotlightProject } = await import("./dashboard-actions");
      await expect(getSpotlightProject()).rejects.toThrow("Unauthorized");
    });

    // Test 12: Returns project with chart, designer, genre data
    it("returns a project with chart, designer, and genre data", async () => {
      mockPrisma.project.count.mockResolvedValue(3);
      mockPrisma.project.findFirst.mockResolvedValue({
        id: "p1",
        status: "IN_PROGRESS",
        stitchesCompleted: 2500,
        ...NO_PARTS,
        chart: {
          id: "c1",
          name: "Spotlight Chart",
          stitchCount: 10000,
          coverThumbnailUrl: "thumb.jpg",
          coverImageUrl: "full.jpg",
          designer: { name: "Famous Designer" },
          genres: [{ name: "Fantasy" }, { name: "Animals" }],
        },
      });

      const { getSpotlightProject } = await import("./dashboard-actions");
      const result = await getSpotlightProject();

      expect(result).not.toBeNull();
      expect(result!.projectId).toBe("p1");
      expect(result!.projectName).toBe("Spotlight Chart");
      expect(result!.designerName).toBe("Famous Designer");
      expect(result!.genres).toEqual(["Fantasy", "Animals"]);
      expect(result!.progressPercent).toBe(25); // 2500/10000
      expect(result!.coverThumbnailUrl).toBe("thumb.jpg");
      expect(result!.coverImageUrl).toBe("full.jpg");

      // Verify query filters by userId
      expect(mockPrisma.project.count).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user-1" },
        }),
      );
      expect(mockPrisma.project.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user-1" } }),
      );
    });

    it("returns null when user has no projects", async () => {
      mockPrisma.project.count.mockResolvedValue(0);

      const { getSpotlightProject } = await import("./dashboard-actions");
      const result = await getSpotlightProject();

      expect(result).toBeNull();
      expect(mockPrisma.project.findFirst).not.toHaveBeenCalled();
    });
  });
});
