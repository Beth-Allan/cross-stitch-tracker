import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { GenreDetail } from "./genre-detail";
import { createMockGenreChart } from "@/__tests__/mocks";
import type { GenreDetail as GenreDetailType } from "@/types/genre";

const mockDeleteGenre = vi.fn();
const mockUpdateGenre = vi.fn();
vi.mock("@/lib/actions/genre-actions", () => ({
  deleteGenre: (...args: unknown[]) => mockDeleteGenre(...args),
  updateGenre: (...args: unknown[]) => mockUpdateGenre(...args),
  createGenre: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function createGenreDetail(overrides?: Partial<GenreDetailType>): GenreDetailType {
  return {
    id: "g1",
    name: "Fantasy",
    chartCount: 3,
    charts: [
      createMockGenreChart({
        id: "c1",
        name: "Dragon's Lair",
        stitchCount: 25000,
        stitchesWide: 200,
        stitchesHigh: 150,
        status: "IN_PROGRESS",
        stitchesCompleted: 10000,
      }),
      createMockGenreChart({
        id: "c2",
        name: "Fairy Forest",
        stitchCount: 12000,
        stitchesWide: 150,
        stitchesHigh: 100,
        status: "FINISHED",
        stitchesCompleted: 12000,
      }),
      createMockGenreChart({
        id: "c3",
        name: "Unicorn Meadow",
        stitchCount: 5000,
        stitchesWide: 80,
        stitchesHigh: 60,
        status: null,
        stitchesCompleted: 0,
      }),
    ],
    ...overrides,
  };
}

describe("GenreDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders genre name as h1", () => {
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Fantasy");
  });

  it("renders chart count stat", () => {
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);
    expect(screen.getByText("Charts")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("renders chart list with chart names linking to /charts/[id]", () => {
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);

    const dragonLink = screen.getByRole("link", { name: /dragon's lair/i });
    expect(dragonLink).toHaveAttribute("href", "/charts/c1");

    const fairyLink = screen.getByRole("link", { name: /fairy forest/i });
    expect(fairyLink).toHaveAttribute("href", "/charts/c2");

    const unicornLink = screen.getByRole("link", {
      name: /unicorn meadow/i,
    });
    expect(unicornLink).toHaveAttribute("href", "/charts/c3");
  });

  it('shows "No charts tagged with this genre" when charts array is empty', () => {
    render(<GenreDetail genre={createGenreDetail({ charts: [], chartCount: 0 })} imageUrls={{}} />);
    expect(screen.getByText("No charts tagged with this genre")).toBeInTheDocument();
  });

  it("edit button is present with aria-label", () => {
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);
    expect(screen.getByLabelText("Edit Fantasy")).toBeInTheDocument();
  });

  it("delete button is present with aria-label", () => {
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);
    expect(screen.getByLabelText("Delete Fantasy")).toBeInTheDocument();
  });

  it("does NOT contain website or notes fields", () => {
    const { container } = render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);
    expect(container.textContent).not.toMatch(/website/i);
    expect(container.textContent).not.toMatch(/notes/i);
  });

  it("renders Back to Genres link", () => {
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);
    const backLink = screen.getByRole("link", {
      name: /back to genres/i,
    });
    expect(backLink).toHaveAttribute("href", "/genres");
  });

  it("clicking Stitches sort pill changes chart order by stitch count ascending", async () => {
    const user = userEvent.setup();
    // Charts: Dragon's Lair (25000), Fairy Forest (12000), Unicorn Meadow (5000)
    // Default sort: name asc -> Dragon's Lair, Fairy Forest, Unicorn Meadow
    // After clicking Stitches asc: Unicorn Meadow(5000), Fairy Forest(12000), Dragon's Lair(25000)
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);

    await user.click(screen.getByRole("button", { name: /^stitches$/i }));

    // Get all chart links (links to /charts/...) in DOM order
    const chartLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/charts/"));

    expect(chartLinks[0].textContent).toContain("Unicorn Meadow");
    expect(chartLinks[1].textContent).toContain("Fairy Forest");
    expect(chartLinks[2].textContent).toContain("Dragon");
  });

  it("clicking Stitches sort pill twice reverses chart order to descending stitch count", async () => {
    const user = userEvent.setup();
    render(<GenreDetail genre={createGenreDetail()} imageUrls={{}} />);

    await user.click(screen.getByRole("button", { name: /^stitches$/i }));
    await user.click(screen.getByRole("button", { name: /^stitches$/i }));

    // Descending: Dragon's Lair(25000), Fairy Forest(12000), Unicorn Meadow(5000)
    const chartLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/charts/"));

    expect(chartLinks[0].textContent).toContain("Dragon");
    expect(chartLinks[1].textContent).toContain("Fairy Forest");
    expect(chartLinks[2].textContent).toContain("Unicorn Meadow");
  });

  it("caps an over-logged chart's progress at 100%", () => {
    const genre = createGenreDetail({
      chartCount: 1,
      charts: [
        createMockGenreChart({
          id: "c1",
          name: "Over-logged",
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          status: "IN_PROGRESS",
          stitchesCompleted: 27400,
        }),
      ],
    });
    render(<GenreDetail genre={genre} imageUrls={{}} />);

    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.queryByText("137%")).toBeNull();
  });

  it("shows the placeholder, not a broken picture, when a cover has no signed link", () => {
    const genre = createGenreDetail({
      charts: [
        createMockGenreChart({ name: "Unsigned", coverThumbnailUrl: "covers/c1/thumb-a.webp" }),
      ],
    });
    render(<GenreDetail genre={genre} imageUrls={{}} />);

    expect(screen.getByText("Unsigned")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
