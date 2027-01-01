import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import { FabricDetail } from "./fabric-detail";
import { createMockFabric, createMockFabricBrand } from "@/__tests__/mocks";
import type { FabricWithProjects, FabricBrandWithCounts } from "@/types/fabric";

const mockUpdateFabric = vi.fn();
const mockDeleteFabric = vi.fn();

vi.mock("@/lib/actions/fabric-actions", () => ({
  createFabric: vi.fn(),
  updateFabric: (...args: unknown[]) => mockUpdateFabric(...args),
  deleteFabric: (...args: unknown[]) => mockDeleteFabric(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockBrand = createMockFabricBrand({ id: "fb-1", name: "Zweigart" });
const mockBrands: FabricBrandWithCounts[] = [{ ...mockBrand, _count: { fabrics: 3 } }];

const mockProjects = [{ id: "proj-1", chartName: "Dragon Queen" }];

function makeFabricWithProjects(overrides?: Partial<FabricWithProjects>): FabricWithProjects {
  return {
    ...createMockFabric({
      id: "f1",
      name: "White Aida 14ct",
      brandId: "fb-1",
      count: 14,
      type: "Aida",
      colorFamily: "White",
      colorType: "White",
      shortestEdgeInches: 18,
      longestEdgeInches: 24,
      needToBuy: false,
    }),
    brand: mockBrand,
    linkedProjects: [],
    ...overrides,
  };
}

describe("FabricDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders fabric name, brand, count, type, color info", () => {
    const fabric = makeFabricWithProjects();
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    // Name appears in breadcrumb + heading
    expect(screen.getAllByText("White Aida 14ct").length).toBeGreaterThanOrEqual(1);
    // Brand appears in subtitle + metadata grid
    expect(screen.getAllByText("Zweigart").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("14ct")).toBeInTheDocument();
    expect(screen.getByText("Aida")).toBeInTheDocument();
    // "White" appears for both color family and color type in this test case
    expect(screen.getAllByText("White").length).toBeGreaterThanOrEqual(1);
  });

  it("shows linked project name when assigned", () => {
    const fabric = makeFabricWithProjects({
      linkedProjects: [
        {
          group: null,
          id: "proj-1",
          overCount: 1,
          chart: { id: "chart-1", name: "Dragon Queen", stitchesWide: 200, stitchesHigh: 150 },
        },
      ],
    });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    expect(screen.getByText("Dragon Queen")).toBeInTheDocument();
  });

  it("shows 'Unassigned' when no linked project", () => {
    const fabric = makeFabricWithProjects({ linkedProjects: [] });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    expect(screen.getByText("Unassigned")).toBeInTheDocument();
  });

  it("shows size calculator with 'Fits' when fabric is large enough", () => {
    const fabric = makeFabricWithProjects({
      shortestEdgeInches: 24,
      longestEdgeInches: 30,
      linkedProjects: [
        {
          group: null,
          id: "proj-1",
          overCount: 1,
          chart: { id: "chart-1", name: "Dragon Queen", stitchesWide: 200, stitchesHigh: 150 },
        },
      ],
    });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    // Required: (200/14) + 6 = 20.29" x (150/14) + 6 = 16.71"
    // Available: 24" x 30" -> Fits
    expect(screen.getByText("Fits")).toBeInTheDocument();
  });

  it("shows size calculator with 'Too small' when fabric is too small", () => {
    const fabric = makeFabricWithProjects({
      shortestEdgeInches: 10,
      longestEdgeInches: 12,
      linkedProjects: [
        {
          group: null,
          id: "proj-1",
          overCount: 1,
          chart: { id: "chart-1", name: "Dragon Queen", stitchesWide: 200, stitchesHigh: 150 },
        },
      ],
    });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    // Required: 20.29" x 16.71" but only 10" x 12" available
    expect(screen.getByText("Too small")).toBeInTheDocument();
  });

  it("sizes the project at the effective count when it is stitched over two", () => {
    const fabric = makeFabricWithProjects({
      shortestEdgeInches: 24,
      longestEdgeInches: 30,
      linkedProjects: [
        {
          group: null,
          id: "proj-1",
          overCount: 2,
          chart: { id: "chart-1", name: "Dragon Queen", stitchesWide: 200, stitchesHigh: 150 },
        },
      ],
    });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    // 14ct over two behaves like 7ct: 200/7+6 = 34.6" x 150/7+6 = 27.5", so 24x30 is short.
    expect(screen.getByText('34.6" x 27.5"')).toBeInTheDocument();
    expect(screen.getByText("Too small")).toBeInTheDocument();
  });

  it("says on the fabric page when the project is stitched over two", () => {
    const fabric = makeFabricWithProjects({
      shortestEdgeInches: 40,
      longestEdgeInches: 50,
      linkedProjects: [
        {
          group: null,
          id: "proj-1",
          overCount: 2,
          chart: { id: "chart-1", name: "Dragon Queen", stitchesWide: 200, stitchesHigh: 150 },
        },
      ],
    });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    expect(screen.getByText(/stitched over 2/i)).toBeInTheDocument();
    expect(screen.getByText(/works like 7/)).toBeInTheDocument();
  });

  it("says nothing about over-count when the project is stitched over one", () => {
    const fabric = makeFabricWithProjects({
      shortestEdgeInches: 24,
      longestEdgeInches: 30,
      linkedProjects: [
        {
          group: null,
          id: "proj-1",
          overCount: 1,
          chart: { id: "chart-1", name: "Dragon Queen", stitchesWide: 200, stitchesHigh: 150 },
        },
      ],
    });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    expect(screen.queryByText(/stitched over 2/i)).not.toBeInTheDocument();
    expect(screen.getByText("Fits")).toBeInTheDocument();
  });

  it("does not render size calculator when project has no stitch dimensions", () => {
    const fabric = makeFabricWithProjects({
      linkedProjects: [
        {
          group: null,
          id: "proj-1",
          overCount: 1,
          chart: { id: "chart-1", name: "Dragon Queen", stitchesWide: 0, stitchesHigh: 0 },
        },
      ],
    });
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    expect(screen.queryByText("Fits")).not.toBeInTheDocument();
    expect(screen.queryByText("Too small")).not.toBeInTheDocument();
    expect(screen.queryByText("Size Calculator")).not.toBeInTheDocument();
  });

  describe("a piece several projects are on", () => {
    const TRIO = { id: "trio", name: "Day of the Dead Trio" };
    const on = (name: string, group: typeof TRIO | null = TRIO) => ({
      id: name,
      overCount: 1,
      group,
      chart: { id: `${name}-chart`, name, stitchesWide: 64, stitchesHigh: 50 },
    });
    const open = (linkedProjects: FabricWithProjects["linkedProjects"]) =>
      render(
        <FabricDetail
          fabric={makeFabricWithProjects({ linkedProjects })}
          fabricBrands={mockBrands}
          projects={mockProjects}
        />,
      );

    it("lists them all as links, with a link to their shared page", () => {
      open([on("Skull"), on("Marigolds"), on("Guitar")]);

      expect(screen.getByText("Linked Projects")).toBeInTheDocument();
      for (const name of ["Skull", "Marigolds", "Guitar"]) {
        expect(screen.getByRole("link", { name })).toHaveAttribute("href", `/charts/${name}-chart`);
      }
      expect(screen.getByRole("link", { name: "Day of the Dead Trio" })).toHaveAttribute(
        "href",
        "/charts/shared/trio",
      );
    });

    it("names no shared projects once they do not all share", () => {
      open([on("Skull"), on("Guitar", null)]);

      expect(screen.getByRole("link", { name: "Guitar" })).toBeInTheDocument();
      expect(screen.queryByText(/Shared projects/)).not.toBeInTheDocument();
    });

    it("gives no verdict on fit", () => {
      open([on("Skull"), on("Guitar")]);

      expect(screen.queryByText(/Size Calculator/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Fits|Too small/)).not.toBeInTheDocument();
    });

    describe("Sizes", () => {
      // 126 x 70 stitches on 14 count over 1 are 9 x 5 inches; 64 x 50 are 4.6 x 3.6
      const wide = on("Wide");
      wide.chart.stitchesWide = 126;
      wide.chart.stitchesHigh = 70;
      const unsized = on("Unsized");
      unsized.chart.stitchesWide = 0;

      const drawing = () => within(screen.getByRole("group", { name: /drawn to one scale/ }));
      const designs = () => drawing().getAllByRole("listitem");
      const sizeOf = (shape: HTMLElement) => [
        parseFloat(shape.style.width),
        parseFloat(shape.style.height),
      ];

      it("says each design's stitched size, and that whether they fit is hers to judge", () => {
        open([wide, { ...on("Skull"), overCount: 2 }]);

        expect(screen.getByRole("heading", { name: "Sizes" })).toBeVisible();
        expect(screen.getByText(/that is yours to judge/)).toBeVisible();
        // Over 2 on 14 count is 7 stitches to the inch: 64 and 50 are 9.14 and 7.14 inches
        expect(designs().map((row) => row.textContent)).toEqual([
          'Wide9.0" x 5.0"',
          'Skull9.2" x 7.2"',
        ]);
      });

      it("draws the piece and every design at one scale", () => {
        open([wide, on("Skull")]);

        const piece = sizeOf(drawing().getByTestId("piece-to-scale"));
        const [first, second] = drawing().getAllByTestId("design-to-scale").map(sizeOf);
        // The piece is 18 x 24 inches
        expect(first[0] / piece[0]).toBeCloseTo(9 / 18);
        expect(first[1] / piece[1]).toBeCloseTo(5 / 24);
        expect(second[0] / piece[0]).toBeCloseTo(64 / 14 / 18);
        expect(second[1] / piece[1]).toBeCloseTo(50 / 14 / 24);
      });

      it("names a design with no width recorded instead of drawing it", () => {
        open([wide, unsized]);

        expect(designs()).toHaveLength(1);
        expect(
          screen.getByText("Not drawn, with no width and height recorded: Unsized."),
        ).toBeVisible();
      });

      it("draws the piece alone when no design has a size", () => {
        open([unsized, { ...unsized, id: "Other", chart: { ...unsized.chart, name: "Other" } }]);

        expect(screen.getByTestId("piece-to-scale")).toHaveTextContent('This piece18" x 24"');
        expect(screen.queryByTestId("design-to-scale")).not.toBeInTheDocument();
        expect(screen.getByText(/Unsized and Other\.$/)).toBeVisible();
      });

      it("draws the designs alone when the piece is not measured", () => {
        render(
          <FabricDetail
            fabric={makeFabricWithProjects({
              linkedProjects: [wide, on("Skull")],
              longestEdgeInches: 0,
            })}
            fabricBrands={mockBrands}
            projects={mockProjects}
          />,
        );

        expect(screen.getAllByTestId("design-to-scale")).toHaveLength(2);
        expect(screen.queryByTestId("piece-to-scale")).not.toBeInTheDocument();
        expect(screen.getByText(/This piece isn't measured yet/)).toBeVisible();
      });

      it("keeps the Size Calculator for a piece with one project", () => {
        open([wide]);

        expect(screen.getByRole("heading", { name: "Size Calculator" })).toBeVisible();
        expect(screen.queryByRole("heading", { name: "Sizes" })).not.toBeInTheDocument();
      });
    });

    it("names them all before it is deleted", async () => {
      open([on("Skull"), on("Marigolds"), on("Guitar")]);

      await userEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect(
        screen.getByText(
          'Delete "White Aida 14ct"? This will unlink it from Skull, Marigolds and Guitar.',
        ),
      ).toBeInTheDocument();
    });
  });

  it("says nothing about a project when it deletes a piece none is on", async () => {
    render(
      <FabricDetail
        fabric={makeFabricWithProjects()}
        fabricBrands={mockBrands}
        projects={mockProjects}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.getByText('Delete "White Aida 14ct"?')).toBeInTheDocument();
  });

  it("shows edit and delete buttons", () => {
    const fabric = makeFabricWithProjects();
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    expect(screen.getByRole("button", { name: /Edit/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Delete/i })).toBeInTheDocument();
  });

  it("shows breadcrumb with link back to /fabric", () => {
    const fabric = makeFabricWithProjects();
    render(<FabricDetail fabric={fabric} fabricBrands={mockBrands} projects={mockProjects} />);

    const breadcrumbLink = screen.getByRole("link", { name: "Fabric" });
    expect(breadcrumbLink).toHaveAttribute("href", "/fabric");
  });
});
