import { describe, it, expect, vi } from "vitest";
import { createMockTotal } from "@/__tests__/mocks";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import { ProjectAccordion } from "./project-accordion";
import type { ShoppingCartProject, ShoppingSupplyNeed } from "@/types/dashboard";
import type { ShoppingGroup } from "./status-group";

vi.mock("next/image", () => ({
  default: ({ unoptimized, alt, ...props }: Record<string, unknown>) => (
    <img
      data-unoptimized={unoptimized ? "true" : undefined}
      alt={typeof alt === "string" ? alt : ""}
      {...props}
    />
  ),
}));

vi.mock("@/components/features/charts/status-badge", () => ({
  StatusBadge: ({ status }: { status: string }) => <span>{status}</span>,
}));

vi.mock("@/components/features/supplies/color-swatch", () => ({
  ColorSwatch: () => <span data-testid="swatch" />,
}));

vi.mock("@/lib/actions/chart-actions", () => ({ setKitUpFirst: vi.fn() }));

function makeProject(overrides?: Partial<ShoppingCartProject>): ShoppingCartProject {
  return {
    projectId: "p1",
    chartId: "c1",
    projectName: "Test Project",
    designerName: "Test Designer",
    coverThumbnailUrl: null,
    focalPointX: null,
    focalPointY: null,
    status: "IN_PROGRESS",
    threadCount: 5,
    beadCount: 0,
    specialtyCount: 0,
    fabricNeeded: false,
    hasFabric: true,
    kitUpFirst: false,
    canKitUpFirst: true,
    total: createMockTotal(0),
    ...overrides,
  } as ShoppingCartProject;
}

function makeThread(overrides?: Partial<ShoppingSupplyNeed>): ShoppingSupplyNeed {
  return {
    junctionId: "jt1",
    supplyId: "s1",
    brandName: "DMC",
    lineName: null,
    code: "310",
    colorName: "Black",
    hexColor: "#000000",
    quantityRequired: 3,
    quantityAcquired: 1,
    unit: "skeins",
    projectId: "p1",
    projectName: "Test Project",
    ...overrides,
  };
}

const defaultProps = {
  shared: [],
  selectedIds: new Set<string>(),
  threads: [],
  beads: [],
  specialty: [],
  fabrics: [],
  onToggle: vi.fn(),
  onSelectAll: vi.fn(),
  selectAllLabel: "Select all",
  onSelectGroup: vi.fn(),
  collapsedGroups: new Set<ShoppingGroup>(),
  onToggleGroup: vi.fn(),
  isSearchActive: false,
  selectedCount: 0,
  totalCount: 0,
  visibleCount: 0,
  visibleSelectedCount: 0,
  onUpdateAcquired: vi.fn(),
  pendingIds: new Set<string>(),
  failedIds: new Set<string>(),
};

describe("ProjectAccordion", () => {
  describe("Kit up first", () => {
    const projects = [
      makeProject({ projectId: "p1", projectName: "Plain", status: "KITTING" }),
      makeProject({ projectId: "p2", projectName: "Marked", status: "KITTING", kitUpFirst: true }),
      makeProject({ projectId: "p3", projectName: "Ran Short", kitUpFirst: true }),
    ];

    it("gathers the marked projects at the top, out of their status groups", () => {
      render(<ProjectAccordion {...defaultProps} projects={projects} imageUrls={{}} />);

      const groups = screen.getAllByRole("group");
      expect(within(groups[0]).getByText("Kit up first")).toBeInTheDocument();
      expect(within(groups[0]).getByText("Marked")).toBeInTheDocument();
      expect(within(groups[0]).getByText("Ran Short")).toBeInTheDocument();
      expect(within(groups[0]).queryByText("Plain")).toBeNull();
      expect(groups).toHaveLength(2);
      expect(within(groups[1]).getByText("Plain")).toBeInTheDocument();
      expect(screen.getAllByText("Marked")).toHaveLength(1);
    });

    it("ticks every marked project at once", async () => {
      const onSelectGroup = vi.fn();
      render(
        <ProjectAccordion
          {...defaultProps}
          onSelectGroup={onSelectGroup}
          projects={projects}
          imageUrls={{}}
        />,
      );

      await userEvent.click(
        screen.getByRole("button", { name: "Select all Kit up first projects" }),
      );

      expect(onSelectGroup).toHaveBeenCalledExactlyOnceWith(["p2", "p3"]);
    });

    it("has no group when nothing is marked, and no bag on a project fully kitted", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[
            projects[0],
            makeProject({ projectId: "p4", projectName: "Complete", canKitUpFirst: false }),
          ]}
          imageUrls={{}}
        />,
      );

      expect(screen.queryByText("Kit up first")).toBeNull();
      expect(screen.getByRole("button", { name: "Kit up Plain first" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Kit up Complete first" })).toBeNull();
    });
  });

  it("renders project thumbnail with unoptimized prop for presigned URLs", () => {
    const project = makeProject({ coverThumbnailUrl: "thumb-key" });
    render(
      <ProjectAccordion
        {...defaultProps}
        projects={[project]}
        imageUrls={{ "thumb-key": "https://r2.example.com/thumb.jpg" }}
      />,
    );

    const img = screen.getByRole("img", { name: "Test Project" });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://r2.example.com/thumb.jpg");
    expect(img).toHaveAttribute("data-unoptimized", "true");
  });

  it("renders placeholder when no thumbnail URL available", () => {
    render(<ProjectAccordion {...defaultProps} projects={[makeProject()]} imageUrls={{}} />);

    expect(screen.queryByRole("img", { name: "Test Project" })).not.toBeInTheDocument();
  });

  describe("Focal point", () => {
    it("applies objectPosition style to thumbnail when focal point is set", () => {
      const project = makeProject({
        coverThumbnailUrl: "thumb-key",
        focalPointX: 0.6,
        focalPointY: 0.2,
      });
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{ "thumb-key": "https://r2.example.com/thumb.jpg" }}
        />,
      );

      const img = screen.getByRole("img", { name: "Test Project" });
      expect(img).toHaveStyle({ objectPosition: "60% 20%" });
    });

    it("does not apply objectPosition when focal point is null", () => {
      const project = makeProject({
        coverThumbnailUrl: "thumb-key",
        focalPointX: null,
        focalPointY: null,
      });
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{ "thumb-key": "https://r2.example.com/thumb.jpg" }}
        />,
      );

      const img = screen.getByRole("img", { name: "Test Project" });
      expect(img.style.objectPosition).toBeFalsy();
    });
  });

  describe("Status grouping", () => {
    const kittingProject = makeProject({
      projectId: "pk1",
      projectName: "Kitting Project",
      status: "KITTING",
    });
    const stitchingProject = makeProject({
      projectId: "ps1",
      projectName: "Stitching Project",
      status: "IN_PROGRESS",
    });
    const unstartedProject = makeProject({
      projectId: "pu1",
      projectName: "Unstarted Project",
      status: "UNSTARTED",
    });

    it("projects render within StatusGroup wrappers, not as a flat list", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[kittingProject, stitchingProject]}
          imageUrls={{}}
          totalCount={2}
          visibleCount={2}
        />,
      );

      const groups = screen.getAllByRole("group");
      expect(groups.length).toBeGreaterThanOrEqual(2);
    });

    it("status groups appear in canonical order (Kitting, Stitching, On Hold, Unstarted, Ready)", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[unstartedProject, kittingProject, stitchingProject]}
          imageUrls={{}}
          totalCount={3}
          visibleCount={3}
        />,
      );

      const groups = screen.getAllByRole("group");
      const labels = groups.map((g) => g.getAttribute("aria-labelledby"));

      const kittingIdx = labels.indexOf("group-KITTING");
      const stitchingIdx = labels.indexOf("group-IN_PROGRESS");
      const unstartedIdx = labels.indexOf("group-UNSTARTED");

      expect(kittingIdx).toBeLessThan(stitchingIdx);
      expect(stitchingIdx).toBeLessThan(unstartedIdx);
    });

    it("status groups with zero projects are not rendered", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[kittingProject]}
          imageUrls={{}}
          totalCount={1}
          visibleCount={1}
        />,
      );

      expect(screen.queryByText("Stitching")).not.toBeInTheDocument();
      expect(screen.queryByText("Unstarted")).not.toBeInTheDocument();
    });

    it("clicking 'Select all' on a status group selects all projects in that group", async () => {
      const selectGroup = vi.fn();
      const user = userEvent.setup();
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[kittingProject, stitchingProject]}
          imageUrls={{}}
          onSelectGroup={selectGroup}
          totalCount={2}
          visibleCount={2}
        />,
      );

      const selectAllButtons = screen.getAllByRole("button", { name: /Select all.*projects/ });
      await user.click(selectAllButtons[0]);

      expect(selectGroup).toHaveBeenCalled();
    });

    it("all groups start expanded", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[kittingProject, stitchingProject]}
          imageUrls={{}}
          totalCount={2}
          visibleCount={2}
        />,
      );

      expect(screen.getByText("Kitting Project")).toBeInTheDocument();
      expect(screen.getByText("Stitching Project")).toBeInTheDocument();
    });

    it("clicking a group header toggles its collapsed state", async () => {
      const toggleGroup = vi.fn();
      const user = userEvent.setup();
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[kittingProject]}
          imageUrls={{}}
          onToggleGroup={toggleGroup}
          totalCount={1}
          visibleCount={1}
        />,
      );

      const toggleBtn = document.getElementById("group-KITTING");
      expect(toggleBtn).toBeInTheDocument();
      await user.click(toggleBtn!);

      expect(toggleGroup).toHaveBeenCalledWith("KITTING");
    });

    it('shows empty state "No projects match your search" when search filters all projects', () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[]}
          imageUrls={{}}
          isSearchActive={true}
          totalCount={3}
          visibleCount={0}
        />,
      );

      expect(screen.getByText("No projects match your search")).toBeInTheDocument();
    });
  });

  describe("Expand/collapse detail rendering", () => {
    it("opens an unticked project to what it needs, and a quantity can be changed there", async () => {
      const user = userEvent.setup();
      const onUpdateAcquired = vi.fn();
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject({ fabricNeeded: true, hasFabric: false })]}
          imageUrls={{}}
          threads={[makeThread()]}
          fabrics={[
            {
              projectId: "p1",
              projectName: "Test Project",
              stitchesWide: 200,
              stitchesHigh: 150,
              hasFabric: false,
              fabricName: null,
            },
          ]}
          onUpdateAcquired={onUpdateAcquired}
        />,
      );

      await user.click(screen.getByRole("button", { name: /Expand Test Project supplies/ }));

      expect(screen.getByRole("checkbox", { name: "Select Test Project" })).not.toBeChecked();
      expect(screen.getByText("DMC 310")).toBeInTheDocument();
      expect(screen.getByText("Needs fabric")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Increment quantity" }));

      expect(onUpdateAcquired).toHaveBeenCalledWith("thread", "jt1", 2);
    });

    it("names only ticked projects as also needing a colour", async () => {
      const user = userEvent.setup();
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject()]}
          imageUrls={{}}
          selectedIds={new Set(["p2"])}
          threads={[
            makeThread(),
            makeThread({ junctionId: "jt2", projectId: "p2", projectName: "Ticked One" }),
            makeThread({ junctionId: "jt3", projectId: "p3", projectName: "Unticked One" }),
          ]}
        />,
      );

      await user.click(screen.getByRole("button", { name: /Expand Test Project supplies/ }));

      expect(screen.getByText("Also in Ticked One")).toBeInTheDocument();
    });

    it("shows supply details when expanded and selected with thread data", async () => {
      const user = userEvent.setup();
      const project = makeProject({ projectId: "p1", status: "IN_PROGRESS" });
      const threads = [
        {
          junctionId: "jt1",
          supplyId: "s1",
          brandName: "DMC",
          lineName: null,
          code: "310",
          colorName: "Black",
          hexColor: "#000000",
          quantityRequired: 3,
          quantityAcquired: 1,
          unit: "skeins",
          projectId: "p1",
          projectName: "Test Project",
        },
      ];
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{}}
          selectedIds={new Set(["p1"])}
          threads={threads}
          totalCount={1}
          visibleCount={1}
          selectedCount={1}
          visibleSelectedCount={1}
        />,
      );

      const expandBtn = screen.getByRole("button", {
        name: /Expand Test Project supplies/,
      });
      await user.click(expandBtn);

      expect(screen.getByText(/Threads/)).toBeInTheDocument();
      expect(screen.getByText("DMC 310")).toBeInTheDocument();
    });

    it("keeps the swatch for a colour with no published value", async () => {
      const user = userEvent.setup();
      const project = makeProject({ projectId: "p1", status: "IN_PROGRESS" });
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{}}
          selectedIds={new Set(["p1"])}
          threads={[
            {
              junctionId: "jt1",
              supplyId: "s1",
              brandName: "Kreinik",
              lineName: null,
              code: "002",
              colorName: "Gold",
              hexColor: null,
              quantityRequired: 1,
              quantityAcquired: 0,
              unit: "spools",
              projectId: "p1",
              projectName: "Test Project",
            },
          ]}
          totalCount={1}
          visibleCount={1}
          selectedCount={1}
          visibleSelectedCount={1}
        />,
      );

      await user.click(screen.getByRole("button", { name: /Expand Test Project supplies/ }));

      expect(screen.getByTestId("swatch")).toBeInTheDocument();
    });

    it("marks a discontinued bead with the word and its note, and still lists its need", async () => {
      const user = userEvent.setup();
      const project = makeProject({ projectId: "p1", status: "IN_PROGRESS" });
      const bead = {
        brandName: "Mill Hill",
        lineName: null,
        hexColor: null,
        quantityRequired: 1,
        quantityAcquired: 0,
        unit: "packs",
        projectId: "p1",
        projectName: "Test Project",
      };
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{}}
          selectedIds={new Set(["p1"])}
          beads={[
            {
              ...bead,
              junctionId: "jb-02044",
              supplyId: "b-02044",
              code: "02044",
              colorName: "Allspice",
              discontinued: true,
              substituteNote: "Try 02038",
            },
            {
              ...bead,
              junctionId: "jb-00123",
              supplyId: "b-00123",
              code: "00123",
              colorName: "Red",
              discontinued: false,
              substituteNote: null,
            },
          ]}
          totalCount={1}
          visibleCount={1}
          selectedCount={1}
          visibleSelectedCount={1}
        />,
      );

      await user.click(screen.getByRole("button", { name: /Expand Test Project supplies/ }));

      expect(screen.getAllByText("Discontinued")).toHaveLength(1);
      expect(screen.getByText("Try 02038")).toBeInTheDocument();
      expect(screen.getByText("Beads (2)")).toBeInTheDocument();
    });

    it("marks a discontinued thread with the word and its note, and still lists its need", async () => {
      const user = userEvent.setup();
      const project = makeProject({ projectId: "p1", status: "IN_PROGRESS" });
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{}}
          selectedIds={new Set(["p1"])}
          threads={[
            {
              junctionId: "jt-3887",
              supplyId: "t-3887",
              brandName: "DMC",
              lineName: null,
              code: "3887",
              colorName: "Ultra Light Lavender",
              hexColor: "#C8C8F0",
              discontinued: true,
              substituteNote: "Usual swap: 3837 or 208",
              quantityRequired: 2,
              quantityAcquired: 0,
              unit: "skeins",
              projectId: "p1",
              projectName: "Test Project",
            },
            {
              junctionId: "jt-310",
              supplyId: "t-310",
              brandName: "DMC",
              lineName: null,
              code: "310",
              colorName: "Black",
              hexColor: "#000000",
              discontinued: false,
              substituteNote: null,
              quantityRequired: 1,
              quantityAcquired: 0,
              unit: "skeins",
              projectId: "p1",
              projectName: "Test Project",
            },
          ]}
          totalCount={1}
          visibleCount={1}
          selectedCount={1}
          visibleSelectedCount={1}
        />,
      );

      await user.click(screen.getByRole("button", { name: /Expand Test Project supplies/ }));

      expect(screen.getAllByText("Discontinued")).toHaveLength(1);
      expect(screen.getByText("Usual swap: 3837 or 208")).toBeInTheDocument();
      expect(screen.getByText("Threads (2)")).toBeInTheDocument();
    });

    it("names a several-line brand's line between the brand and the code", async () => {
      const user = userEvent.setup();
      const project = makeProject({ projectId: "p1", status: "IN_PROGRESS" });
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{}}
          selectedIds={new Set(["p1"])}
          threads={[
            {
              junctionId: "jt1",
              supplyId: "s1",
              brandName: "Kreinik",
              lineName: "Fine #8 Braid",
              code: "002",
              colorName: "Gold",
              hexColor: "#C9A43A",
              quantityRequired: 1,
              quantityAcquired: 0,
              unit: "skeins",
              projectId: "p1",
              projectName: "Test Project",
            },
          ]}
          totalCount={1}
          visibleCount={1}
          selectedCount={1}
          visibleSelectedCount={1}
        />,
      );

      await user.click(screen.getByRole("button", { name: /Expand Test Project supplies/ }));

      expect(screen.getByText("Kreinik · Fine #8 Braid 002")).toBeInTheDocument();
    });

    it("shows a thread line whose need is unknown as Unknown, still to buy", async () => {
      const user = userEvent.setup();
      const project = makeProject({ projectId: "p1", status: "KITTING", threadCount: 1 });
      const threads = [
        {
          junctionId: "jt-u",
          supplyId: "s-u",
          brandName: "Kreinik",
          lineName: null,
          code: "001",
          colorName: "Silver",
          hexColor: "#c0c0c0",
          quantityRequired: null,
          quantityAcquired: 4,
          unit: "skeins",
          projectId: "p1",
          projectName: "Test Project",
        },
      ];
      const { container } = render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{}}
          selectedIds={new Set(["p1"])}
          threads={threads}
          totalCount={1}
          visibleCount={1}
          selectedCount={1}
          visibleSelectedCount={1}
        />,
      );

      await user.click(screen.getByRole("button", { name: /Expand Test Project supplies/ }));

      expect(screen.getByRole("button", { name: /click to edit/ })).toHaveTextContent("4/Unknown");
      // Skeins bought against an unknown need never make the line read as in hand.
      expect(container.querySelector(".bg-selected")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Increment quantity" })).toBeEnabled();
      expect(screen.getByText(/1 item needed/)).toBeInTheDocument();
    });

    it("says a colour's need is only so far, and why, while its parts are not all counted", async () => {
      const user = userEvent.setup();
      const soFar = "2 of its 3 parts counted. More may be needed.";
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject()]}
          imageUrls={{}}
          threads={[makeThread({ quantityRequired: 2, quantityAcquired: 2, soFar })]}
        />,
      );

      expect(screen.getByText("1 item needed")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Expand Test Project supplies" }));

      expect(screen.getByRole("button", { name: /click to edit/ })).toHaveTextContent("2/2 so far");
      expect(screen.getByText(soFar)).toBeInTheDocument();
    });

    it("shows empty supply message when expanded and selected with no supplies", async () => {
      const user = userEvent.setup();
      const project = makeProject({
        projectId: "p1",
        status: "IN_PROGRESS",
        threadCount: 0,
        beadCount: 0,
        specialtyCount: 0,
        fabricNeeded: false,
      });
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[project]}
          imageUrls={{}}
          selectedIds={new Set(["p1"])}
          totalCount={1}
          visibleCount={1}
          selectedCount={1}
          visibleSelectedCount={1}
        />,
      );

      const expandBtn = screen.getByRole("button", {
        name: /Expand Test Project supplies/,
      });
      await user.click(expandBtn);

      expect(screen.getByText("No supply data for this project")).toBeInTheDocument();
    });
  });

  describe("What is left to buy", () => {
    const bought = { quantityRequired: 2, quantityAcquired: 2 };

    it("counts only what is still to buy, the fabric included", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject({ threadCount: 3, fabricNeeded: true, hasFabric: false })]}
          imageUrls={{}}
          threads={[
            makeThread(),
            makeThread({ junctionId: "jt2", supplyId: "s2", ...bought }),
            makeThread({ junctionId: "jt3", supplyId: "s3", ...bought }),
          ]}
        />,
      );

      expect(screen.getByText(/\b2 items needed/)).toBeInTheDocument();
    });

    it("says all bought when nothing is left", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject({ threadCount: 1 })]}
          imageUrls={{}}
          threads={[makeThread(bought)]}
        />,
      );

      expect(screen.getByText("all bought")).toBeInTheDocument();
      expect(screen.queryByText(/needed/)).not.toBeInTheDocument();
    });

    it("does not say all bought while a chart of unknown size has no fabric", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject({ threadCount: 1, fabricNeeded: false, hasFabric: false })]}
          imageUrls={{}}
          threads={[makeThread(bought)]}
        />,
      );

      expect(screen.getByText("all bought but the fabric")).toBeInTheDocument();
    });
  });

  describe("Size", () => {
    it("shows the stitch count and the size tag", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject({ total: createMockTotal(12500) })]}
          imageUrls={{}}
        />,
      );

      expect(screen.getByText("12,500 stitches")).toBeInTheDocument();
      expect(screen.getByText("Medium")).toBeInTheDocument();
    });

    it("works the count out from width and height when none was entered", () => {
      render(
        <ProjectAccordion
          {...defaultProps}
          projects={[makeProject({ total: createMockTotal(30000, { approximate: true }) })]}
          imageUrls={{}}
        />,
      );

      expect(screen.getByText("30,000 stitches (approx.)")).toBeInTheDocument();
      expect(screen.getByText("Large")).toBeInTheDocument();
    });

    it("shows neither when the size is unknown", () => {
      render(<ProjectAccordion {...defaultProps} projects={[makeProject()]} imageUrls={{}} />);

      expect(screen.queryByText(/stitches/)).not.toBeInTheDocument();
      expect(screen.queryByText("Mini")).not.toBeInTheDocument();
    });
  });
});
