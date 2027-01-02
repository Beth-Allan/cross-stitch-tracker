import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockPart, NO_PARTS } from "@/__tests__/mocks";
import type { ReactElement } from "react";
import type { FabricOption } from "@/components/features/supply-table";
import type { ProjectSessionStats, StitchSessionRow } from "@/types/session";
import type { CompletionEstimate, CompletionEstimateState } from "@/types/stats";

const mockRequireAuth = vi.fn();
const mockGetChart = vi.fn();
const mockGetPresignedImageUrls = vi.fn();
const mockGetProjectSupplies = vi.fn();
const mockGetUnassignedFabrics = vi.fn();
const mockGetSessionsForProject = vi.fn();
const mockGetProjectSessionStats = vi.fn();
const mockGetActiveProjectsForPicker = vi.fn();
const mockGetProjectCompletionEstimate = vi.fn();
const mockGetSharedProjects = vi.fn();
const mockGetSharedSupplyList = vi.fn();
const mockNotFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("@/lib/auth-guard", () => ({
  requireAuth: (...args: unknown[]) => mockRequireAuth(...args),
}));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: () => mockNotFound(),
}));
vi.mock("@/lib/actions/chart-actions", () => ({
  getChart: (...args: unknown[]) => mockGetChart(...args),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedImageUrls: (...args: unknown[]) => mockGetPresignedImageUrls(...args),
}));
vi.mock("@/lib/actions/supply-actions", () => ({
  getProjectSupplies: (...args: unknown[]) => mockGetProjectSupplies(...args),
}));
vi.mock("@/lib/actions/fabric-actions", () => ({
  getUnassignedFabrics: (...args: unknown[]) => mockGetUnassignedFabrics(...args),
}));
vi.mock("@/lib/actions/session-actions", () => ({
  getSessionsForProject: (...args: unknown[]) => mockGetSessionsForProject(...args),
  getProjectSessionStats: (...args: unknown[]) => mockGetProjectSessionStats(...args),
  getActiveProjectsForPicker: (...args: unknown[]) => mockGetActiveProjectsForPicker(...args),
}));
vi.mock("@/lib/queries/stats/completion-estimates", () => ({
  getProjectCompletionEstimate: (...args: unknown[]) => mockGetProjectCompletionEstimate(...args),
}));
vi.mock("@/lib/queries/shared-projects", () => ({
  getSharedProjects: (...args: unknown[]) => mockGetSharedProjects(...args),
}));
vi.mock("@/lib/queries/shared-supply-list", () => ({
  getSharedSupplyList: (...args: unknown[]) => mockGetSharedSupplyList(...args),
}));
vi.mock("@/components/features/charts/project-detail/project-detail-page", () => ({
  ProjectDetailPage: () => null,
}));

const session: StitchSessionRow = {
  id: "s-1",
  projectId: "proj-1",
  projectName: "Autumn Sampler",
  date: new Date("2026-08-17T00:00:00.000Z"),
  stitchCount: 250,
  timeSpentMinutes: 60,
  photoKey: null,
  createdAt: new Date("2026-08-17T00:00:00.000Z"),
  parts: [],
};

const stats: ProjectSessionStats = {
  totalStitches: 250,
  sessionsLogged: 1,
  avgPerSession: 250,
  activeSince: new Date("2026-08-01T00:00:00.000Z"),
};

async function renderDetailProps(): Promise<{
  sessions: StitchSessionRow[] | null;
  sessionStats: ProjectSessionStats | null;
  fabricOptions: FabricOption[] | null;
  completionEstimate: CompletionEstimateState;
}> {
  const { default: ChartDetailPage } = await import("./page");
  const tree = (await ChartDetailPage({
    params: Promise.resolve({ id: "chart-1" }),
  })) as ReactElement<{
    sessions: StitchSessionRow[] | null;
    sessionStats: ProjectSessionStats | null;
    fabricOptions: FabricOption[] | null;
    completionEstimate: CompletionEstimateState;
  }>;
  return tree.props;
}

describe("ChartDetailPage — honest failure states", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-1" });
    mockGetChart.mockResolvedValue({
      id: "chart-1",
      name: "Autumn Sampler",
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", ...NO_PARTS },
    });
    mockGetPresignedImageUrls.mockResolvedValue({});
    mockGetProjectSupplies.mockResolvedValue({ threads: [], beads: [], specialty: [] });
    mockGetUnassignedFabrics.mockResolvedValue([
      { id: "f-1", name: "Antique White", count: 28, brand: { name: "Zweigart" } },
    ]);
    mockGetSessionsForProject.mockResolvedValue({ success: true, sessions: [session] });
    mockGetProjectSessionStats.mockResolvedValue({ success: true, stats });
    mockGetActiveProjectsForPicker.mockResolvedValue({ success: true, projects: [] });
    mockGetProjectCompletionEstimate.mockResolvedValue(null);
  });

  it("passes the loaded sessions, stats and fabrics through when every query succeeds", async () => {
    const props = await renderDetailProps();

    expect(props.sessions).toEqual([session]);
    expect(props.sessionStats).toEqual(stats);
    expect(props.fabricOptions).toHaveLength(1);
  });

  it("asks for the address of each part's picture and of its small copy", async () => {
    const january = { pictureKey: "parts/p1/opt-a.webp", thumbnailKey: "parts/p1/thumb-a.webp" };
    mockGetChart.mockResolvedValue({
      id: "chart-1",
      name: "Autumn Sampler",
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", ...NO_PARTS, parts: [createMockPart(january)] },
    });

    await renderDetailProps();

    expect(mockGetPresignedImageUrls).toHaveBeenCalledWith(
      expect.arrayContaining([january.pictureKey, january.thumbnailKey]),
    );
  });

  it("reads what a shared project shares with, and asks for the others' covers", async () => {
    mockGetChart.mockResolvedValue({
      id: "chart-1",
      name: "Autumn Sampler",
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", groupId: "g1", ...NO_PARTS },
    });
    mockGetSharedProjects.mockResolvedValue({
      id: "g1",
      name: "Trio",
      projects: [{ id: "proj-2", coverKey: "covers/c2/thumb.webp" }],
    });

    await renderDetailProps();

    expect(mockGetSharedProjects).toHaveBeenCalledWith("user-1", "g1");
    expect(mockGetPresignedImageUrls).toHaveBeenCalledWith(
      expect.arrayContaining(["covers/c2/thumb.webp"]),
    );
  });

  it("offers a shared project the pieces its shared projects are on first, and its own once", async () => {
    const linen = {
      id: "f-2",
      name: "Linen",
      brand: "Sample Brand",
      count: 28,
      shortestEdgeInches: 18,
      longestEdgeInches: 27,
      projects: [
        { id: "proj-2", name: "Sugar Skull" },
        { id: "proj-1", name: "Autumn Sampler" },
      ],
    };
    mockGetUnassignedFabrics.mockResolvedValue([
      { id: "f-1", name: "Antique White", count: 28, brand: { name: "Zweigart" } },
      { id: "f-2", name: "Linen", count: 28, brand: { name: "Sample Brand" } },
    ]);
    mockGetChart.mockResolvedValue({
      id: "chart-1",
      name: "Autumn Sampler",
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", groupId: "g1", ...NO_PARTS },
    });
    mockGetSharedProjects.mockResolvedValue({
      id: "g1",
      name: "Trio",
      projects: [
        { id: "proj-1", coverKey: null, fabric: linen },
        { id: "proj-2", coverKey: null, fabric: linen },
      ],
    });

    expect((await renderDetailProps()).fabricOptions).toEqual([
      {
        value: "f-2",
        label: "Sample Brand Linen (28ct)",
        count: 28,
        sharedNote: 'Shared piece · 18" x 27" · with Sugar Skull',
      },
      { value: "f-1", label: "Zweigart Antique White (28ct)", count: 28 },
    ]);
  });

  it("reads the shared supply list for a project that shares, and none for one that does not", async () => {
    const supplies = [{ kind: "thread", supplyId: "t1" }];
    mockGetSharedSupplyList.mockResolvedValue(supplies);

    expect(await renderDetailProps()).toMatchObject({ sharedSupplies: [] });
    expect(mockGetSharedSupplyList).not.toHaveBeenCalled();

    mockGetChart.mockResolvedValue({
      id: "chart-1",
      name: "Autumn Sampler",
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: { id: "proj-1", groupId: "g1", ...NO_PARTS },
    });
    mockGetSharedProjects.mockResolvedValue({ id: "g1", name: "Trio", projects: [] });

    expect(await renderDetailProps()).toMatchObject({ sharedSupplies: supplies });
    expect(mockGetSharedSupplyList).toHaveBeenCalledWith("user-1", "g1");
  });

  it("sends null sessions — not an empty list — when the session query fails", async () => {
    mockGetSessionsForProject.mockResolvedValue({ success: false, error: "DB timeout" });

    const props = await renderDetailProps();

    expect(props.sessions).toBeNull();
  });

  it("sends null sessions when the session query throws", async () => {
    mockGetSessionsForProject.mockRejectedValue(new Error("DB timeout"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const props = await renderDetailProps();
    spy.mockRestore();

    expect(props.sessions).toBeNull();
  });

  it("sends null stats — not zeros — when the stats query fails", async () => {
    mockGetProjectSessionStats.mockResolvedValue({ success: false, error: "DB timeout" });

    const props = await renderDetailProps();

    expect(props.sessionStats).toBeNull();
  });

  it("sends null fabric options — not an empty list — when the fabric query fails", async () => {
    mockGetUnassignedFabrics.mockRejectedValue(new Error("DB timeout"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const props = await renderDetailProps();
    spy.mockRestore();

    expect(props.fabricOptions).toBeNull();
  });

  it("keeps a chart with no project on honest zeros rather than failure states", async () => {
    mockGetChart.mockResolvedValue({
      id: "chart-1",
      name: "Autumn Sampler",
      coverImageUrl: null,
      coverThumbnailUrl: null,
      project: null,
    });

    const props = await renderDetailProps();

    expect(props.sessions).toEqual([]);
    expect(props.sessionStats).toEqual({
      totalStitches: 0,
      sessionsLogged: 0,
      avgPerSession: 0,
      activeSince: null,
    });
  });

  describe("the completion estimate", () => {
    function chartWith(
      size: { stitchCount: number; stitchesWide: number; stitchesHigh: number },
      project: { status: string; stitchesCompleted: number },
    ) {
      mockGetChart.mockResolvedValue({
        id: "chart-1",
        name: "Autumn Sampler",
        coverImageUrl: null,
        coverThumbnailUrl: null,
        ...size,
        project: { id: "proj-1", ...NO_PARTS, ...project },
      });
    }
    const COUNTED = { stitchCount: 5000, stitchesWide: 0, stitchesHigh: 0 };
    const UNDER_WAY = { status: "IN_PROGRESS", stitchesCompleted: 250 };

    async function renderWithFailedEstimate() {
      mockGetProjectCompletionEstimate.mockRejectedValue(new Error("DB timeout"));
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
      const props = await renderDetailProps();
      spy.mockRestore();
      return props;
    }

    it("is passed through when there is one", async () => {
      const estimate: CompletionEstimate = {
        projectId: "proj-1",
        chartId: "chart-1",
        projectName: "Autumn Sampler",
        stitchesCompleted: 250,
        totalStitches: 5000,
        percentComplete: 5,
        estimatedDate: "Mar 2027",
        avgPerDay: 25,
      };
      chartWith(COUNTED, UNDER_WAY);
      mockGetProjectCompletionEstimate.mockResolvedValue(estimate);

      expect((await renderDetailProps()).completionEstimate).toEqual(estimate);
    });

    it("says too little is logged when the query answers with none", async () => {
      chartWith(COUNTED, UNDER_WAY);

      expect((await renderDetailProps()).completionEstimate).toBe("not-enough-logged");
    });

    it("says too little is logged for a chart sized by width and height alone", async () => {
      chartWith({ stitchCount: 0, stitchesWide: 100, stitchesHigh: 50 }, UNDER_WAY);

      expect((await renderDetailProps()).completionEstimate).toBe("not-enough-logged");
    });

    it("says it failed — not that too little is logged — when the query throws", async () => {
      chartWith(COUNTED, UNDER_WAY);

      expect((await renderWithFailedEstimate()).completionEstimate).toBe("failed");
    });

    it.each([
      ["the chart has no stitch count or size", { ...COUNTED, stitchCount: 0 }, UNDER_WAY],
      ["every stitch is done", COUNTED, { status: "IN_PROGRESS", stitchesCompleted: 5000 }],
      ["the project is finished", COUNTED, { status: "FINISHED", stitchesCompleted: 250 }],
      ["the project is fully finished", COUNTED, { status: "FFO", stitchesCompleted: 250 }],
    ])("says nothing when %s, whether or not the query worked", async (_, size, project) => {
      chartWith(size, project);

      expect((await renderDetailProps()).completionEstimate).toBeNull();
      expect((await renderWithFailedEstimate()).completionEstimate).toBeNull();
    });
  });
});
