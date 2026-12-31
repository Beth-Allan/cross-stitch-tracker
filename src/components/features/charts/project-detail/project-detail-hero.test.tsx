import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockChartWithRelations, createMockPart } from "@/__tests__/mocks/factories";
import { ProjectDetailHero } from "./project-detail-hero";

vi.mock("@/lib/actions/chart-actions", () => ({
  updateChartStatus: vi.fn(),
  setWantToStartNext: vi.fn(),
  deleteChart: vi.fn(),
}));

vi.mock("@/lib/actions/focal-point-actions", () => ({
  updateFocalPoint: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe("ProjectDetailHero", () => {
  const defaultChart = createMockChartWithRelations({
    id: "chart-1",
    name: "Autumn Meadow",
    stitchCount: 45000,
    stitchesWide: 300,
    stitchesHigh: 150,
    designer: { name: "Jane Doe" },
    project: { status: "IN_PROGRESS", stitchesCompleted: 30600 },
  });

  it("renders chart name as heading", () => {
    render(<ProjectDetailHero chart={defaultChart} imageUrls={{}} />);
    expect(screen.getByRole("heading", { name: "Autumn Meadow" })).toBeInTheDocument();
  });

  it("renders designer name when present", () => {
    render(<ProjectDetailHero chart={defaultChart} imageUrls={{}} />);
    expect(screen.getByText(/Designer: Jane Doe/)).toBeInTheDocument();
  });

  it("names the chart's series after its designer", () => {
    const chart = createMockChartWithRelations({
      designer: { name: "Jane Doe" },
      series: { id: "series-1", name: "Mini Bottles", totalCount: 12 },
    });
    render(<ProjectDetailHero chart={chart} imageUrls={{}} />);
    expect(screen.getByText("Designer: Jane Doe \u00B7 Mini Bottles series")).toBeInTheDocument();
  });

  it("names the series of a chart with no designer", () => {
    const chart = createMockChartWithRelations({
      designer: null,
      series: { id: "series-1", name: "Mini Bottles", totalCount: null },
    });
    render(<ProjectDetailHero chart={chart} imageUrls={{}} />);
    expect(screen.getByText("Mini Bottles series")).toBeInTheDocument();
  });

  it("renders stitch count formatted with commas", () => {
    render(<ProjectDetailHero chart={defaultChart} imageUrls={{}} />);
    expect(screen.getByText(/45,000/)).toBeInTheDocument();
  });

  it("renders Edit link pointing to /charts/{id}/edit", () => {
    render(<ProjectDetailHero chart={defaultChart} imageUrls={{}} />);
    const editLink = screen.getByRole("link", { name: /edit/i });
    expect(editLink).toHaveAttribute("href", "/charts/chart-1/edit");
  });

  it("renders BackToGalleryLink", () => {
    render(<ProjectDetailHero chart={defaultChart} imageUrls={{}} />);
    expect(screen.getByText("Projects")).toBeInTheDocument();
  });

  it("does not render cover banner when no image URL", () => {
    const chartNoImage = createMockChartWithRelations({
      id: "chart-2",
      name: "No Image Chart",
      coverImageUrl: null,
      project: { status: "UNSTARTED" },
    });
    const { container } = render(<ProjectDetailHero chart={chartNoImage} imageUrls={{}} />);
    // No img tag with alt containing "Cover for" should exist
    expect(container.querySelector('img[alt*="Cover for"]')).toBeNull();
  });

  it("renders celebration ring class for FINISHED status", () => {
    const finishedChart = createMockChartWithRelations({
      name: "Finished Project",
      project: { status: "FINISHED", stitchesCompleted: 5000 },
    });
    const { container } = render(<ProjectDetailHero chart={finishedChart} imageUrls={{}} />);
    const heroContainer = container.firstElementChild;
    expect(heroContainer?.className).toContain("ring-violet-200");
  });

  it("renders celebration ring class for FFO status", () => {
    const ffoChart = createMockChartWithRelations({
      name: "FFO Project",
      project: { status: "FFO", stitchesCompleted: 5000 },
    });
    const { container } = render(<ProjectDetailHero chart={ffoChart} imageUrls={{}} />);
    const heroContainer = container.firstElementChild;
    expect(heroContainer?.className).toContain("ring-rose-200");
  });

  it("renders progress percentage for IN_PROGRESS status", () => {
    render(<ProjectDetailHero chart={defaultChart} imageUrls={{}} />);
    // 30600 / 45000 = 68%
    expect(screen.getByText("68%")).toBeInTheDocument();
  });

  it("says a SAL is caught up, and how much of the whole design is done", () => {
    const part = { stitchCount: 1000, finishedAt: new Date("2026-06-01T12:00:00Z") };
    const project = {
      status: "IN_PROGRESS",
      stitchesCompleted: 3000,
      partsExpected: 12,
      parts: ["a", "b", "c"].map((id) => createMockPart({ id, ...part })),
    } as const;
    const chart = createMockChartWithRelations({ stitchCount: 12000, project });
    const { rerender } = render(<ProjectDetailHero chart={chart} imageUrls={{}} />);

    expect(screen.getByText("Caught up")).toBeInTheDocument();
    expect(screen.getByText("25% of the whole design")).toBeInTheDocument();

    const parts = [...project.parts, createMockPart({ id: "d", stitchCount: 1000 })];
    const withFourth = createMockChartWithRelations({
      stitchCount: 12000,
      project: { ...project, parts },
    });
    rerender(<ProjectDetailHero chart={withFourth} imageUrls={{}} />);

    expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
    expect(screen.getByText("75% of the parts out")).toBeInTheDocument();
    expect(screen.getByText("25% of the whole design")).toBeInTheDocument();
  });

  it("caps an over-logged project's progress at 100%", () => {
    const overLogged = createMockChartWithRelations({
      name: "Over-logged",
      stitchCount: 20000,
      stitchesWide: 200,
      stitchesHigh: 100,
      project: { status: "IN_PROGRESS", stitchesCompleted: 27400 },
    });
    render(<ProjectDetailHero chart={overLogged} imageUrls={{}} />);
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.queryByText("137%")).toBeNull();
  });

  it("labels a worked-out stitch count '(approx.)', as the gallery does", () => {
    const uncounted = createMockChartWithRelations({
      stitchCount: 0,
      stitchesWide: 255,
      stitchesHigh: 284,
      project: { status: "UNSTARTED" },
    });
    render(<ProjectDetailHero chart={uncounted} imageUrls={{}} />);
    expect(screen.getByText("Stitch Count: 72,420 (approx.)")).toBeInTheDocument();
  });

  it("does not render progress for UNSTARTED status", () => {
    const unstartedChart = createMockChartWithRelations({
      name: "Unstarted",
      stitchCount: 5000,
      project: { status: "UNSTARTED", stitchesCompleted: 0 },
    });
    render(<ProjectDetailHero chart={unstartedChart} imageUrls={{}} />);
    expect(screen.queryByText("%")).toBeNull();
  });

  it.each(["UNSTARTED", "KITTING", "KITTED"] as const)(
    "offers the start-next star while the project is %s",
    (status) => {
      const chart = createMockChartWithRelations({ project: { status, wantToStartNext: true } });
      render(<ProjectDetailHero chart={chart} imageUrls={{}} />);
      expect(screen.getByRole("button", { name: "Want to start next" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    },
  );

  it("does not offer the start-next star once stitching has started", () => {
    render(<ProjectDetailHero chart={defaultChart} imageUrls={{}} />);
    expect(screen.queryByRole("button", { name: "Want to start next" })).toBeNull();
  });

  it("offers the kit-up-first bag only while something is left to kit", () => {
    const chart = createMockChartWithRelations({
      project: { status: "IN_PROGRESS", kitUpFirst: true },
    });
    const { rerender } = render(<ProjectDetailHero chart={chart} imageUrls={{}} canKitUpFirst />);
    expect(screen.getByRole("button", { name: "Kit up first" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    rerender(<ProjectDetailHero chart={chart} imageUrls={{}} canKitUpFirst={false} />);
    expect(screen.queryByRole("button", { name: "Kit up first" })).toBeNull();
  });
});
