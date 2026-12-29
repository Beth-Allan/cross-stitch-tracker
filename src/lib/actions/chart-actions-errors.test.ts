import { describe, expect, it, vi, beforeEach } from "vitest";
import { TOP_UP_SELECT } from "@/lib/queries/part-top-ups";
import type { ChartFormInput } from "@/lib/validations/chart";
import {
  createMockPrisma,
  createMockProjectForNeeds,
  createNeedsReworkTx,
  expectReworkAfter,
  mockTransaction,
  assertFailure,
  unvalidatedPayload,
} from "@/__tests__/mocks";

// Mock auth to return authenticated session
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

const validFormData: ChartFormInput = {
  chart: {
    name: "Test Chart",
    designerId: null,
    coverImageUrl: null,
    coverThumbnailUrl: null,
    stitchCount: 5000,
    stitchCountApproximate: false,
    stitchesWide: 100,
    stitchesHigh: 50,
    genreIds: [],
    isPaperChart: false,
    isFormalKit: false,
    isSAL: false,
    kitColorCount: null,
    notes: null,
  },
  project: {
    status: "UNSTARTED",
    storageLocationId: null,
    stitchingAppId: null,
    needsOnionSkinning: false,
    startDate: null,
    finishDate: null,
    ffoDate: null,
    wantToStartNext: false,
    preferredStartSeason: null,
    startingStitches: 0,
  },
};

describe("chart-actions authenticated error paths", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Support interactive transactions (function arg) and batch transactions (array arg)
    mockPrisma.$transaction.mockImplementation(async (fnOrArray: unknown) => {
      if (typeof fnOrArray === "function")
        return (fnOrArray as (tx: typeof mockPrisma) => unknown)(mockPrisma);
      return fnOrArray;
    });
  });

  it("createChart returns error on Zod validation failure (empty object)", async () => {
    const { createChart } = await import("./chart-actions");
    const result = await createChart(unvalidatedPayload({}));

    assertFailure(result);
    expect(result.error).not.toBe("Failed to create chart");
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("createChart returns error on DB failure", async () => {
    const { createChart } = await import("./chart-actions");
    mockPrisma.chart.create.mockRejectedValueOnce(new Error("DB connection lost"));

    const result = await createChart(validFormData);

    expect(result).toEqual({ success: false, error: "Failed to create chart" });
  });

  it("updateChart returns error on Zod validation failure", async () => {
    const { updateChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });

    const result = await updateChart("chart-1", {
      ...validFormData,
      chart: { ...validFormData.chart, name: "   " },
    });

    expect(result).toEqual({ success: false, error: "Chart name is required" });
    expect(mockPrisma.chart.update).not.toHaveBeenCalled();
  });

  it("updateChart returns error on DB failure", async () => {
    const { updateChart } = await import("./chart-actions");
    // Ownership check must pass before the update is attempted
    mockPrisma.chart.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
    mockPrisma.chart.update.mockRejectedValueOnce(new Error("DB connection lost"));

    const result = await updateChart("chart-1", validFormData);

    expect(result).toEqual({ success: false, error: "Failed to update chart" });
  });

  it("updateChart returns not found for unowned chart", async () => {
    const { updateChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({ project: { userId: "other-user" } });

    const result = await updateChart("chart-1", validFormData);

    expect(result).toEqual({ success: false, error: "Chart not found" });
  });

  it("deleteChart returns error on DB failure", async () => {
    const { deleteChart } = await import("./chart-actions");
    // Ownership check must pass before the delete is attempted
    mockPrisma.chart.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
    mockPrisma.chart.delete.mockRejectedValueOnce(new Error("DB connection lost"));

    const result = await deleteChart("chart-1");

    expect(result).toEqual({ success: false, error: "Failed to delete chart" });
  });

  it("deleteChart returns not found for unowned chart", async () => {
    const { deleteChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({ project: { userId: "other-user" } });

    const result = await deleteChart("chart-1");

    expect(result).toEqual({ success: false, error: "Chart not found" });
  });

  it("updateChartStatus returns error for invalid status string", async () => {
    const { updateChartStatus } = await import("./chart-actions");
    const result = await updateChartStatus("chart-1", "INVALID_STATUS");

    expect(result).toEqual({ success: false, error: "Invalid status value" });
  });

  it("updateChartStatus returns not found for unowned chart", async () => {
    const { updateChartStatus } = await import("./chart-actions");
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });

    const result = await updateChartStatus("chart-1", "IN_PROGRESS");

    expect(result).toEqual({ success: false, error: "Chart not found" });
    expect(mockPrisma.project.update).not.toHaveBeenCalled();
  });

  it("getChart returns nothing for a chart another user owns", async () => {
    const { getChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      id: "chart-1",
      project: { userId: "other-user" },
    });

    await expect(getChart("chart-1")).resolves.toBeNull();
  });

  it("getCharts asks only for the signed-in user's charts", async () => {
    const { getCharts } = await import("./chart-actions");
    mockPrisma.chart.findMany.mockResolvedValueOnce([]);

    await getCharts();

    expect(mockPrisma.chart.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { project: { userId: "user-1" } } }),
    );
  });

  it("updateChartStatus returns error on DB failure", async () => {
    const { updateChartStatus } = await import("./chart-actions");
    // Ownership check must pass before the update is attempted
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockRejectedValueOnce(new Error("DB connection lost"));

    const result = await updateChartStatus("chart-1", "IN_PROGRESS");

    expect(result).toEqual({ success: false, error: "Failed to update chart status" });
  });

  it("getChart asks for a project's parts in their own order", async () => {
    const { getChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce(null);
    await getChart("chart-1");

    const { include } = mockPrisma.chart.findUnique.mock.lastCall![0];
    expect(include.project.include.parts.orderBy[0]).toEqual({ sortOrder: "asc" });
  });

  it("getChart throws on DB error (handled by error boundary)", async () => {
    const { getChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockRejectedValueOnce(new Error("DB connection lost"));

    await expect(getChart("chart-1")).rejects.toThrow("DB connection lost");
  });

  it("getCharts throws on DB error (handled by error boundary)", async () => {
    const { getCharts } = await import("./chart-actions");
    mockPrisma.chart.findMany.mockRejectedValueOnce(new Error("DB connection lost"));

    await expect(getCharts()).rejects.toThrow("DB connection lost");
  });
});

describe("createChart happy path", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fnOrArray: unknown) => {
      if (typeof fnOrArray === "function")
        return (fnOrArray as (tx: typeof mockPrisma) => unknown)(mockPrisma);
      return fnOrArray;
    });
  });

  it("creates a chart with correct shape including userId on nested project", async () => {
    const { createChart } = await import("./chart-actions");
    mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-1", project: { id: "proj-1" } });

    const result = await createChart(validFormData);

    expect(result).toEqual({ success: true, chartId: "new-chart-1" });
    expect(mockPrisma.chart.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: "Test Chart",
          stitchCount: 5000,
          stitchCountApproximate: false,
          project: {
            create: expect.objectContaining({
              userId: "user-1",
              status: "UNSTARTED",
            }),
          },
        }),
      }),
    );
  });

  it("createChart stores no stitch count when only the dimensions are given (D-82)", async () => {
    const { createChart } = await import("./chart-actions");
    mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-2", project: { id: "proj-2" } });

    const autoCalcData = {
      ...validFormData,
      chart: { ...validFormData.chart, stitchCount: 0, stitchesWide: 100, stitchesHigh: 150 },
    };
    const result = await createChart(autoCalcData);

    expect(result.success).toBe(true);
    expect(mockPrisma.chart.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stitchCount: 0,
          stitchCountApproximate: false,
          stitchesWide: 100,
          stitchesHigh: 150,
        }),
      }),
    );
  });

  it("uses explicit stitchCount without auto-calculating", async () => {
    const { createChart } = await import("./chart-actions");
    mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-3", project: { id: "proj-3" } });

    const result = await createChart(validFormData);

    expect(result.success).toBe(true);
    expect(mockPrisma.chart.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stitchCount: 5000,
          stitchCountApproximate: false,
        }),
      }),
    );
  });
});

describe("createChart fabric ownership", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fnOrArray: unknown) => {
      if (typeof fnOrArray === "function")
        return (fnOrArray as (tx: typeof mockPrisma) => unknown)(mockPrisma);
      return fnOrArray;
    });
  });

  it("rejects fabric belonging to another user", async () => {
    const { createChart } = await import("./chart-actions");
    mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-1", project: { id: "proj-1" } });
    // Fabric is linked to another user's project
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({
      linkedProject: { userId: "other-user" },
    });

    const formData = {
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-stolen" },
    };
    const result = await createChart(formData);

    expect(result).toEqual({ success: false, error: "Failed to create chart" });
  });

  it("refuses a fabric already on another of her projects, saying so", async () => {
    const { createChart } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");
    mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-1", project: { id: "proj-1" } });
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({
      linkedProjectId: "proj-other",
      linkedProject: { userId: "user-1" },
    });

    const result = await createChart({
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-taken" },
    });

    expect(result).toEqual({
      success: false,
      error: "Fabric is already assigned to another project",
    });
    expect(mockPrisma.fabric.update).not.toHaveBeenCalled();
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });
});

describe("updateChart stitch count (D-82)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fn: unknown) =>
      (fn as (tx: typeof mockPrisma) => unknown)(mockPrisma),
    );
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
    mockPrisma.chart.update.mockResolvedValueOnce({ id: "chart-1" });
  });

  it("stores no stitch count when only the dimensions are given", async () => {
    const { updateChart } = await import("./chart-actions");
    const result = await updateChart("chart-1", {
      ...validFormData,
      chart: {
        ...validFormData.chart,
        stitchCount: 0,
        stitchCountApproximate: true,
        stitchesWide: 100,
        stitchesHigh: 150,
      },
    });

    expect(result.success).toBe(true);
    expect(mockPrisma.chart.update.mock.calls[0][0].data).toMatchObject({
      stitchCount: 0,
      stitchCountApproximate: false,
      stitchesWide: 100,
      stitchesHigh: 150,
    });
  });

  it("keeps an exact count that equals width × height exact", async () => {
    const { updateChart } = await import("./chart-actions");
    const result = await updateChart("chart-1", {
      ...validFormData,
      chart: {
        ...validFormData.chart,
        stitchCount: 15000,
        stitchCountApproximate: false,
        stitchesWide: 100,
        stitchesHigh: 150,
      },
    });

    expect(result.success).toBe(true);
    expect(mockPrisma.chart.update.mock.calls[0][0].data).toMatchObject({
      stitchCount: 15000,
      stitchCountApproximate: false,
    });
  });
});

describe("updateChart fabric link/unlink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fnOrArray: unknown) => {
      if (typeof fnOrArray === "function")
        return (fnOrArray as (tx: typeof mockPrisma) => unknown)(mockPrisma);
      return fnOrArray;
    });
  });

  function mockChartWithProject() {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.chart.update.mockResolvedValueOnce({ id: "chart-1" });
  }

  it("reworks the project's calculated needs when a fabric is linked", async () => {
    const { updateChart } = await import("./chart-actions");
    mockChartWithProject();
    mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({ linkedProject: null });
    mockPrisma.fabric.update.mockResolvedValueOnce({});
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({ fabric: { count: 18 } }),
    );
    mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });

    const { revalidatePath } = await import("next/cache");
    const result = await updateChart("chart-1", {
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-new" },
    });

    expect(result.success).toBe(true);
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 10 },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/shopping");
  });

  it("links the fabric first, then reworks inside the same transaction", async () => {
    const { updateChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    const tx = createNeedsReworkTx(createMockProjectForNeeds({ fabric: { count: 18 } }));
    const fabric = {
      findUnique: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ linkedProject: null }),
      update: vi.fn().mockResolvedValue({}),
    };
    const chart = { update: vi.fn().mockResolvedValue({ id: "chart-1" }) };
    mockTransaction(mockPrisma, {
      ...tx,
      project: { ...tx.project, update: mockPrisma.project.update },
      stitchSession: mockPrisma.stitchSession,
      $queryRaw: mockPrisma.$queryRaw,
      fabric,
      chart,
    });

    await updateChart("chart-1", {
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-new" },
    });

    expectReworkAfter(fabric.update, tx);
  });

  it("reworks the project's calculated needs when the fabric is taken off", async () => {
    const { updateChart } = await import("./chart-actions");
    mockChartWithProject();
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({ id: "fabric-old" });
    mockPrisma.fabric.update.mockResolvedValueOnce({});
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({
        projectThreads: [
          { ...createMockProjectForNeeds().projectThreads[0], quantityRequired: 10 },
        ],
      }),
    );
    mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });

    await updateChart("chart-1", {
      ...validFormData,
      project: { ...validFormData.project, fabricId: null },
    });

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 13 },
    });
  });

  it("reworks the needs when the form sends a setting", async () => {
    const { updateChart } = await import("./chart-actions");
    mockChartWithProject();
    mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({ wastePercent: 0 }),
    );
    mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });

    await updateChart("chart-1", {
      ...validFormData,
      project: { ...validFormData.project, wastePercent: 0 },
    });

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 11 },
    });
  });

  it("leaves the needs alone on a save that changes neither fabric nor settings", async () => {
    const { updateChart } = await import("./chart-actions");
    mockChartWithProject();
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({ id: "fabric-kept" });

    await updateChart("chart-1", {
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-kept" },
    });

    expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
    // The rework reads the project too; the one read here is the progress total's.
    expect(mockPrisma.project.findUnique.mock.calls).toEqual([
      [{ where: { id: "proj-1" }, select: TOP_UP_SELECT }],
    ]);
  });

  it("links a new fabric when no previous fabric exists", async () => {
    const { updateChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.chart.update.mockResolvedValueOnce({ id: "chart-1" });
    // No current fabric linked
    mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
    // Ownership check for new fabric — unlinked fabric (no linkedProject)
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({ linkedProject: null });
    mockPrisma.fabric.update.mockResolvedValueOnce({});

    const formData = {
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-new" },
    };
    const result = await updateChart("chart-1", formData);

    expect(result.success).toBe(true);
    // Should link the new fabric
    expect(mockPrisma.fabric.update).toHaveBeenCalledWith({
      where: { id: "fabric-new" },
      data: { linkedProjectId: "proj-1" },
    });
  });

  it("swaps fabric A for fabric B (unlinks A, links B)", async () => {
    const { updateChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.chart.update.mockResolvedValueOnce({ id: "chart-1" });
    // Current fabric is A
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({
      id: "fabric-A",
      linkedProjectId: "proj-1",
    });
    // Ownership check for new fabric B — unlinked
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({ linkedProject: null });
    mockPrisma.fabric.update.mockResolvedValue({});

    const formData = {
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-B" },
    };
    const result = await updateChart("chart-1", formData);

    expect(result.success).toBe(true);
    // Should unlink A then link B
    const fabricUpdateCalls = mockPrisma.fabric.update.mock.calls;
    expect(fabricUpdateCalls[0][0]).toEqual({
      where: { id: "fabric-A" },
      data: { linkedProjectId: null },
    });
    expect(fabricUpdateCalls[1][0]).toEqual({
      where: { id: "fabric-B" },
      data: { linkedProjectId: "proj-1" },
    });
  });

  it("removes the fabric link when the save sends no fabric (null)", async () => {
    const { updateChart } = await import("./chart-actions");
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.chart.update.mockResolvedValueOnce({ id: "chart-1" });
    // Current fabric linked
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({
      id: "fabric-old",
      linkedProjectId: "proj-1",
    });
    mockPrisma.fabric.update.mockResolvedValueOnce({});

    const result = await updateChart("chart-1", {
      ...validFormData,
      project: { ...validFormData.project, fabricId: null },
    });

    expect(result.success).toBe(true);
    // Should unlink old fabric
    expect(mockPrisma.fabric.update).toHaveBeenCalledWith({
      where: { id: "fabric-old" },
      data: { linkedProjectId: null },
    });
    // Should NOT link a new fabric (only 1 fabric.update call)
    expect(mockPrisma.fabric.update).toHaveBeenCalledTimes(1);
  });

  it("keeps the fabric link, and the needs, when the save leaves the fabric out", async () => {
    const { updateChart } = await import("./chart-actions");
    mockChartWithProject();
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({
      id: "fabric-linked-since",
      linkedProjectId: "proj-1",
    });

    const result = await updateChart("chart-1", validFormData);

    expect(result.success).toBe(true);
    expect(mockPrisma.fabric.update).not.toHaveBeenCalled();
    expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
  });

  it("refuses a fabric on another of her projects rather than moving it, saying so", async () => {
    const { updateChart } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");
    mockChartWithProject();
    mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
    mockPrisma.fabric.findUnique.mockResolvedValueOnce({
      linkedProjectId: "proj-other",
      linkedProject: { userId: "user-1" },
    });

    const result = await updateChart("chart-1", {
      ...validFormData,
      project: { ...validFormData.project, fabricId: "fabric-moved-away" },
    });

    expect(result).toEqual({
      success: false,
      error: "Fabric is already assigned to another project",
    });
    expect(mockPrisma.fabric.update).not.toHaveBeenCalled();
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });
});
