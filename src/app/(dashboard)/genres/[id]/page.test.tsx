import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockGenreChart } from "@/__tests__/mocks";

const mockGetGenre = vi.fn();
const mockGetPresignedImageUrls = vi.fn();

vi.mock("@/lib/actions/genre-actions", () => ({
  getGenre: (...args: unknown[]) => mockGetGenre(...args),
  createGenre: vi.fn(),
  updateGenre: vi.fn(),
  deleteGenre: vi.fn(),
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

describe("GenreDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPresignedImageUrls.mockImplementation(async (keys: string[]) =>
      Object.fromEntries(keys.filter((k) => k in SIGNED_LINKS).map((k) => [k, SIGNED_LINKS[k]])),
    );
  });

  it("shows each chart's picture from a signed link, never the storage key", async () => {
    mockGetGenre.mockResolvedValue({
      id: "g1",
      name: "Fantasy",
      chartCount: 2,
      charts: [
        createMockGenreChart({
          id: "c1",
          name: "Has a thumbnail",
          coverThumbnailUrl: "covers/c1/thumb-a.webp",
        }),
        createMockGenreChart({
          id: "c2",
          name: "Full cover only",
          coverThumbnailUrl: "covers/c2/full-b.webp",
        }),
      ],
    });
    const { default: GenreDetailPage } = await import("./page");

    render(await GenreDetailPage({ params: Promise.resolve({ id: "x1" }) }));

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
