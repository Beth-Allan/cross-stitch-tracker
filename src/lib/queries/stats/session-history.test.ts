import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockPrisma } from "@/__tests__/mocks";

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

const { cacheKeys } = vi.hoisted(() => ({ cacheKeys: [] as string[][] }));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown, keys: string[]) => {
    cacheKeys.push(keys);
    return fn;
  },
}));

vi.mock("./timezone", () => ({
  getUserTimezone: () => "America/Edmonton",
}));

describe("getSessionHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cacheKeys.length = 0;
    mockPrisma.project.findUnique.mockResolvedValue({ id: "real" });
  });

  it("returns paginated results with correct skip/take based on page and pageSize", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.count.mockResolvedValue(60);

    const { getSessionHistory } = await import("./session-history");
    await getSessionHistory("user-1", 3, "date", "desc", null);

    expect(mockPrisma.stitchSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 50, // (3-1) * 25
        take: 25,
      }),
    );
  });

  it("sorts by date descending by default", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.count.mockResolvedValue(0);

    const { getSessionHistory } = await import("./session-history");
    await getSessionHistory("user-1", 1, "date", "desc", null);

    const query = mockPrisma.stitchSession.findMany.mock.calls[0][0];
    expect(query.orderBy[0]).toEqual({ date: "desc" });
  });

  it.each(["date", "stitches", "time"] as const)(
    "ends the %s order on the id, so tied sessions never repeat or vanish between pages",
    async (sort) => {
      mockPrisma.stitchSession.findMany.mockResolvedValue([]);
      mockPrisma.stitchSession.count.mockResolvedValue(60);

      const { getSessionHistory } = await import("./session-history");
      await getSessionHistory("user-1", 1, sort, "desc", null);

      const query = mockPrisma.stitchSession.findMany.mock.calls[0][0];
      expect(query.orderBy.at(-1)).toEqual({ id: "desc" });
    },
  );

  it.each([
    { dir: "desc", nulls: "last" },
    { dir: "asc", nulls: "first" },
  ] as const)(
    "treats a session with no time as the shortest when sorting $dir",
    async ({ dir, nulls }) => {
      mockPrisma.stitchSession.findMany.mockResolvedValue([]);
      mockPrisma.stitchSession.count.mockResolvedValue(60);

      const { getSessionHistory } = await import("./session-history");
      await getSessionHistory("user-1", 1, "time", dir, null);

      const query = mockPrisma.stitchSession.findMany.mock.calls[0][0];
      expect(query.orderBy[0]).toEqual({ timeSpentMinutes: { sort: dir, nulls } });
    },
  );

  it("says how many pages there are when asked for one past the end, and caches nothing", async () => {
    mockPrisma.stitchSession.count.mockResolvedValue(51);

    const { getSessionHistory } = await import("./session-history");
    const result = await getSessionHistory("user-1", 4, "date", "desc", null);

    expect(result).toEqual({ sessions: [], total: 51, page: 4, pageSize: 25, totalPages: 3 });
    expect(cacheKeys).toEqual([]);
    expect(mockPrisma.stitchSession.findMany).not.toHaveBeenCalled();
  });

  it("reads the last page, and keeps one cache entry for every number below 1", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.count.mockResolvedValue(51);

    const { getSessionHistory } = await import("./session-history");
    await getSessionHistory("user-1", 3, "date", "desc", null);
    await getSessionHistory("user-1", 0, "date", "desc", null);
    await getSessionHistory("user-1", -7, "date", "desc", null);

    expect(cacheKeys).toEqual([
      ["stats-sessions-user-1-3-date-desc-all"],
      ["stats-sessions-user-1-1-date-desc-all"],
      ["stats-sessions-user-1-1-date-desc-all"],
    ]);
  });

  it("filters by projectId when provided (and not 'all')", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.count.mockResolvedValue(0);

    const { getSessionHistory } = await import("./session-history");
    await getSessionHistory("user-1", 1, "date", "desc", "proj-123");

    expect(mockPrisma.stitchSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          project: { userId: "user-1" },
          projectId: "proj-123",
        }),
      }),
    );
  });

  it("returns correct totalPages (Math.ceil(total / pageSize))", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.count.mockResolvedValue(51);

    const { getSessionHistory } = await import("./session-history");
    const result = await getSessionHistory("user-1", 1, "date", "desc", null);

    expect(result.totalPages).toBe(3); // Math.ceil(51/25) = 3
    expect(result.total).toBe(51);
  });

  it("maps session data to SessionHistoryItem shape including hasPhoto boolean", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([
      {
        id: "s1",
        date: new Date("2026-05-10T14:00:00Z"),
        stitchCount: 150,
        timeSpentMinutes: 45,
        photoKey: "photos/session-1.webp",
        project: { id: "p1", chartId: "c1", chart: { name: "Project A" } },
      },
      {
        id: "s2",
        date: new Date("2026-05-11T14:00:00Z"),
        stitchCount: 200,
        timeSpentMinutes: null,
        photoKey: null,
        project: { id: "p2", chartId: "c2", chart: { name: "Project B" } },
      },
    ]);
    mockPrisma.stitchSession.count.mockResolvedValue(2);

    const { getSessionHistory } = await import("./session-history");
    const result = await getSessionHistory("user-1", 1, "date", "desc", null);

    expect(result.sessions).toHaveLength(2);
    expect(result.sessions[0]).toEqual({
      id: "s1",
      date: "2026-05-10",
      projectId: "p1",
      chartId: "c1",
      projectName: "Project A",
      stitchCount: 150,
      timeSpentMinutes: 45,
      hasPhoto: true,
    });
    expect(result.sessions[1]).toEqual({
      id: "s2",
      date: "2026-05-11",
      projectId: "p2",
      chartId: "c2",
      projectName: "Project B",
      stitchCount: 200,
      timeSpentMinutes: null,
      hasPhoto: false,
    });
  });

  it("cache key includes userId, page, sort, dir, and projectId", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.count.mockResolvedValue(60);

    const { getSessionHistory } = await import("./session-history");

    // Call with different params to verify the function accepts all params
    await getSessionHistory("user-1", 2, "stitches", "asc", "proj-5");

    // Verify userId filter in where clause
    expect(mockPrisma.stitchSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          project: { userId: "user-1" },
        }),
      }),
    );
    expect(cacheKeys).toEqual([["stats-sessions-user-1-2-stitches-asc-proj-5"]]);
  });

  it("answers an address naming no project of hers with an empty page, and caches nothing", async () => {
    mockPrisma.project.findUnique.mockResolvedValue(null);

    const { getSessionHistory } = await import("./session-history");
    const result = await getSessionHistory("user-1", 1, "date", "desc", "made-up");

    expect(result).toEqual({ sessions: [], total: 0, page: 1, pageSize: 25, totalPages: 0 });
    expect(mockPrisma.project.findUnique).toHaveBeenCalledWith({
      where: { id: "made-up", userId: "user-1" },
      select: { id: true },
    });
    expect(cacheKeys).toEqual([]);
    expect(mockPrisma.stitchSession.findMany).not.toHaveBeenCalled();
  });

  it("looks no project up when none is chosen, and keeps one cache entry for it", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.count.mockResolvedValue(0);

    const { getSessionHistory } = await import("./session-history");
    await getSessionHistory("user-1", 1, "date", "desc", null);
    await getSessionHistory("user-1", 1, "date", "desc", "all");

    expect(mockPrisma.project.findUnique).not.toHaveBeenCalled();
    expect(cacheKeys).toEqual([
      ["stats-sessions-user-1-1-date-desc-all"],
      ["stats-sessions-user-1-1-date-desc-all"],
    ]);
  });
});

describe("getSessionHistory — calendar-date convention", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reports the stored calendar date, not the previous local day", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([
      {
        id: "s1",
        date: new Date("2026-08-17T00:00:00.000Z"),
        stitchCount: 100,
        timeSpentMinutes: 60,
        photoKey: null,
        project: { id: "p1", chartId: "c1", chart: { name: "Project A" } },
      },
    ]);
    mockPrisma.stitchSession.count.mockResolvedValue(1);

    const { getSessionHistory } = await import("./session-history");
    const result = await getSessionHistory("user-1", 1, "date", "desc", null);

    expect(result.sessions[0].date).toBe("2026-08-17");
  });

  it("is unaffected by daylight-saving transitions", async () => {
    mockPrisma.stitchSession.findMany.mockResolvedValue([
      {
        id: "s1",
        date: new Date("2026-03-08T00:00:00.000Z"),
        stitchCount: 100,
        timeSpentMinutes: 60,
        photoKey: null,
        project: { id: "p1", chartId: "c1", chart: { name: "Project A" } },
      },
    ]);
    mockPrisma.stitchSession.count.mockResolvedValue(1);

    const { getSessionHistory } = await import("./session-history");
    const result = await getSessionHistory("user-1", 1, "date", "desc", null);

    expect(result.sessions[0].date).toBe("2026-03-08");
  });
});
