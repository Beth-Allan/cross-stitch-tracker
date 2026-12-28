import { render, screen } from "@/__tests__/test-utils";
import { describe, it, expect } from "vitest";

import { GenreInsightList } from "./genre-insight-list";
import type { GenreInsight } from "@/types/stats";

const mockItems: GenreInsight[] = [
  {
    genreId: "g1",
    name: "Fantasy",
    projectCount: 3,
    totalStitches: 245000,
  },
  {
    genreId: "g2",
    name: "Sampler",
    projectCount: 2,
    totalStitches: 180500,
  },
  {
    genreId: "g3",
    name: "Nature",
    projectCount: 1,
    totalStitches: 95000,
  },
];

describe("GenreInsightList", () => {
  it("renders genres with rank numbers and stitch counts", () => {
    render(<GenreInsightList items={mockItems} />);

    expect(screen.getByText("1.")).toBeInTheDocument();
    expect(screen.getByText("2.")).toBeInTheDocument();
    expect(screen.getByText("3.")).toBeInTheDocument();
  });

  it("renders genre name as a Link to /genres/{genreId}", () => {
    render(<GenreInsightList items={mockItems} />);

    const link1 = screen.getByRole("link", { name: "Fantasy" });
    expect(link1).toHaveAttribute("href", "/genres/g1");

    const link2 = screen.getByRole("link", { name: "Sampler" });
    expect(link2).toHaveAttribute("href", "/genres/g2");
  });

  it("shows stitch count formatted with toLocaleString()", () => {
    render(<GenreInsightList items={mockItems} />);

    expect(screen.getByText("245,000 stitches")).toBeInTheDocument();
    expect(screen.getByText("180,500 stitches")).toBeInTheDocument();
    expect(screen.getByText("95,000 stitches")).toBeInTheDocument();
  });

  it("shows how many projects the stitches came from", () => {
    render(<GenreInsightList items={mockItems} />);

    expect(screen.getByText("3 projects")).toBeInTheDocument();
    expect(screen.getByText("2 projects")).toBeInTheDocument();
    expect(screen.getByText("1 project")).toBeInTheDocument();
  });

  it("renders empty state when items is empty", () => {
    render(<GenreInsightList items={[]} />);

    expect(screen.getByText("No stitched genres to show")).toBeInTheDocument();
  });

  it("renders section heading with Most Stitched Genres", () => {
    render(<GenreInsightList items={mockItems} />);

    expect(screen.getByText("Most Stitched Genres")).toBeInTheDocument();
  });
});
