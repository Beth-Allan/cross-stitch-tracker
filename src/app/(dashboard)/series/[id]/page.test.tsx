import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import {
  createMockDesigner,
  createMockSeriesChart,
  createMockSeriesWithStats,
} from "@/__tests__/mocks";

const mockGetSeriesDetail = vi.fn();
const mockGetChartsOutsideSeries = vi.fn();
const mockGetPresignedImageUrls = vi.fn();
const mockGetDesigners = vi.fn();

vi.mock("@/lib/actions/series-actions", () => ({
  getSeriesDetail: (...args: unknown[]) => mockGetSeriesDetail(...args),
  getChartsOutsideSeries: (...args: unknown[]) => mockGetChartsOutsideSeries(...args),
  addChartToSeries: vi.fn(),
  removeChartFromSeries: vi.fn(),
  updateSeries: vi.fn(),
  deleteSeries: vi.fn(),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedImageUrls: (...args: unknown[]) => mockGetPresignedImageUrls(...args),
}));
vi.mock("@/lib/actions/designer-actions", () => ({
  getDesigners: (...args: unknown[]) => mockGetDesigners(...args),
  createDesigner: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const SIGNED_LINKS: Record<string, string> = {
  "covers/c1/thumb-a.webp": "https://r2.example.com/thumb-a.webp?signed",
  "covers/c2/full-b.webp": "https://r2.example.com/full-b.webp?signed",
};

describe("SeriesDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDesigners.mockResolvedValue([]);
    mockGetChartsOutsideSeries.mockResolvedValue([]);
    mockGetPresignedImageUrls.mockImplementation(async (keys: string[]) =>
      Object.fromEntries(keys.filter((k) => k in SIGNED_LINKS).map((k) => [k, SIGNED_LINKS[k]])),
    );
  });

  it("shows each chart's picture from a signed link, never the storage key", async () => {
    mockGetSeriesDetail.mockResolvedValue({
      ...createMockSeriesWithStats(),
      charts: [
        createMockSeriesChart({
          id: "c1",
          name: "Has a thumbnail",
          coverThumbnailUrl: "covers/c1/thumb-a.webp",
        }),
        createMockSeriesChart({
          id: "c2",
          name: "Full cover only",
          coverImageUrl: "covers/c2/full-b.webp",
        }),
      ],
    });
    const { default: SeriesDetailPage } = await import("./page");

    render(await SeriesDetailPage({ params: Promise.resolve({ id: "x1" }) }));

    expect(screen.getByAltText("Has a thumbnail")).toHaveAttribute(
      "src",
      "https://r2.example.com/thumb-a.webp?signed",
    );
    expect(screen.getByAltText("Full cover only")).toHaveAttribute(
      "src",
      "https://r2.example.com/full-b.webp?signed",
    );
  });

  it("offers her designers when the series is edited", async () => {
    mockGetSeriesDetail.mockResolvedValue({ ...createMockSeriesWithStats(), charts: [] });
    mockGetDesigners.mockResolvedValue([createMockDesigner({ id: "d1", name: "Nora Corbett" })]);
    const { default: SeriesDetailPage } = await import("./page");
    const user = userEvent.setup();

    render(await SeriesDetailPage({ params: Promise.resolve({ id: "x1" }) }));
    await user.click(screen.getByRole("button", { name: "Edit series" }));
    await user.click(await screen.findByRole("combobox"));

    expect(await screen.findByRole("option", { name: "Nora Corbett" })).toBeInTheDocument();
  });

  it("offers the charts outside this series to add", async () => {
    mockGetSeriesDetail.mockResolvedValue({ ...createMockSeriesWithStats(), charts: [] });
    mockGetChartsOutsideSeries.mockResolvedValue([
      { id: "c9", name: "Summer Queen", seriesName: null },
    ]);
    const { default: SeriesDetailPage } = await import("./page");
    const user = userEvent.setup();

    render(await SeriesDetailPage({ params: Promise.resolve({ id: "x1" }) }));
    await user.click(screen.getByRole("button", { name: "Add Chart" }));

    expect(await screen.findByRole("button", { name: "Summer Queen" })).toBeInTheDocument();
    expect(mockGetChartsOutsideSeries).toHaveBeenCalledWith("x1");
  });
});
