import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactElement } from "react";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { createMockSeriesWithStats } from "@/__tests__/mocks";

const mockRequireAuth = vi.fn();
const mockGetChartsForGallery = vi.fn();
const mockGetWhatsNextProjects = vi.fn();
const mockGetFabricRequirements = vi.fn();
const mockGetStorageGroups = vi.fn();
const mockGetSeriesWithStats = vi.fn();
const mockGetPresignedImageUrls = vi.fn();

vi.mock("@/lib/auth-guard", () => ({
  requireAuth: (...args: unknown[]) => mockRequireAuth(...args),
}));
vi.mock("@/lib/actions/chart-actions", () => ({
  getChartsForGallery: (...args: unknown[]) => mockGetChartsForGallery(...args),
}));
vi.mock("@/lib/actions/pattern-dive-actions", () => ({
  getWhatsNextProjects: (...args: unknown[]) => mockGetWhatsNextProjects(...args),
  getFabricRequirements: (...args: unknown[]) => mockGetFabricRequirements(...args),
  getStorageGroups: (...args: unknown[]) => mockGetStorageGroups(...args),
}));
vi.mock("@/lib/actions/series-actions", () => ({
  getSeriesWithStats: (...args: unknown[]) => mockGetSeriesWithStats(...args),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedImageUrls: (...args: unknown[]) => mockGetPresignedImageUrls(...args),
}));

vi.mock("@/components/ui/data-unavailable", () => ({
  DataUnavailable: () => null,
}));
vi.mock("@/components/features/gallery/project-gallery", () => ({
  ProjectGallery: () => null,
}));
vi.mock("@/components/features/charts/pattern-dive-tabs", () => ({
  PatternDiveTabs: () => null,
}));
vi.mock("@/components/features/charts/whats-next-tab", () => ({
  WhatsNextTab: () => null,
}));
vi.mock("@/components/features/charts/series-tab-content", () => ({
  SeriesTabContent: () => null,
}));
vi.mock("@/components/features/charts/fabric-requirements-tab", () => ({
  FabricRequirementsTab: () => null,
}));
vi.mock("@/components/features/charts/storage-view-tab", () => ({
  StorageViewTab: () => null,
}));

const TAB_PROPS = [
  "browseContent",
  "whatsNextContent",
  "seriesContent",
  "fabricContent",
  "storageContent",
] as const;

type TabProp = (typeof TAB_PROPS)[number];

async function renderTabs(): Promise<Record<TabProp, ReactElement>> {
  const { default: ChartsPage } = await import("./page");
  const tree = (await ChartsPage()) as ReactElement<{
    children: ReactElement<Record<string, unknown>>[];
  }>;
  const tabs = tree.props.children.find(
    (child) => child?.props && "browseContent" in child.props,
  ) as ReactElement<Record<TabProp, ReactElement>>;
  return tabs.props;
}

describe("ChartsPage — honest failure states", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-1" });
    mockGetChartsForGallery.mockResolvedValue([]);
    mockGetWhatsNextProjects.mockResolvedValue([]);
    mockGetFabricRequirements.mockResolvedValue([]);
    mockGetStorageGroups.mockResolvedValue([]);
    mockGetSeriesWithStats.mockResolvedValue([]);
    mockGetPresignedImageUrls.mockResolvedValue({});
  });

  it("renders every tab's own content when all five fetches succeed", async () => {
    const tabs = await renderTabs();

    for (const prop of TAB_PROPS) {
      expect(tabs[prop].type).not.toBe(DataUnavailable);
    }
  });

  it.each([
    ["getChartsForGallery", () => mockGetChartsForGallery, "browseContent"],
    ["getWhatsNextProjects", () => mockGetWhatsNextProjects, "whatsNextContent"],
    ["getSeriesWithStats", () => mockGetSeriesWithStats, "seriesContent"],
    ["getFabricRequirements", () => mockGetFabricRequirements, "fabricContent"],
    ["getStorageGroups", () => mockGetStorageGroups, "storageContent"],
  ] as [string, () => ReturnType<typeof vi.fn>, TabProp][])(
    "says the tab could not load — never that it is empty — when %s fails",
    async (_name, getMock, tabProp) => {
      getMock().mockRejectedValue(new Error("DB timeout"));

      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
      const tabs = await renderTabs();
      spy.mockRestore();

      expect(tabs[tabProp].type).toBe(DataUnavailable);
    },
  );

  it("keeps the other four tabs working when one fetch fails", async () => {
    mockGetStorageGroups.mockRejectedValue(new Error("DB timeout"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const tabs = await renderTabs();
    spy.mockRestore();

    expect(tabs.storageContent.type).toBe(DataUnavailable);
    for (const prop of [
      "browseContent",
      "whatsNextContent",
      "seriesContent",
      "fabricContent",
    ] as const) {
      expect(tabs[prop].type).not.toBe(DataUnavailable);
    }
  });

  it("still resolves the page when all five fetches fail", async () => {
    mockGetChartsForGallery.mockRejectedValue(new Error("down"));
    mockGetWhatsNextProjects.mockRejectedValue(new Error("down"));
    mockGetFabricRequirements.mockRejectedValue(new Error("down"));
    mockGetStorageGroups.mockRejectedValue(new Error("down"));
    mockGetSeriesWithStats.mockRejectedValue(new Error("down"));

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const tabs = await renderTabs();
    spy.mockRestore();

    for (const prop of TAB_PROPS) {
      expect(tabs[prop].type).toBe(DataUnavailable);
    }
    expect(mockGetPresignedImageUrls).toHaveBeenCalledWith([]);
  });
});

describe("ChartsPage — the Series tab's covers", () => {
  it("asks for each series' covers even when Browse could not load", async () => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-1" });
    mockGetChartsForGallery.mockRejectedValue(new Error("DB timeout"));
    mockGetWhatsNextProjects.mockResolvedValue([]);
    mockGetFabricRequirements.mockResolvedValue([]);
    mockGetStorageGroups.mockResolvedValue([]);
    mockGetSeriesWithStats.mockResolvedValue([
      createMockSeriesWithStats({
        coverCharts: [
          { id: "c1", coverKey: "covers/c1/thumb.webp", focalPointX: null, focalPointY: null },
        ],
      }),
    ]);
    const urls = { "covers/c1/thumb.webp": "https://r2.test/c1" };
    mockGetPresignedImageUrls.mockResolvedValue(urls);

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const tabs = await renderTabs();
    spy.mockRestore();

    expect(mockGetPresignedImageUrls).toHaveBeenCalledWith(["covers/c1/thumb.webp"]);
    expect(tabs.seriesContent.props).toMatchObject({ imageUrls: urls });
  });
});

describe("ChartsPage — an expired session is not a data outage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-1" });
    mockGetChartsForGallery.mockResolvedValue([]);
    mockGetWhatsNextProjects.mockResolvedValue([]);
    mockGetFabricRequirements.mockResolvedValue([]);
    mockGetStorageGroups.mockResolvedValue([]);
    mockGetSeriesWithStats.mockResolvedValue([]);
    mockGetPresignedImageUrls.mockResolvedValue({});
  });

  it("propagates an auth failure to the error boundary instead of degrading to five unavailable tabs", async () => {
    mockRequireAuth.mockRejectedValue(new Error("Unauthorized"));

    const { default: ChartsPage } = await import("./page");
    await expect(ChartsPage()).rejects.toThrow("Unauthorized");
  });

  it("checks the session before fetching any tab data", async () => {
    mockRequireAuth.mockRejectedValue(new Error("Unauthorized"));

    const { default: ChartsPage } = await import("./page");
    await expect(ChartsPage()).rejects.toThrow();

    expect(mockGetChartsForGallery).not.toHaveBeenCalled();
    expect(mockGetSeriesWithStats).not.toHaveBeenCalled();
  });
});
