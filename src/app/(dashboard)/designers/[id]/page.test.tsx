import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockDesignerChart } from "@/__tests__/mocks";

const mockGetDesigner = vi.fn();
const mockGetPresignedImageUrls = vi.fn();

vi.mock("@/lib/actions/designer-actions", () => ({
  getDesigner: (...args: unknown[]) => mockGetDesigner(...args),
  createDesigner: vi.fn(),
  updateDesigner: vi.fn(),
  deleteDesigner: vi.fn(),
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

describe("DesignerDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPresignedImageUrls.mockImplementation(async (keys: string[]) =>
      Object.fromEntries(keys.filter((k) => k in SIGNED_LINKS).map((k) => [k, SIGNED_LINKS[k]])),
    );
  });

  it("shows each chart's picture from a signed link, never the storage key", async () => {
    mockGetDesigner.mockResolvedValue({
      id: "d1",
      name: "Test Designer",
      website: null,
      notes: null,
      chartCount: 2,
      projectsStarted: 0,
      projectsFinished: 0,
      topGenre: null,
      charts: [
        createMockDesignerChart({
          id: "c1",
          name: "Has a thumbnail",
          coverThumbnailUrl: "covers/c1/thumb-a.webp",
        }),
        createMockDesignerChart({
          id: "c2",
          name: "Full cover only",
          coverImageUrl: "covers/c2/full-b.webp",
        }),
      ],
    });
    const { default: DesignerDetailPage } = await import("./page");

    render(await DesignerDetailPage({ params: Promise.resolve({ id: "x1" }) }));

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
