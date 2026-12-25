import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockSeriesChart, createMockSeriesWithStats } from "@/__tests__/mocks";

const mockGetSeriesDetail = vi.fn();
const mockGetPresignedImageUrls = vi.fn();

vi.mock("@/lib/actions/series-actions", () => ({
  getSeriesDetail: (...args: unknown[]) => mockGetSeriesDetail(...args),
  updateSeries: vi.fn(),
  deleteSeries: vi.fn(),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedImageUrls: (...args: unknown[]) => mockGetPresignedImageUrls(...args),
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
});
