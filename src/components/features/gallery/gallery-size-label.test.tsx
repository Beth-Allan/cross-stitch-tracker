import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockGalleryCard } from "@/__tests__/mocks/factories";
import { GalleryCard } from "./gallery-card";
import { GalleryGrid } from "./gallery-grid";

vi.mock("@/components/features/charts/list-row-kebab-menu", () => ({
  ListRowKebabMenu: () => null,
}));
vi.mock("@/lib/actions/chart-actions", () => ({ setWantToStartNext: vi.fn() }));

const SIZE_WORDS = /^(Mini|Small|Medium|Large|BAP)$/;

describe("a gallery card whose project has no size yet", () => {
  const card = createMockGalleryCard({ sizeCategory: null });

  it("shows no size label on the card", () => {
    render(<GalleryCard card={card} />);
    expect(screen.queryByText(SIZE_WORDS)).not.toBeInTheDocument();
  });

  it.each(["list", "table"] as const)("shows no size label in the %s", (view) => {
    render(
      <GalleryGrid
        cards={[card]}
        view={view}
        sort="name"
        dir="asc"
        onSortChange={vi.fn()}
        hasProjects
      />,
    );
    expect(screen.getByText(card.name)).toBeInTheDocument();
    expect(screen.queryByText(SIZE_WORDS)).not.toBeInTheDocument();
  });
});
