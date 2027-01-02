import { describe, it, expect, vi } from "vitest";
import { toast } from "sonner";
import { act, render, screen, fireEvent, waitFor, within } from "@/__tests__/test-utils";
import type { FabricRequirementRow } from "@/types/session";
import type { SharedPiece } from "@/types/shared-projects";
import { FabricRequirementsTab } from "./fabric-requirements-tab";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// Mock server action
vi.mock("@/lib/actions/pattern-dive-actions", () => ({
  assignFabricToProject: vi.fn().mockResolvedValue({ success: true }),
}));

// Mock next/link
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function makeRow(overrides: Partial<FabricRequirementRow> = {}): FabricRequirementRow {
  return {
    chartId: "chart-1",
    projectId: "project-1",
    chartName: "Test Pattern",
    isFormalKit: false,
    coverThumbnailUrl: null,
    designerName: "Test Designer",
    stitchesWide: 200,
    stitchesHigh: 300,
    totalStitches: 60000,
    fabricCount: 14,
    overCount: 1,
    fabricName: null,
    fabricId: null,
    requiredWidth: 20.3,
    requiredHeight: 27.4,
    assignedFabric: null,
    matchingFabrics: [],
    overOneOnlyFabrics: [],
    unmeasuredCandidateCount: 0,
    sharedPieces: [],
    isOnSharedPiece: false,
    ...overrides,
  };
}

const onPiece = (name: string) => ({
  id: name,
  name,
  stitchesWide: 64,
  stitchesHigh: 50,
  overCount: 2,
});
const antiqueWhite: SharedPiece = {
  id: "fab-shared",
  name: "Antique White",
  brand: "Sample Brand",
  count: 28,
  type: "Evenweave",
  shortestEdgeInches: 18,
  longestEdgeInches: 27,
  projects: [onPiece("Sugar Skull"), onPiece("Marigolds")],
};

describe("FabricRequirementsTab", () => {
  it("renders project rows with fabric size requirements", () => {
    const rows = [makeRow()];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    expect(screen.getByText("Test Pattern")).toBeInTheDocument();
    expect(screen.getByText("200 x 300 stitches")).toBeInTheDocument();
  });

  describe("a formal kit with no fabric linked (KIT-008)", () => {
    const kit = makeRow({ chartName: "Boxed Kit", isFormalKit: true });

    it("is not among the projects that need fabric", () => {
      render(<FabricRequirementsTab rows={[makeRow(), kit]} imageUrls={{}} />);

      expect(screen.getByText("Test Pattern")).toBeInTheDocument();
      expect(screen.queryByText("Boxed Kit")).not.toBeInTheDocument();
      expect(screen.getByText("1 project")).toBeInTheDocument();
    });

    it("reads as having its fabric under All Projects, and never says what to buy", () => {
      render(<FabricRequirementsTab rows={[kit]} imageUrls={{}} />);
      fireEvent.click(screen.getByText("All Projects"));

      expect(screen.getByText("Fabric in the kit")).toBeInTheDocument();
      expect(screen.queryByText("Needs fabric")).not.toBeInTheDocument();

      fireEvent.click(screen.getByText("Boxed Kit"));
      expect(screen.getByText("This project's fabric came in its kit.")).toBeInTheDocument();
      expect(screen.queryByText(/know what to buy/)).not.toBeInTheDocument();
    });
  });

  it("KIT-008: says a kit's fabric is in the kit even when a stash piece would fit it", () => {
    const piece = {
      id: "f1",
      name: "White Aida",
      brandName: "Zweigart",
      count: 14,
      shortestEdgeInches: 40,
      longestEdgeInches: 40,
    };
    const kit = makeRow({ chartName: "Boxed Kit", isFormalKit: true, matchingFabrics: [piece] });
    render(<FabricRequirementsTab rows={[kit]} imageUrls={{}} />);
    fireEvent.click(screen.getByText("All Projects"));
    fireEvent.click(screen.getByText("Boxed Kit"));

    expect(screen.getByText("This project's fabric came in its kit.")).toBeInTheDocument();
    expect(screen.getByText("White Aida")).toBeInTheDocument();
  });

  it("shows the required size per count, margin included, in the row summary", () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    // 200/14+6 = 20.2857…" x 300/14+6 = 27.4285…", each rounded up to the tenth
    expect(screen.getByText('20.3" x 27.5"')).toBeInTheDocument();
    // 200/18+6 = 17.111…" x 300/18+6 = 22.666…"
    expect(screen.getByText('17.2" x 22.7"')).toBeInTheDocument();
  });

  it("size reference table lists design size and size with margins for each count", async () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));
    fireEvent.click(screen.getByText("Size Reference — All Counts"));

    expect(screen.getByText("28 count")).toBeInTheDocument();
    // 28ct design 200/28 x 300/28, rounded up, then the same plus the 6" margin
    expect(screen.getByText('7.2" x 10.8"')).toBeInTheDocument();
    expect(screen.getByText('13.2" x 16.8"')).toBeInTheDocument();
  });

  it("size reference table lists the same counts as the fabric picker (FAB-008)", () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));
    fireEvent.click(screen.getByText("Size Reference — All Counts"));

    const countCells = screen.getAllByText(/^\d+ count$/);
    expect(countCells.map((cell) => cell.textContent)).toEqual([
      "14 count",
      "16 count",
      "18 count",
      "20 count",
      "22 count",
      "25 count",
      "28 count",
      "30 count",
      "32 count",
      "36 count",
      "40 count",
    ]);
  });

  it("row summary for an over-one project shows 14, 18 and 25", () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    const labels = screen.getAllByText(/^\d+ct$/).map((label) => label.textContent);
    expect(labels).toEqual(["14ct", "18ct", "25ct"]);
  });

  it("row summary for an over-two project shows 28, 32 and 36 worked over two", () => {
    render(<FabricRequirementsTab rows={[makeRow({ overCount: 2 })]} imageUrls={{}} />);

    const labels = screen.getAllByText(/^\d+ct$/).map((label) => label.textContent);
    expect(labels).toEqual(["28ct", "32ct", "36ct"]);
    // 28ct over two works like 14: 200/14+6 = 20.2857…" x 300/14+6 = 27.4285…"
    expect(screen.getByText('20.3" x 27.5"')).toBeInTheDocument();
    // 32ct over two works like 16: 200/16+6 = 18.5" x 300/16+6 = 24.75"
    expect(screen.getByText('18.5" x 24.8"')).toBeInTheDocument();
    // 36ct over two works like 18: 200/18+6 = 17.111…" x 300/18+6 = 22.666…"
    expect(screen.getByText('17.2" x 22.7"')).toBeInTheDocument();
  });

  it("says on the row when a project is stitched over two", () => {
    render(<FabricRequirementsTab rows={[makeRow({ overCount: 2 })]} imageUrls={{}} />);

    expect(screen.getByText(/stitched over 2/)).toBeInTheDocument();
  });

  it("says nothing about over-count for an over-one project", () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    expect(screen.queryByText(/stitched over 2/)).not.toBeInTheDocument();
    expect(screen.getByText("200 x 300 stitches")).toBeInTheDocument();
  });

  it("size reference table keeps the counts Beth buys and labels what each one works out to", async () => {
    render(<FabricRequirementsTab rows={[makeRow({ overCount: 2 })]} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));
    fireEvent.click(screen.getByText("Size Reference — All Counts"));

    // The row is still the count on the label of the fabric she buys...
    expect(screen.getByText("28 count")).toBeInTheDocument();
    // ...and it says what that works out to when stitched over two.
    expect(screen.getByText("works like 14")).toBeInTheDocument();
    // 28ct over two = 14ct: design 200/14 x 300/14, then the same plus the 6" margin
    const row28 = within(screen.getByText("28 count").closest("tr")!);
    expect(row28.getByText('14.3" x 21.5"')).toBeInTheDocument();
    expect(row28.getByText('20.3" x 27.5"')).toBeInTheDocument();
  });

  it("size reference table rounds both columns up, so they differ by the 6 inch margin", () => {
    render(
      <FabricRequirementsTab
        rows={[makeRow({ stitchesWide: 300, stitchesHigh: 300 })]}
        imageUrls={{}}
      />,
    );

    fireEvent.click(screen.getByText("Test Pattern"));
    fireEvent.click(screen.getByText("Size Reference — All Counts"));

    // 300/36 = 8.333…"
    const row36 = within(screen.getByText("36 count").closest("tr")!);
    expect(row36.getByText('8.4" x 8.4"')).toBeInTheDocument();
    expect(row36.getByText('14.4" x 14.4"')).toBeInTheDocument();
  });

  it("size reference table adds no over-count label for an over-one project", async () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));
    fireEvent.click(screen.getByText("Size Reference — All Counts"));

    expect(screen.queryByText(/works like/)).not.toBeInTheDocument();
  });

  it("shows info banner about 3 inch margins", () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    expect(screen.getByText(/3" margins/)).toBeInTheDocument();
    expect(screen.getByText(/framing allowance/)).toBeInTheDocument();
  });

  it("renders filter toggle with Needs Fabric active by default", () => {
    const rows = [
      makeRow({ chartId: "c1", assignedFabric: null }),
      makeRow({
        chartId: "c2",
        chartName: "Assigned Pattern",
        assignedFabric: {
          id: "f1",
          name: "Aida 14ct",
          brandName: "DMC",
          count: 14,
          shortestEdgeInches: 18,
          longestEdgeInches: 24,
        },
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    // "Needs Fabric" is active so only unassigned projects show
    expect(screen.getByText("Test Pattern")).toBeInTheDocument();
    expect(screen.queryByText("Assigned Pattern")).not.toBeInTheDocument();
  });

  it("shows all projects when All Projects filter selected", () => {
    const rows = [
      makeRow({ chartId: "c1" }),
      makeRow({
        chartId: "c2",
        chartName: "Assigned Pattern",
        assignedFabric: {
          id: "f1",
          name: "Aida 14ct",
          brandName: "DMC",
          count: 14,
          shortestEdgeInches: 24,
          longestEdgeInches: 30,
        },
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("All Projects"));

    expect(screen.getByText("Test Pattern")).toBeInTheDocument();
    expect(screen.getByText("Assigned Pattern")).toBeInTheDocument();
  });

  it("shows check icon (emerald) when fabric assigned and fits", () => {
    const rows = [
      makeRow({
        assignedFabric: {
          id: "f1",
          name: "Big Aida",
          brandName: "DMC",
          count: 14,
          shortestEdgeInches: 30,
          longestEdgeInches: 36,
        },
      }),
    ];
    // Show "All Projects" to see assigned ones
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);
    fireEvent.click(screen.getByText("All Projects"));

    const icon = screen.getByTestId("status-icon-chart-1");
    expect(icon).toBeInTheDocument();
    // SVG className is an SVGAnimatedString — use getAttribute
    expect(icon.getAttribute("class")).toContain("text-emerald");
  });

  it("shows AlertTriangle (amber) when fabric too small", () => {
    const rows = [
      makeRow({
        requiredWidth: 30,
        requiredHeight: 40,
        assignedFabric: {
          id: "f1",
          name: "Small Aida",
          brandName: "DMC",
          count: 14,
          shortestEdgeInches: 10,
          longestEdgeInches: 12,
        },
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);
    fireEvent.click(screen.getByText("All Projects"));

    const icon = screen.getByTestId("status-icon-chart-1");
    expect(icon.getAttribute("class")).toContain("text-amber");
  });

  it("shows Package icon (stone) when no fabric", () => {
    const rows = [makeRow({ assignedFabric: null })];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    const icon = screen.getByTestId("status-icon-chart-1");
    expect(icon.getAttribute("class")).toContain("text-stone");
  });

  it("expandable row shows matching fabrics from stash", () => {
    const rows = [
      makeRow({
        matchingFabrics: [
          {
            id: "fab-1",
            name: "White Aida",
            brandName: "DMC",
            count: 14,
            shortestEdgeInches: 24,
            longestEdgeInches: 30,
          },
        ],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    // Click to expand
    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText("White Aida")).toBeInTheDocument();
    expect(screen.getByText("Assign")).toBeInTheDocument();
  });

  it("Assign button calls assignFabricToProject", async () => {
    const { assignFabricToProject } = await import("@/lib/actions/pattern-dive-actions");

    const rows = [
      makeRow({
        matchingFabrics: [
          {
            id: "fab-1",
            name: "White Aida",
            brandName: "DMC",
            count: 14,
            shortestEdgeInches: 24,
            longestEdgeInches: 30,
          },
        ],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    // Click to expand
    fireEvent.click(screen.getByText("Test Pattern"));
    // Click Assign
    fireEvent.click(screen.getByText("Assign"));

    await waitFor(() => {
      expect(assignFabricToProject).toHaveBeenCalledWith("fab-1", "project-1");
    });
  });

  it("Assign button passes projectId (not chartId) to server action", async () => {
    const { assignFabricToProject } = await import("@/lib/actions/pattern-dive-actions");

    const rows = [
      makeRow({
        chartId: "chart-different",
        projectId: "project-correct",
        matchingFabrics: [
          {
            id: "fab-1",
            name: "White Aida",
            brandName: "DMC",
            count: 14,
            shortestEdgeInches: 24,
            longestEdgeInches: 30,
          },
        ],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));
    fireEvent.click(screen.getByText("Assign"));

    await waitFor(() => {
      expect(assignFabricToProject).toHaveBeenCalledWith("fab-1", "project-correct");
      expect(assignFabricToProject).not.toHaveBeenCalledWith("fab-1", "chart-different");
    });
  });

  describe("after assigning a fabric", () => {
    const whiteAida = {
      id: "fab-1",
      name: "White Aida",
      brandName: "Zweigart",
      count: 14,
      shortestEdgeInches: 24,
      longestEdgeInches: 30,
    };
    const creamLinen = { ...whiteAida, id: "fab-2", name: "Cream Linen" };

    it("offers the fabric again once it is back in the stash", async () => {
      const { rerender } = render(
        <FabricRequirementsTab
          rows={[makeRow({ matchingFabrics: [whiteAida, creamLinen] })]}
          imageUrls={{}}
        />,
      );
      fireEvent.click(screen.getByText("All Projects"));
      fireEvent.click(screen.getByText("Test Pattern"));
      await act(async () => {
        fireEvent.click(screen.getAllByText("Assign")[0]);
      });

      // The project now has the linen, so the refreshed list offers the Aida again
      rerender(
        <FabricRequirementsTab
          rows={[makeRow({ assignedFabric: creamLinen, matchingFabrics: [whiteAida] })]}
          imageUrls={{}}
        />,
      );

      expect(screen.queryByText("Assigned")).not.toBeInTheDocument();
      expect(screen.getByText("Assign")).toBeEnabled();
    });

    it("says why when the server refuses", async () => {
      const { assignFabricToProject } = await import("@/lib/actions/pattern-dive-actions");
      vi.mocked(assignFabricToProject).mockResolvedValueOnce({
        success: false,
        error: "Fabric is already assigned to another project",
      });
      render(
        <FabricRequirementsTab rows={[makeRow({ matchingFabrics: [whiteAida] })]} imageUrls={{}} />,
      );
      fireEvent.click(screen.getByText("Test Pattern"));

      fireEvent.click(screen.getByText("Assign"));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Fabric is already assigned to another project");
      });
      expect(screen.queryByText("Assigned")).not.toBeInTheDocument();
    });
  });

  it("renders chart thumbnail when imageUrls provides a URL", () => {
    const rows = [makeRow({ coverThumbnailUrl: "thumb-key-123" })];
    render(
      <FabricRequirementsTab
        rows={rows}
        imageUrls={{ "thumb-key-123": "https://example.com/thumb.jpg" }}
      />,
    );

    const img = screen.getByRole("img", { name: "Test Pattern" });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/thumb.jpg");
    expect(screen.queryByTestId("status-icon-chart-1")).not.toBeInTheDocument();
  });

  it("does not render thumbnail when no image URL available", () => {
    const rows = [makeRow({ coverThumbnailUrl: null })];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    expect(screen.queryByRole("img", { name: "Test Pattern" })).not.toBeInTheDocument();
  });

  it("says how many stash pieces have no size recorded", () => {
    const rows = [makeRow({ matchingFabrics: [], unmeasuredCandidateCount: 3 })];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText(/3 pieces in your stash have no size recorded/i)).toBeInTheDocument();
  });

  it("says it in the singular when exactly one piece has no size recorded", () => {
    const rows = [makeRow({ matchingFabrics: [], unmeasuredCandidateCount: 1 })];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText(/1 piece in your stash has no size recorded/i)).toBeInTheDocument();
  });

  it("says nothing about sizes when every stash piece has one", () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.queryByText(/no size recorded/i)).not.toBeInTheDocument();
  });

  it("shows a stash piece that fits only at over one, with the qualifier", () => {
    const rows = [
      makeRow({
        overCount: 2,
        overOneOnlyFabrics: [
          {
            id: "fab-2",
            name: "Almost Big Enough",
            brandName: "Zweigart",
            count: 28,
            shortestEdgeInches: 15,
            longestEdgeInches: 20,
          },
        ],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText("Almost Big Enough")).toBeInTheDocument();
    expect(screen.getByText(/fits if you stitch it over 1/i)).toBeInTheDocument();
  });

  it("does not offer to assign a piece that fits only at over one", () => {
    const rows = [
      makeRow({
        overCount: 2,
        matchingFabrics: [
          {
            id: "fab-1",
            name: "Roomy Linen",
            brandName: "Zweigart",
            count: 28,
            shortestEdgeInches: 30,
            longestEdgeInches: 40,
          },
        ],
        overOneOnlyFabrics: [
          {
            id: "fab-2",
            name: "Almost Big Enough",
            brandName: "Zweigart",
            count: 28,
            shortestEdgeInches: 15,
            longestEdgeInches: 20,
          },
        ],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText("Almost Big Enough")).toBeInTheDocument();
    expect(screen.getAllByText("Assign")).toHaveLength(1);
  });

  it("keeps a piece that fits only at over one out of the fabrics that fit", () => {
    const rows = [
      makeRow({
        overCount: 2,
        matchingFabrics: [],
        overOneOnlyFabrics: [
          {
            id: "fab-2",
            name: "Almost Big Enough",
            brandName: "Zweigart",
            count: 28,
            shortestEdgeInches: 15,
            longestEdgeInches: 20,
          },
        ],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText("Almost Big Enough")).toBeInTheDocument();
    expect(screen.queryByText("Fabrics That Fit")).not.toBeInTheDocument();
  });

  it("does not tell Beth to go buy fabric without pointing at the piece she already owns", () => {
    const rows = [
      makeRow({
        overCount: 2,
        matchingFabrics: [],
        overOneOnlyFabrics: [
          {
            id: "fab-2",
            name: "Almost Big Enough",
            brandName: "Zweigart",
            count: 28,
            shortestEdgeInches: 15,
            longestEdgeInches: 20,
          },
        ],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText(/See below for what would fit over 1/i)).toBeInTheDocument();
  });

  it("still just says to check the size reference when nothing in the stash is relevant", () => {
    const rows = [makeRow({ overCount: 2, matchingFabrics: [], overOneOnlyFabrics: [] })];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(
      screen.getByText(
        /No fabrics in your stash fit this project\. Check the size reference below/i,
      ),
    ).toBeInTheDocument();
  });

  it("says nothing about over one when no piece is in that state", () => {
    const rows = [
      makeRow({
        overCount: 2,
        matchingFabrics: [
          {
            id: "fab-1",
            name: "Roomy Linen",
            brandName: "Zweigart",
            count: 28,
            shortestEdgeInches: 30,
            longestEdgeInches: 40,
          },
        ],
        overOneOnlyFabrics: [],
      }),
    ];
    render(<FabricRequirementsTab rows={rows} imageUrls={{}} />);

    fireEvent.click(screen.getByText("Test Pattern"));

    expect(screen.getByText("Roomy Linen")).toBeInTheDocument();
    expect(screen.queryByText(/over 1/i)).not.toBeInTheDocument();
  });

  describe("a piece several projects are on", () => {
    const spare = {
      id: "fab-spare",
      name: "Roomy Linen",
      brandName: "Zweigart",
      count: 28,
      shortestEdgeInches: 30,
      longestEdgeInches: 40,
    };
    // 62 and 50 stitches over 2 on 28 count: 4.43 and 3.57 inches
    const guitar = makeRow({
      chartName: "Guitar",
      projectId: "guitar",
      stitchesWide: 62,
      stitchesHigh: 50,
      overCount: 2,
      requiredWidth: null,
      requiredHeight: null,
      sharedPieces: [antiqueWhite],
      matchingFabrics: [spare],
    });

    it.each([
      ["big enough", 40],
      ["too small", 1],
    ])("reads Shared piece with no verdict, though it is %s", (_which, edge) => {
      const row = makeRow({
        isOnSharedPiece: true,
        assignedFabric: { ...spare, shortestEdgeInches: edge, longestEdgeInches: edge },
      });
      render(<FabricRequirementsTab rows={[row]} imageUrls={{}} />);
      fireEvent.click(screen.getByText("All Projects"));

      expect(screen.getByText("Shared piece")).toBeInTheDocument();
      expect(screen.queryByText(/Fabric fits|Fabric too small/)).not.toBeInTheDocument();
      expect(screen.getByTestId("status-icon-chart-1")).toHaveClass("text-emerald-500");
    });

    it("is offered first, with who is on it and the design's size, and no verdict", () => {
      render(<FabricRequirementsTab rows={[guitar]} imageUrls={{}} />);
      expect(screen.getByText("Needs fabric")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Guitar"));

      expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual([
        "The piece its shared projects are on",
        "Fabrics That Fit",
      ]);
      expect(
        screen.getByText(
          'Sample Brand · 28ct Evenweave · 18" x 27" · with Sugar Skull and Marigolds',
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          `Guitar would be 4.5" x 3.6" on it, with no margin added. The app doesn't check a shared piece for fit.`,
        ),
      ).toBeInTheDocument();
    });

    it("is assigned from its own button", async () => {
      const { assignFabricToProject } = await import("@/lib/actions/pattern-dive-actions");
      render(<FabricRequirementsTab rows={[guitar]} imageUrls={{}} />);
      fireEvent.click(screen.getByText("Guitar"));
      fireEvent.click(screen.getByRole("button", { name: "Assign Antique White" }));

      await waitFor(() =>
        expect(assignFabricToProject).toHaveBeenCalledWith("fab-shared", "guitar"),
      );
    });

    it("gives the design's size on each when they are on more than one", () => {
      const aida = {
        ...antiqueWhite,
        id: "fab-aida",
        name: "White Aida",
        count: 20,
        projects: [onPiece("Castle")],
      };
      const row = { ...guitar, sharedPieces: [antiqueWhite, aida] };
      render(<FabricRequirementsTab rows={[row]} imageUrls={{}} />);
      fireEvent.click(screen.getByText("Guitar"));

      expect(screen.getByText("The pieces its shared projects are on")).toBeInTheDocument();
      expect(
        screen.getByText(
          `Guitar would be 4.5" x 3.6" on Antique White and 6.2" x 5.0" on White Aida, with no margin added. The app doesn't check a shared piece for fit.`,
        ),
      ).toBeInTheDocument();
    });

    it("is not offered to a project that shares with nothing", () => {
      render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);
      fireEvent.click(screen.getByText("Test Pattern"));

      expect(screen.queryByText(/shared/i)).not.toBeInTheDocument();
    });
  });

  it("renders empty state", () => {
    render(<FabricRequirementsTab rows={[]} imageUrls={{}} />);

    expect(screen.getByText(/All projects have fabric assigned/)).toBeInTheDocument();
  });

  it("shows formula hint text", () => {
    render(<FabricRequirementsTab rows={[makeRow()]} imageUrls={{}} />);

    expect(screen.getByText(/Formula:/)).toBeInTheDocument();
  });
});
