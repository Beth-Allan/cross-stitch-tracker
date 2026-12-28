import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockPrisma } from "@/__tests__/mocks";

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
}));

vi.mock("./timezone", () => ({
  getUserTimezone: () => "America/Edmonton",
}));

describe("getGenreInsights", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("returns empty array when no genres exist", async () => {
    mockPrisma.project.findMany.mockResolvedValue([]);

    const { getGenreInsights } = await import("./genre-insights");
    const result = await getGenreInsights("user-1", []);

    expect(result).toEqual([]);
  });

  it("ranks genres by the stitches done on their projects, whatever the size of the design", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        stitchesCompleted: 1500,
        chart: { stitchCount: 90000, genres: [{ id: "g1", name: "Samplers" }] },
      },
      {
        stitchesCompleted: 2000,
        chart: { stitchCount: 2000, genres: [{ id: "g2", name: "Animals" }] },
      },
      {
        stitchesCompleted: 3000,
        chart: {
          stitchCount: 10000,
          genres: [
            { id: "g1", name: "Samplers" },
            { id: "g2", name: "Animals" },
          ],
        },
      },
    ]);

    const { getGenreInsights } = await import("./genre-insights");
    const result = await getGenreInsights("user-1", []);

    expect(result).toEqual([
      { genreId: "g2", name: "Animals", projectCount: 2, totalStitches: 5000 },
      { genreId: "g1", name: "Samplers", projectCount: 2, totalStitches: 4500 },
    ]);
  });

  it("counts a project in full under each of its genres", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        stitchesCompleted: 1000,
        chart: {
          genres: [
            { id: "g1", name: "Samplers" },
            { id: "g2", name: "Holiday" },
          ],
        },
      },
    ]);

    const { getGenreInsights } = await import("./genre-insights");
    const result = await getGenreInsights("user-1", []);

    expect(result).toHaveLength(2);
    expect(result.map((genre) => genre.totalStitches)).toEqual([1000, 1000]);
    expect(result.map((genre) => genre.projectCount)).toEqual([1, 1]);
  });

  it("orders genres level on stitches by number of projects, then by name", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      {
        stitchesCompleted: 600,
        chart: {
          genres: [
            { id: "g1", name: "Samplers" },
            { id: "g2", name: "Holiday" },
          ],
        },
      },
      { stitchesCompleted: 400, chart: { genres: [{ id: "g3", name: "Winter" }] } },
      { stitchesCompleted: 200, chart: { genres: [{ id: "g3", name: "Winter" }] } },
    ]);

    const { getGenreInsights } = await import("./genre-insights");
    const result = await getGenreInsights("user-1", []);

    expect(result.map((genre) => genre.name)).toEqual(["Winter", "Holiday", "Samplers"]);
  });

  it("leaves out projects with no stitches done", async () => {
    mockPrisma.project.findMany.mockResolvedValue([]);

    const { getGenreInsights } = await import("./genre-insights");
    await getGenreInsights("user-1", []);

    const call = mockPrisma.project.findMany.mock.calls[0][0];
    expect(call.where.stitchesCompleted).toEqual({ gt: 0 });
  });

  it("respects limit parameter", async () => {
    mockPrisma.project.findMany.mockResolvedValue([
      { stitchesCompleted: 300, chart: { genres: [{ id: "g1", name: "A" }] } },
      { stitchesCompleted: 200, chart: { genres: [{ id: "g2", name: "B" }] } },
      { stitchesCompleted: 100, chart: { genres: [{ id: "g3", name: "C" }] } },
    ]);

    const { getGenreInsights } = await import("./genre-insights");
    const result = await getGenreInsights("user-1", [], 2);

    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("A");
    expect(result[1].name).toBe("B");
  });

  it("queries all projects when statusGroups is empty (no status filter)", async () => {
    mockPrisma.project.findMany.mockResolvedValue([]);

    const { getGenreInsights } = await import("./genre-insights");
    await getGenreInsights("user-1", []);

    const call = mockPrisma.project.findMany.mock.calls[0][0];
    expect(call.where).not.toHaveProperty("status");
    expect(call.select).not.toHaveProperty("sessions");
  });

  it("asks for only the stitches done and the genres, never whole rows", async () => {
    mockPrisma.project.findMany.mockResolvedValue([]);

    const { getGenreInsights } = await import("./genre-insights");
    await getGenreInsights("user-1", []);

    const call = mockPrisma.project.findMany.mock.calls[0][0];
    expect(call).not.toHaveProperty("include");
    expect(call.select).toEqual({
      stitchesCompleted: true,
      chart: { select: { genres: { select: { id: true, name: true } } } },
    });
  });

  it("filters by resolved statuses when statusGroups is provided", async () => {
    mockPrisma.project.findMany.mockResolvedValue([]);

    const { getGenreInsights } = await import("./genre-insights");
    await getGenreInsights("user-1", ["in-progress"]);

    const call = mockPrisma.project.findMany.mock.calls[0][0];
    expect(call.where.status).toEqual({
      in: ["KITTING", "KITTED", "IN_PROGRESS", "ON_HOLD"],
    });
  });
});
