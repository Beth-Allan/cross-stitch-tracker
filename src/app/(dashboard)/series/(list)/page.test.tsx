import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { createMockDesigner, createMockSeriesWithStats } from "@/__tests__/mocks";
import SeriesPage from "./page";

const mockGetSeriesWithStats = vi.fn();
const mockGetPresignedImageUrls = vi.fn();
const mockGetDesigners = vi.fn();

vi.mock("@/lib/actions/series-actions", () => ({
  getSeriesWithStats: (...args: unknown[]) => mockGetSeriesWithStats(...args),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedImageUrls: (...args: unknown[]) => mockGetPresignedImageUrls(...args),
}));
vi.mock("@/lib/actions/designer-actions", () => ({
  getDesigners: (...args: unknown[]) => mockGetDesigners(...args),
  createDesigner: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

describe("SeriesPage", () => {
  it("shows each series' covers", async () => {
    mockGetSeriesWithStats.mockResolvedValue([
      createMockSeriesWithStats({
        progress: { ownedCount: 1, finishedCount: 0, totalCount: null },
        coverCharts: [
          { id: "c1", coverKey: "covers/c1/thumb.webp", focalPointX: null, focalPointY: null },
        ],
      }),
    ]);
    mockGetDesigners.mockResolvedValue([]);
    mockGetPresignedImageUrls.mockResolvedValue({ "covers/c1/thumb.webp": "https://r2.test/c1" });

    const { container } = render(await SeriesPage());

    expect(mockGetPresignedImageUrls).toHaveBeenCalledWith(["covers/c1/thumb.webp"]);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://r2.test/c1");
  });

  it("offers her designers when a series is added", async () => {
    mockGetSeriesWithStats.mockResolvedValue([]);
    mockGetPresignedImageUrls.mockResolvedValue({});
    mockGetDesigners.mockResolvedValue([createMockDesigner({ id: "d1", name: "Nora Corbett" })]);
    const user = userEvent.setup();

    render(await SeriesPage());
    await user.click(screen.getByRole("button", { name: "Add Series" }));
    await user.click(await screen.findByRole("combobox"));

    expect(await screen.findByRole("option", { name: "Nora Corbett" })).toBeInTheDocument();
  });
});
