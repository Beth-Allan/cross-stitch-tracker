import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockGalleryCard } from "@/__tests__/mocks/factories";
import { StartNextSection } from "./start-next-section";

vi.mock("@/lib/actions/chart-actions", () => ({ setWantToStartNext: vi.fn() }));

function cards(count: number) {
  return Array.from({ length: count }, (_, i) =>
    createMockGalleryCard({ chartId: `c${i}`, name: `Chart ${i + 1}`, wantToStartNext: true }),
  );
}

describe("StartNextSection", () => {
  it("shows six charts and no link when six are starred", () => {
    render(<StartNextSection cards={cards(6)} />);

    expect(screen.getAllByRole("button", { name: /^Want to start/ })).toHaveLength(6);
    expect(screen.queryByRole("link", { name: /see all/i })).toBeNull();
  });

  it("shows the first six of seven, then a link to all of them on What's Next", () => {
    render(<StartNextSection cards={cards(7)} />);

    expect(screen.getAllByRole("button", { name: /^Want to start/ })).toHaveLength(6);
    expect(screen.queryByRole("link", { name: "Chart 7" })).toBeNull();
    expect(screen.getByRole("link", { name: "See all 7 starred" })).toHaveAttribute(
      "href",
      "/charts?tab=whats-next",
    );
  });

  it("does not mark a shared project", () => {
    const card = createMockGalleryCard({ name: "Guitar", sharedProjectsName: "Trio" });
    render(<StartNextSection cards={[card]} />);

    expect(screen.getByRole("link", { name: "Guitar" })).toBeInTheDocument();
    expect(screen.queryByText("Trio")).toBeNull();
  });

  it("says how to fill it when nothing is starred", () => {
    render(<StartNextSection cards={[]} />);

    expect(screen.getByText(/star a chart/i)).toBeInTheDocument();
  });
});
