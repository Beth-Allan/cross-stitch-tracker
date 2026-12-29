import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ChartFormInput } from "@/lib/validations/chart";
import {
  createMockPrisma,
  assertSuccess,
  assertFailure,
  unvalidatedPayload,
  createMockProjectForNeeds,
} from "@/__tests__/mocks";

// Mock auth to return null (unauthenticated)
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue(null),
}));

// Mock prisma to prevent actual DB calls
const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

// Mock next/cache to prevent server-only errors in test
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

describe("chart-actions auth guard", () => {
  it("createChart throws Unauthorized when no session", async () => {
    const { createChart } = await import("./chart-actions");
    await expect(createChart(unvalidatedPayload({}))).rejects.toThrow("Unauthorized");
  });

  it("updateChart throws Unauthorized when no session", async () => {
    const { updateChart } = await import("./chart-actions");
    await expect(updateChart("some-id", unvalidatedPayload({}))).rejects.toThrow("Unauthorized");
  });

  it("deleteChart throws Unauthorized when no session", async () => {
    const { deleteChart } = await import("./chart-actions");
    await expect(deleteChart("some-id")).rejects.toThrow("Unauthorized");
  });

  it("updateChartStatus throws Unauthorized when no session", async () => {
    const { updateChartStatus } = await import("./chart-actions");
    await expect(updateChartStatus("some-id", "IN_PROGRESS")).rejects.toThrow("Unauthorized");
  });

  it("setWantToStartNext throws Unauthorized when no session", async () => {
    const { setWantToStartNext } = await import("./chart-actions");
    await expect(setWantToStartNext("some-id", true)).rejects.toThrow("Unauthorized");
  });

  it("getChart throws Unauthorized when no session", async () => {
    const { getChart } = await import("./chart-actions");
    await expect(getChart("some-id")).rejects.toThrow("Unauthorized");
  });

  it("getCharts throws Unauthorized when no session", async () => {
    const { getCharts } = await import("./chart-actions");
    await expect(getCharts()).rejects.toThrow("Unauthorized");
  });

  it("createChartWithSupplies throws Unauthorized when no session", async () => {
    const { createChartWithSupplies } = await import("./chart-actions");
    await expect(
      createChartWithSupplies(unvalidatedPayload({}), unvalidatedPayload({})),
    ).rejects.toThrow("Unauthorized");
  });
});

const validChartInput: ChartFormInput = {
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
    fabricId: null,
    needsOnionSkinning: false,
    startDate: null,
    finishDate: null,
    ffoDate: null,
    wantToStartNext: false,
    preferredStartSeason: null,
    startingStitches: 0,
  },
};

describe("createChartWithSupplies", () => {
  beforeEach(async () => {
    // Reset all mocks (clears implementations + call counts) to prevent leaking
    vi.resetAllMocks();
    // Set auth to return a valid user for all tests in this describe block
    const auth = await import("@/lib/auth");
    (auth.auth as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: "user-1", email: "test@test.com" },
    });
  });

  it("with empty supplies creates chart without supply inserts", async () => {
    const createdChart = {
      id: "chart-new",
      project: { id: "proj-new" },
      designer: null,
      genres: [],
    };
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce(createdChart);
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(validChartInput, {
      threads: [],
      beads: [],
      specialty: [],
    });

    assertSuccess(result);
    expect(result.chartId).toBe("chart-new");
  });

  it("with thread supplies calls createMany with correct data shape", async () => {
    const createdChart = {
      id: "chart-new",
      project: { id: "proj-new" },
      designer: null,
      genres: [],
    };
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce(createdChart);
        mockPrisma.projectThread.createMany.mockResolvedValueOnce({ count: 1 });
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(validChartInput, {
      threads: [{ supplyId: "thread-1", stitchCount: 500, need: 2, isNeedOverridden: false }],
      beads: [],
      specialty: [],
    });

    expect(result.success).toBe(true);
    expect(mockPrisma.projectThread.createMany).toHaveBeenCalledWith({
      data: [
        {
          projectId: "proj-new",
          threadId: "thread-1",
          stitchCount: 500,
          quantityRequired: 2,
          quantityAcquired: 0,
          isNeedOverridden: false,
        },
      ],
      skipDuplicates: true,
    });
  });

  it("saves a thread's unknown need as null, never 1", async () => {
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce({
          id: "chart-new",
          project: { id: "proj-new" },
          designer: null,
          genres: [],
        });
        mockPrisma.projectThread.createMany.mockResolvedValueOnce({ count: 1 });
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(validChartInput, {
      threads: [
        { supplyId: "kreinik-002", stitchCount: 5000, need: null, isNeedOverridden: false },
      ],
    });

    expect(result.success).toBe(true);
    expect(mockPrisma.projectThread.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ threadId: "kreinik-002", quantityRequired: null })],
      skipDuplicates: true,
    });
  });

  it("with mixed supplies creates all three junction types", async () => {
    const createdChart = {
      id: "chart-new",
      project: { id: "proj-new" },
      designer: null,
      genres: [],
    };
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce(createdChart);
        mockPrisma.projectThread.createMany.mockResolvedValueOnce({ count: 1 });
        mockPrisma.projectBead.createMany.mockResolvedValueOnce({ count: 1 });
        mockPrisma.projectSpecialty.createMany.mockResolvedValueOnce({ count: 1 });
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(validChartInput, {
      threads: [{ supplyId: "t1", stitchCount: 500, need: 2, isNeedOverridden: false }],
      beads: [{ supplyId: "b1", need: 1 }],
      specialty: [{ supplyId: "s1", need: 1 }],
    });

    expect(result.success).toBe(true);
    expect(mockPrisma.projectThread.createMany).toHaveBeenCalled();
    expect(mockPrisma.projectBead.createMany).toHaveBeenCalled();
    expect(mockPrisma.projectSpecialty.createMany).toHaveBeenCalled();
  });

  it("saves how many she already has of each thread, bead and specialty item", async () => {
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce({
          id: "chart-new",
          project: { id: "proj-new" },
          designer: null,
          genres: [],
        });
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(validChartInput, {
      threads: [
        { supplyId: "dmc-223", stitchCount: 0, need: 1, have: 1, isNeedOverridden: false },
        { supplyId: "dmc-647", stitchCount: 0, need: 1, have: 0, isNeedOverridden: false },
      ],
      beads: [{ supplyId: "b1", need: 4, have: 3 }],
      specialty: [{ supplyId: "s1", need: 1, have: 2 }],
    });

    assertSuccess(result);
    expect(mockPrisma.projectThread.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({ threadId: "dmc-223", quantityAcquired: 1 }),
          expect.objectContaining({ threadId: "dmc-647", quantityAcquired: 0 }),
        ],
      }),
    );
    expect(mockPrisma.projectBead.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [expect.objectContaining({ beadId: "b1", quantityAcquired: 3 })],
      }),
    );
    expect(mockPrisma.projectSpecialty.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [expect.objectContaining({ specialtyItemId: "s1", quantityAcquired: 2 })],
      }),
    );
  });

  it("returns chartId on success", async () => {
    const createdChart = {
      id: "chart-abc",
      project: { id: "proj-abc" },
      designer: null,
      genres: [],
    };
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce(createdChart);
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(validChartInput, {});

    assertSuccess(result);
    expect(result.chartId).toBe("chart-abc");
  });

  it("returns error on ZodError (invalid form data)", async () => {
    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies({ chart: { name: "" }, project: {} }, {});

    expect(result).toEqual({ success: false, error: "Chart name is required" });
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });
});

describe("seriesId flow-through", () => {
  const validChartInput: ChartFormInput = {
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
      status: "UNSTARTED" as const,
      storageLocationId: null,
      stitchingAppId: null,
      fabricId: null,
      needsOnionSkinning: false,
      startDate: null,
      finishDate: null,
      ffoDate: null,
      wantToStartNext: false,
      preferredStartSeason: null,
      startingStitches: 0,
    },
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const auth = await import("@/lib/auth");
    (auth.auth as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: "user-1", email: "test@test.com" },
    });
  });

  it("includes seriesId in create payload when provided", async () => {
    const inputWithSeries = {
      ...validChartInput,
      chart: { ...validChartInput.chart, seriesId: "series-1" },
    };
    const createdChart = {
      id: "chart-new",
      project: { id: "proj-new" },
      designer: null,
      genres: [],
    };
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce(createdChart);
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(inputWithSeries, {});

    assertSuccess(result);
    expect(mockPrisma.chart.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ seriesId: "series-1" }),
      }),
    );
  });

  it("includes null seriesId in create payload when not provided", async () => {
    const createdChart = {
      id: "chart-new",
      project: { id: "proj-new" },
      designer: null,
      genres: [],
    };
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce(createdChart);
        return fn(mockPrisma);
      },
    );

    const { createChartWithSupplies } = await import("./chart-actions");
    const result = await createChartWithSupplies(validChartInput, {});

    assertSuccess(result);
    expect(mockPrisma.chart.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ seriesId: null }),
      }),
    );
  });

  it("includes seriesId in update payload when provided", async () => {
    const inputWithSeries = {
      ...validChartInput,
      chart: { ...validChartInput.chart, seriesId: "series-1" },
    };

    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.update.mockResolvedValueOnce({
          id: "chart-1",
          project: { id: "proj-1" },
        });
        mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
        return fn(mockPrisma);
      },
    );

    const { updateChart } = await import("./chart-actions");
    const result = await updateChart("chart-1", inputWithSeries);

    assertSuccess(result);
    expect(mockPrisma.chart.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ seriesId: "series-1" }),
      }),
    );
  });
});

describe("calculator settings", () => {
  const settings = { strandCount: 1, overCount: 2 as const, wastePercent: 10 };
  const inputWithSettings: ChartFormInput = {
    ...validChartInput,
    project: { ...validChartInput.project, ...settings },
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const auth = await import("@/lib/auth");
    (auth.auth as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: "user-1", email: "test@test.com" },
    });
  });

  function mockCreateTransaction() {
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce({
          id: "chart-new",
          project: { id: "proj-new" },
          designer: null,
          genres: [],
        });
        return fn(mockPrisma);
      },
    );
  }

  function mockUpdateTransaction() {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.update.mockResolvedValueOnce({ id: "chart-1", project: { id: "proj-1" } });
        mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
        return fn(mockPrisma);
      },
    );
  }

  function projectWrite(call: unknown, key: "create" | "update") {
    return (call as { data: { project: Record<string, Record<string, unknown>> } }).data.project[
      key
    ];
  }

  it("createChart saves the strand count, over-count and waste percent on the project", async () => {
    mockCreateTransaction();
    const { createChart } = await import("./chart-actions");

    const result = await createChart(inputWithSettings);

    assertSuccess(result);
    expect(projectWrite(mockPrisma.chart.create.mock.calls[0][0], "create")).toMatchObject(
      settings,
    );
  });

  it("createChartWithSupplies saves the strand count, over-count and waste percent on the project", async () => {
    mockCreateTransaction();
    const { createChartWithSupplies } = await import("./chart-actions");

    const result = await createChartWithSupplies(inputWithSettings, {});

    assertSuccess(result);
    expect(projectWrite(mockPrisma.chart.create.mock.calls[0][0], "create")).toMatchObject(
      settings,
    );
  });

  it("updateChart saves the strand count, over-count and waste percent when sent", async () => {
    mockUpdateTransaction();
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", inputWithSettings);

    assertSuccess(result);
    expect(projectWrite(mockPrisma.chart.update.mock.calls[0][0], "update")).toMatchObject(
      settings,
    );
  });

  it("createChartWithSupplies carries the creation flow's count into the new project", async () => {
    mockCreateTransaction();
    const { createChartWithSupplies } = await import("./chart-actions");

    const result = await createChartWithSupplies(
      { ...validChartInput, project: { ...validChartInput.project, plannedFabricCount: 18 } },
      {},
    );

    assertSuccess(result);
    expect(projectWrite(mockPrisma.chart.create.mock.calls[0][0], "create")).toMatchObject({
      plannedFabricCount: 18,
    });
  });

  it("updateChart saves the project's own count when sent, and reworks the needs at it", async () => {
    mockUpdateTransaction();
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({ plannedFabricCount: 18 }),
    );
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", {
      ...validChartInput,
      project: { ...validChartInput.project, plannedFabricCount: 18 },
    });

    assertSuccess(result);
    expect(projectWrite(mockPrisma.chart.update.mock.calls[0][0], "update")).toMatchObject({
      plannedFabricCount: 18,
    });
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 10 },
    });
  });

  it("updateChart leaves the saved settings alone when the form sends none", async () => {
    mockUpdateTransaction();
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", validChartInput);

    assertSuccess(result);
    const written = projectWrite(mockPrisma.chart.update.mock.calls[0][0], "update");
    expect(written.strandCount).toBeUndefined();
    expect(written.overCount).toBeUndefined();
    expect(written.wastePercent).toBeUndefined();
    expect(written.plannedFabricCount).toBeUndefined();
  });

  it("createChart saves the parts expected", async () => {
    mockCreateTransaction();
    const { createChart } = await import("./chart-actions");

    const result = await createChart({ ...validChartInput, project: { partsExpected: 12 } });

    assertSuccess(result);
    expect(projectWrite(mockPrisma.chart.create.mock.calls[0][0], "create")).toMatchObject({
      partsExpected: 12,
    });
  });

  it.each([
    { does: "changes", partsExpected: 13 },
    { does: "clears", partsExpected: null },
    { does: "keeps, when the form leaves it out,", partsExpected: undefined },
  ])("updateChart $does the parts expected", async ({ partsExpected }) => {
    mockUpdateTransaction();
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", {
      ...validChartInput,
      project: { ...validChartInput.project, partsExpected },
    });

    assertSuccess(result);
    const written = projectWrite(mockPrisma.chart.update.mock.calls[0][0], "update");
    expect(written.partsExpected).toBe(partsExpected);
  });

  it("updateChart writes the starting count, and works the progress total out again with it", async () => {
    mockUpdateTransaction();
    mockPrisma.stitchSession.aggregate.mockResolvedValueOnce({ _sum: { stitchCount: 200 } });
    mockPrisma.project.findUnique.mockResolvedValueOnce({ startingStitches: 500, parts: [] });
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", {
      ...validChartInput,
      project: { ...validChartInput.project, startingStitches: 500 },
    });

    assertSuccess(result);
    const written = projectWrite(mockPrisma.chart.update.mock.calls[0][0], "update");
    expect(written).toMatchObject({ startingStitches: 500 });
    expect(mockPrisma.project.update).toHaveBeenCalledWith({
      where: { id: "proj-1" },
      data: { stitchesCompleted: 700 },
    });
  });

  it("updateChart asks for nothing back but the id", async () => {
    mockUpdateTransaction();
    const { updateChart } = await import("./chart-actions");

    await updateChart("chart-1", validChartInput);

    const call = mockPrisma.chart.update.mock.calls[0][0];
    expect(call).not.toHaveProperty("include");
    expect(call.select).toEqual({ id: true });
  });

  it("createChart refuses an over-count that is not 1 or 2", async () => {
    const { createChart } = await import("./chart-actions");

    const result = await createChart(
      unvalidatedPayload({
        ...validChartInput,
        project: { ...validChartInput.project, overCount: 3 },
      }),
    );

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });
});

describe("project dates", () => {
  const inputWithDates: ChartFormInput = {
    ...validChartInput,
    project: {
      ...validChartInput.project,
      startDate: "2026-01-15",
      finishDate: "2026-03-08",
      ffoDate: "2026-11-01",
    },
  };
  const savedDates = {
    startDate: new Date("2026-01-15T00:00:00.000Z"),
    finishDate: new Date("2026-03-08T00:00:00.000Z"),
    ffoDate: new Date("2026-11-01T00:00:00.000Z"),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const auth = await import("@/lib/auth");
    (auth.auth as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: "user-1", email: "test@test.com" },
    });
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn(mockPrisma),
    );
  });

  it("createChart stores each project date as UTC midnight of that day", async () => {
    mockPrisma.chart.create.mockResolvedValueOnce({ id: "chart-new", project: { id: "proj-new" } });
    const { createChart } = await import("./chart-actions");

    const result = await createChart(inputWithDates);

    assertSuccess(result);
    expect(mockPrisma.chart.create.mock.calls[0][0].data.project.create).toMatchObject(savedDates);
  });

  it("updateChart stores each project date as UTC midnight of that day", async () => {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.chart.update.mockResolvedValueOnce({ id: "chart-1", project: { id: "proj-1" } });
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", inputWithDates);

    assertSuccess(result);
    expect(mockPrisma.chart.update.mock.calls[0][0].data.project.update).toMatchObject(savedDates);
  });

  it.each([
    ["startDate", "Start date"],
    ["finishDate", "Finish date"],
    ["ffoDate", "FFO date"],
  ] as const)(
    "createChart refuses a %s that carries a time, which would store the wrong day",
    async (field, box) => {
      const { createChart } = await import("./chart-actions");

      const result = await createChart({
        ...validChartInput,
        project: { ...validChartInput.project, [field]: "2026-08-19T23:30:00-06:00" },
      });

      assertFailure(result);
      expect(result.error).toBe(`${box} doesn't look right. Check the year.`);
      expect(mockPrisma.chart.create).not.toHaveBeenCalled();
    },
  );
});

describe("chart-actions cache invalidation", () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    const auth = await import("@/lib/auth");
    (auth.auth as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: "user-1", email: "test@test.com" },
    });
  });

  it("createChart calls revalidateTag('stats') after successful creation", async () => {
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce({
          id: "chart-new",
          project: { id: "proj-new" },
          designer: null,
          genres: [],
        });
        return fn(mockPrisma);
      },
    );
    const { createChart } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await createChart(validChartInput);

    assertSuccess(result);
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("createChartWithSupplies calls revalidateTag('stats') after successful creation", async () => {
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.create.mockResolvedValueOnce({
          id: "chart-new",
          project: { id: "proj-new" },
          designer: null,
          genres: [],
        });
        return fn(mockPrisma);
      },
    );
    const { createChartWithSupplies } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await createChartWithSupplies(validChartInput, {
      threads: [],
      beads: [],
      specialty: [],
    });

    assertSuccess(result);
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("updateChart calls revalidateTag('stats') after successful update", async () => {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", userId: "user-1" },
    });
    mockPrisma.$transaction.mockImplementationOnce(
      async (fn: (tx: unknown) => Promise<unknown>) => {
        mockPrisma.chart.update.mockResolvedValueOnce({
          id: "chart-1",
          project: { id: "proj-1" },
        });
        mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
        return fn(mockPrisma);
      },
    );
    const { updateChart } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await updateChart("chart-1", validChartInput);

    assertSuccess(result);
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("deleteChart calls revalidateTag('stats') after successful deletion", async () => {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      coverThumbnailUrl: null,
      files: [],
      project: { userId: "user-1", sessions: [], parts: [] },
    });
    mockPrisma.chart.delete.mockResolvedValueOnce({ id: "chart-1" });
    const { deleteChart } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await deleteChart("chart-1");

    assertSuccess(result);
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("updateChartStatus calls revalidateTag('stats') after successful status update", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockResolvedValueOnce({ id: "p1", status: "IN_PROGRESS" });
    const { updateChartStatus } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await updateChartStatus("chart-1", "IN_PROGRESS");

    assertSuccess(result);
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("updateProjectSettings calls revalidateTag('stats') after successful update", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.$transaction.mockImplementationOnce((fn: (tx: typeof mockPrisma) => unknown) =>
      fn(mockPrisma),
    );
    mockPrisma.project.update.mockResolvedValueOnce({ id: "p1", strandCount: 2 });
    const { updateProjectSettings } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await updateProjectSettings("chart-1", { strandCount: 2 });

    assertSuccess(result);
    expect(mockPrisma.project.update).toHaveBeenCalled();
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("deleteChart does not invalidate when the chart is not owned", async () => {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: null,
      coverThumbnailUrl: null,
      files: [],
      project: { userId: "someone-else", sessions: [], parts: [] },
    });
    const { deleteChart } = await import("./chart-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await deleteChart("chart-1");

    assertFailure(result);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });
});

describe("setWantToStartNext", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { auth } = await import("@/lib/auth");
    (auth as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ user: { id: "user-1" } });
  });

  it.each([true, false])("saves the star as %s and nothing else", async (want) => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockResolvedValueOnce({ id: "p1" });
    const { setWantToStartNext } = await import("./chart-actions");

    assertSuccess(await setWantToStartNext("chart-1", want));

    expect(mockPrisma.project.update).toHaveBeenCalledWith({
      where: { chartId: "chart-1" },
      data: { wantToStartNext: want },
    });
  });

  it("refreshes every page that shows the star", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockResolvedValueOnce({ id: "p1" });
    const { setWantToStartNext } = await import("./chart-actions");
    const { revalidatePath } = await import("next/cache");

    await setWantToStartNext("chart-1", true);

    const refreshed = vi.mocked(revalidatePath).mock.calls.map(([path]) => path);
    expect(refreshed.sort()).toEqual(["/", "/charts", "/charts/chart-1"]);
  });

  it.each([
    ["belongs to someone else", { userId: "someone-else" }],
    ["does not exist", null],
  ])("changes nothing when the chart %s", async (_case, project) => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(project);
    const { setWantToStartNext } = await import("./chart-actions");

    assertFailure(await setWantToStartNext("chart-1", true));

    expect(mockPrisma.project.update).not.toHaveBeenCalled();
  });

  it("refuses anything but true or false", async () => {
    const { setWantToStartNext } = await import("./chart-actions");

    assertFailure(await setWantToStartNext("chart-1", unvalidatedPayload("yes")));

    expect(mockPrisma.project.update).not.toHaveBeenCalled();
  });

  it("reports a failed save", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockRejectedValueOnce(new Error("database away"));
    const { setWantToStartNext } = await import("./chart-actions");

    assertFailure(await setWantToStartNext("chart-1", true));
  });
});

describe("setKitUpFirst", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { auth } = await import("@/lib/auth");
    (auth as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ user: { id: "user-1" } });
  });

  it.each([true, false])("saves the kit-up-first mark as %s and nothing else", async (want) => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockResolvedValueOnce({ id: "p1" });
    const { setKitUpFirst } = await import("./chart-actions");

    assertSuccess(await setKitUpFirst("chart-1", want));

    expect(mockPrisma.project.update).toHaveBeenCalledWith({
      where: { chartId: "chart-1" },
      data: { kitUpFirst: want },
    });
  });

  it("refreshes every page that shows the mark", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockResolvedValueOnce({ id: "p1" });
    const { setKitUpFirst } = await import("./chart-actions");
    const { revalidatePath } = await import("next/cache");

    await setKitUpFirst("chart-1", true);

    const refreshed = vi.mocked(revalidatePath).mock.calls.map(([path]) => path);
    expect(refreshed.sort()).toEqual(["/", "/charts", "/charts/chart-1", "/shopping"]);
  });

  it.each([
    ["belongs to someone else", { userId: "someone-else" }],
    ["does not exist", null],
  ])("changes nothing when the chart %s", async (_case, project) => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(project);
    const { setKitUpFirst } = await import("./chart-actions");

    assertFailure(await setKitUpFirst("chart-1", true));

    expect(mockPrisma.project.update).not.toHaveBeenCalled();
  });

  it("refuses anything but true or false", async () => {
    const { setKitUpFirst } = await import("./chart-actions");

    // By its reason: with no chart set up here, a value let through would fail as "Chart not found".
    expect(await setKitUpFirst("chart-1", unvalidatedPayload("yes"))).toEqual({
      success: false,
      error: "Invalid value",
    });

    expect(mockPrisma.project.update).not.toHaveBeenCalled();
  });

  it("reports a failed save", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    mockPrisma.project.update.mockRejectedValueOnce(new Error("database away"));
    const { setKitUpFirst } = await import("./chart-actions");

    assertFailure(await setKitUpFirst("chart-1", true));
  });
});
