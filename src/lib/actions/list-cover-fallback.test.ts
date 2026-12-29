import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockPrisma, assertSuccess, NO_PARTS } from "@/__tests__/mocks";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const COVER = "covers/unsaved/full.png";

/** A chart whose cover could not be shrunk: it names the full picture and no thumbnail. */
const chart = {
  id: "chart-1",
  name: "Autumn Sampler",
  coverImageUrl: COVER,
  coverThumbnailUrl: null,
  focalPointX: null,
  focalPointY: null,
  stitchCount: 5000,
  stitchesWide: 100,
  stitchesHigh: 50,
  dateAdded: new Date("2026-01-01T00:00:00.000Z"),
  designer: null,
  genres: [],
};

function projectRow(status: string) {
  return {
    id: "proj-1",
    chartId: "chart-1",
    userId: "user-1",
    status,
    stitchesCompleted: 500,
    startDate: null,
    finishDate: null,
    wantToStartNext: true,
    overCount: 1,
    plannedFabricCount: null,
    storageLocationId: null,
    storageLocation: null,
    fabric: null,
    projectThreads: [
      {
        id: "pt-1",
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        quantityRequired: 1,
        quantityAcquired: 0,
        thread,
      },
    ],
    projectBeads: [],
    projectSpecialty: [],
    ...NO_PARTS,
    _count: { projectThreads: 0, projectBeads: 0, projectSpecialty: 0 },
    chart,
  };
}

const thread = {
  colorCode: "310",
  colorName: "Black",
  hexColor: "#000000",
  brand: { name: "DMC" },
  line: { name: "" },
};

function mockRows(status: string) {
  mockPrisma.project.findMany.mockResolvedValue([projectRow(status)]);
  mockPrisma.chart.findMany.mockResolvedValue([{ ...chart, project: projectRow(status) }]);
}

/** The columns the first read of a chart through its project asked for. */
function chartColumnsRead() {
  const query = mockPrisma.project.findMany.mock.calls[0][0] as {
    include?: { chart: { select: object } };
    select?: { chart: { select: object } };
  };
  return (query.include ?? query.select)!.chart.select;
}

describe("a list shows the full cover of a chart with no thumbnail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.project.groupBy.mockResolvedValue([]);
    mockPrisma.project.findFirst.mockResolvedValue(null);
    mockPrisma.project.count.mockResolvedValue(0);
    mockPrisma.stitchSession.groupBy.mockResolvedValue([]);
    mockPrisma.chart.count.mockResolvedValue(1);
    mockPrisma.fabric.findMany.mockResolvedValue([]);
    mockPrisma.projectThread.groupBy.mockResolvedValue([]);
    mockPrisma.projectThread.findMany.mockResolvedValue([]);
    mockPrisma.projectBead.groupBy.mockResolvedValue([]);
    mockPrisma.projectSpecialty.groupBy.mockResolvedValue([]);
  });

  it("on the dashboard's Currently Stitching and Buried Treasures", async () => {
    mockRows("IN_PROGRESS");
    const { getMainDashboardData } = await import("./dashboard-actions");

    const data = await getMainDashboardData();

    expect(data.currentlyStitching.map((p) => p.coverThumbnailUrl)).toEqual([COVER]);
    expect(data.buriedTreasures.map((t) => t.coverThumbnailUrl)).toEqual([COVER]);
    expect(chartColumnsRead()).toHaveProperty("coverImageUrl", true);
  });

  it("on the dashboard's progress tab", async () => {
    mockRows("IN_PROGRESS");
    const { getProjectDashboardData } = await import("./project-dashboard-actions");

    const data = await getProjectDashboardData();

    const listed = data.progressBuckets.flatMap((bucket) => bucket.projects);
    expect(listed.map((p) => p.coverThumbnailUrl)).toEqual([COVER]);
    expect(chartColumnsRead()).toHaveProperty("coverImageUrl", true);
  });

  it("on the dashboard's finished tab", async () => {
    mockRows("FINISHED");
    const { getProjectDashboardData } = await import("./project-dashboard-actions");

    const data = await getProjectDashboardData();

    expect(data.finishedProjects.map((p) => p.coverThumbnailUrl)).toEqual([COVER]);
  });

  it("on What's Next", async () => {
    mockRows("UNSTARTED");
    const { getWhatsNextProjects } = await import("./pattern-dive-actions");

    const listed = await getWhatsNextProjects();

    expect(listed.map((p) => p.coverThumbnailUrl)).toEqual([COVER]);
  });

  it("on the fabric tab", async () => {
    mockRows("UNSTARTED");
    const { getFabricRequirements } = await import("./pattern-dive-actions");

    const rows = await getFabricRequirements();

    expect(rows.map((row) => row.coverThumbnailUrl)).toEqual([COVER]);
  });

  it("on the storage tab", async () => {
    mockRows("UNSTARTED");
    const { getStorageGroups } = await import("./pattern-dive-actions");

    const groups = await getStorageGroups();

    const items = groups.flatMap((group) => group.items);
    expect(items.map((item) => item.coverThumbnailUrl)).toEqual([COVER]);
    expect(chartColumnsRead()).toHaveProperty("coverImageUrl", true);
  });

  it("in the Log Session picker", async () => {
    mockRows("IN_PROGRESS");
    const { getActiveProjectsForPicker } = await import("./session-actions");

    const result = await getActiveProjectsForPicker();

    assertSuccess(result);
    expect(result.projects.map((p) => p.coverThumbnailUrl)).toEqual([COVER]);
    expect(chartColumnsRead()).toHaveProperty("coverImageUrl", true);
  });

  it("on the shopping list", async () => {
    mockRows("IN_PROGRESS");
    const { getShoppingCartData } = await import("./shopping-cart-actions");

    const data = await getShoppingCartData();

    expect(data.projects.map((p) => p.coverThumbnailUrl)).toEqual([COVER]);
    expect(chartColumnsRead()).toHaveProperty("coverImageUrl", true);
  });
});
