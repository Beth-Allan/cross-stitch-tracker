import { render, screen, userEvent } from "@/__tests__/test-utils";
import { describe, expect, it, vi } from "vitest";
import { SupplyOverview } from "./supply-overview";
import type { ShoppingSupplyNeed } from "@/types/dashboard";

function createMockSupplyNeed(overrides: Partial<ShoppingSupplyNeed> = {}): ShoppingSupplyNeed {
  return {
    junctionId: "junction-1",
    supplyId: "supply-1",
    brandName: "DMC",
    lineName: null,
    code: "310",
    colorName: "Black",
    hexColor: "#000000",
    quantityRequired: 3,
    quantityAcquired: 1,
    unit: "skein",
    projectId: "project-1",
    projectName: "Test Project",
    ...overrides,
  };
}

describe("SupplyOverview", () => {
  it("renders empty state when no supplies provided", () => {
    render(
      <SupplyOverview
        threads={[]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Select projects to see supply needs")).toBeInTheDocument();
  });

  it("renders thread section with supply info", () => {
    const threads = [createMockSupplyNeed()];
    render(
      <SupplyOverview
        threads={threads}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Threads")).toBeInTheDocument();
    expect(screen.getByText("DMC 310")).toBeInTheDocument();
  });

  it("names a several-line brand's line between the brand and the code", () => {
    render(
      <SupplyOverview
        threads={[
          createMockSupplyNeed(),
          createMockSupplyNeed({
            supplyId: "supply-k",
            junctionId: "junction-k",
            brandName: "Kreinik",
            lineName: "Very Fine #4 Braid",
            code: "002",
            colorName: "Gold",
          }),
        ]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );

    expect(screen.getByText("Kreinik · Very Fine #4 Braid 002")).toBeInTheDocument();
    expect(screen.getByText("DMC 310")).toBeInTheDocument();
  });

  it("marks a discontinued bead with the word and its note, and still adds up its need", () => {
    const allspice = {
      supplyId: "b-02044",
      brandName: "Mill Hill",
      code: "02044",
      colorName: "Allspice",
      discontinued: true,
      substituteNote: "Try 02038",
      quantityRequired: 1,
      quantityAcquired: 0,
      unit: "packs",
    };
    render(
      <SupplyOverview
        threads={[createMockSupplyNeed()]}
        beads={[
          createMockSupplyNeed({ ...allspice, junctionId: "j-a", projectId: "p-a" }),
          createMockSupplyNeed({ ...allspice, junctionId: "j-b", projectId: "p-b" }),
        ]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );

    expect(screen.getAllByText("Discontinued")).toHaveLength(1);
    expect(screen.getByText("Try 02038")).toBeInTheDocument();
    expect(screen.getByLabelText("0 of 2 acquired, click to edit")).toBeInTheDocument();
  });

  it("marks a discontinued thread with the word and its note, and still adds up its need", () => {
    const lavender = {
      supplyId: "t-3887",
      code: "3887",
      colorName: "Ultra Light Lavender",
      discontinued: true,
      substituteNote: "Usual swap: 3837 or 208",
      quantityRequired: 2,
      quantityAcquired: 0,
    };
    render(
      <SupplyOverview
        threads={[
          createMockSupplyNeed(),
          createMockSupplyNeed({ ...lavender, junctionId: "j-a", projectId: "p-a" }),
          createMockSupplyNeed({ ...lavender, junctionId: "j-b", projectId: "p-b" }),
        ]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );

    expect(screen.getAllByText("Discontinued")).toHaveLength(1);
    expect(screen.getByText("Usual swap: 3837 or 208")).toBeInTheDocument();
    expect(screen.getByLabelText("0 of 4 acquired, click to edit")).toBeInTheDocument();
  });

  it("finds a supply by its line's name", () => {
    render(
      <SupplyOverview
        threads={[
          createMockSupplyNeed(),
          createMockSupplyNeed({
            supplyId: "supply-k",
            junctionId: "junction-k",
            brandName: "Kreinik",
            lineName: "Very Fine #4 Braid",
            code: "002",
            colorName: "Gold",
          }),
        ]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery="braid"
        onSupplySearchChange={vi.fn()}
      />,
    );

    expect(screen.getByText("Kreinik · Very Fine #4 Braid 002")).toBeInTheDocument();
    expect(screen.queryByText("DMC 310")).not.toBeInTheDocument();
  });

  it("shows the empty swatch for a colour with no published value", () => {
    render(
      <SupplyOverview
        threads={[createMockSupplyNeed({ brandName: "Kreinik", code: "002", hexColor: null })]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("img", { name: "No published colour" })).toBeInTheDocument();
  });

  it("shows pending state only on targeted supply, not others", () => {
    const threads = [
      createMockSupplyNeed({ junctionId: "j-1", supplyId: "s-1", code: "310" }),
      createMockSupplyNeed({
        junctionId: "j-2",
        supplyId: "s-2",
        code: "blanc",
        colorName: "White",
        hexColor: "#FFFFFF",
      }),
    ];
    const { container } = render(
      <SupplyOverview
        threads={threads}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set(["j-1"])}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );
    const spinners = container.querySelectorAll(".animate-spin");
    expect(spinners).toHaveLength(1);
  });

  it("shows no pending spinners when pendingIds is empty", () => {
    const threads = [
      createMockSupplyNeed({ junctionId: "j-1", supplyId: "s-1" }),
      createMockSupplyNeed({
        junctionId: "j-2",
        supplyId: "s-2",
        code: "blanc",
        colorName: "White",
        hexColor: "#FFFFFF",
      }),
    ];
    const { container } = render(
      <SupplyOverview
        threads={threads}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );
    const spinners = container.querySelectorAll(".animate-spin");
    expect(spinners).toHaveLength(0);
  });

  it("applies fulfilled styling when acquired >= required", () => {
    const threads = [createMockSupplyNeed({ quantityRequired: 2, quantityAcquired: 2 })];
    const { container } = render(
      <SupplyOverview
        threads={threads}
        beads={[]}
        specialty={[]}
        fabrics={[]}
        onUpdateAcquired={vi.fn()}
        pendingIds={new Set()}
        failedIds={new Set()}
        supplySearchQuery=""
        onSupplySearchChange={vi.fn()}
      />,
    );
    const row = container.querySelector(".bg-selected");
    expect(row).toBeInTheDocument();
  });

  describe("Supply search", () => {
    const defaultSupplyProps = {
      onUpdateAcquired: vi.fn(),
      pendingIds: new Set<string>(),
      failedIds: new Set<string>(),
      onSupplySearchChange: vi.fn(),
      fabrics: [],
      specialty: [],
    };

    it("supply search input appears within the By Supply view", () => {
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={[createMockSupplyNeed()]}
          beads={[]}
          supplySearchQuery=""
        />,
      );
      expect(screen.getByRole("searchbox", { name: "Search supplies" })).toBeInTheDocument();
    });

    it("typing in supply search filters aggregated supplies by brandName (case-insensitive)", () => {
      const threads = [
        createMockSupplyNeed({ supplyId: "s1", brandName: "DMC", code: "310" }),
        createMockSupplyNeed({
          supplyId: "s2",
          junctionId: "j2",
          brandName: "Weeks Dye Works",
          lineName: null,
          code: "WDW-100",
          colorName: "Garnet",
        }),
      ];
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          beads={[]}
          supplySearchQuery="weeks"
        />,
      );

      expect(screen.getByText("Weeks Dye Works WDW-100")).toBeInTheDocument();
      expect(screen.queryByText("DMC 310")).not.toBeInTheDocument();
    });

    it("typing in supply search filters aggregated supplies by code", () => {
      const threads = [
        createMockSupplyNeed({ supplyId: "s1", brandName: "DMC", code: "310" }),
        createMockSupplyNeed({
          supplyId: "s2",
          junctionId: "j2",
          brandName: "DMC",
          lineName: null,
          code: "blanc",
          colorName: "White",
        }),
      ];
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          beads={[]}
          supplySearchQuery="blanc"
        />,
      );

      expect(screen.getByText("DMC blanc")).toBeInTheDocument();
      expect(screen.queryByText("DMC 310")).not.toBeInTheDocument();
    });

    it("typing in supply search filters aggregated supplies by colorName", () => {
      const threads = [
        createMockSupplyNeed({ supplyId: "s1", colorName: "Black" }),
        createMockSupplyNeed({
          supplyId: "s2",
          junctionId: "j2",
          code: "321",
          colorName: "Red",
          hexColor: "#cc0000",
        }),
      ];
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          beads={[]}
          supplySearchQuery="red"
        />,
      );

      expect(screen.getByText("DMC 321")).toBeInTheDocument();
      expect(screen.queryByText("DMC 310")).not.toBeInTheDocument();
    });

    it("supply search does NOT filter by project name", () => {
      const threads = [createMockSupplyNeed({ supplyId: "s1", projectName: "Forest Sampler" })];
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          beads={[]}
          supplySearchQuery="Forest"
        />,
      );

      expect(screen.queryByText("DMC 310")).not.toBeInTheDocument();
    });

    it("supply sections with zero matches auto-hide during search", () => {
      const threads = [createMockSupplyNeed({ supplyId: "s1", brandName: "DMC", code: "310" })];
      const beads = [
        createMockSupplyNeed({
          supplyId: "s2",
          junctionId: "j2",
          brandName: "Mill Hill",
          lineName: null,
          code: "00123",
          colorName: "Crystal",
        }),
      ];
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          beads={beads}
          supplySearchQuery="Mill"
        />,
      );

      expect(screen.queryByText("Threads")).not.toBeInTheDocument();
      expect(screen.getByText("Beads")).toBeInTheDocument();
    });

    it('all sections hidden shows EmptyState with "No supplies match your search"', () => {
      const threads = [createMockSupplyNeed()];
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          beads={[]}
          supplySearchQuery="nonexistent"
        />,
      );

      expect(screen.getByText("No supplies match your search")).toBeInTheDocument();
    });

    it("fabric section is NOT filtered by supply search", () => {
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={[createMockSupplyNeed()]}
          beads={[]}
          fabrics={[
            {
              projectId: "p1",
              projectName: "Test",
              stitchesWide: 200,
              stitchesHigh: 150,
              hasFabric: false,
              fabricName: null,
            },
          ]}
          supplySearchQuery="dmc"
        />,
      );

      expect(screen.queryByText("Fabric")).not.toBeInTheDocument();
    });

    it("search filters AFTER aggregation so totals remain correct for multi-project supplies", () => {
      const threads = [
        createMockSupplyNeed({
          supplyId: "shared-s1",
          junctionId: "j1",
          brandName: "DMC",
          lineName: null,
          code: "310",
          projectId: "p1",
          projectName: "Project A",
          quantityRequired: 3,
          quantityAcquired: 1,
        }),
        createMockSupplyNeed({
          supplyId: "shared-s1",
          junctionId: "j2",
          brandName: "DMC",
          lineName: null,
          code: "310",
          projectId: "p2",
          projectName: "Project B",
          quantityRequired: 2,
          quantityAcquired: 0,
        }),
      ];
      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          beads={[]}
          supplySearchQuery="310"
        />,
      );

      expect(screen.getByText("DMC 310")).toBeInTheDocument();
      expect(screen.getByText(/Project A, Project B/)).toBeInTheDocument();
    });
  });

  describe("Aggregated quantity distribution", () => {
    const defaultSupplyProps = {
      beads: [] as ShoppingSupplyNeed[],
      specialty: [] as ShoppingSupplyNeed[],
      fabrics: [],
      pendingIds: new Set<string>(),
      failedIds: new Set<string>(),
      supplySearchQuery: "",
      onSupplySearchChange: vi.fn(),
    };

    it("increment on multi-item supply allocates to first item with capacity", async () => {
      const onUpdateAcquired = vi.fn();
      const user = userEvent.setup();
      const threads = [
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-a",
          projectId: "p1",
          projectName: "Project A",
          quantityRequired: 3,
          quantityAcquired: 1,
        }),
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-b",
          projectId: "p2",
          projectName: "Project B",
          quantityRequired: 2,
          quantityAcquired: 0,
        }),
      ];

      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          onUpdateAcquired={onUpdateAcquired}
        />,
      );

      const incrementBtn = screen.getByRole("button", { name: "Increment quantity" });
      await user.click(incrementBtn);

      expect(onUpdateAcquired).toHaveBeenCalledTimes(1);
      expect(onUpdateAcquired).toHaveBeenCalledWith("thread", "j-a", 2);
    });

    it("decrement on multi-item supply deducts from first item with acquired > 0", async () => {
      const onUpdateAcquired = vi.fn();
      const user = userEvent.setup();
      const threads = [
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-a",
          projectId: "p1",
          projectName: "Project A",
          quantityRequired: 3,
          quantityAcquired: 2,
        }),
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-b",
          projectId: "p2",
          projectName: "Project B",
          quantityRequired: 2,
          quantityAcquired: 1,
        }),
      ];

      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          onUpdateAcquired={onUpdateAcquired}
        />,
      );

      const decrementBtn = screen.getByRole("button", { name: "Decrement quantity" });
      await user.click(decrementBtn);

      expect(onUpdateAcquired).toHaveBeenCalledTimes(1);
      expect(onUpdateAcquired).toHaveBeenCalledWith("thread", "j-a", 1);
    });

    it("single-item supply calls onUpdateAcquired directly with junction ID", async () => {
      const onUpdateAcquired = vi.fn();
      const user = userEvent.setup();
      const threads = [
        createMockSupplyNeed({
          supplyId: "solo-1",
          junctionId: "j-single",
          quantityRequired: 3,
          quantityAcquired: 1,
        }),
      ];

      render(
        <SupplyOverview
          {...defaultSupplyProps}
          threads={threads}
          onUpdateAcquired={onUpdateAcquired}
        />,
      );

      const incrementBtn = screen.getByRole("button", { name: "Increment quantity" });
      await user.click(incrementBtn);

      expect(onUpdateAcquired).toHaveBeenCalledTimes(1);
      expect(onUpdateAcquired).toHaveBeenCalledWith("thread", "j-single", 2);
    });
  });

  describe("a thread line whose need is unknown (THR-011)", () => {
    const unknownProps = {
      beads: [] as ShoppingSupplyNeed[],
      specialty: [] as ShoppingSupplyNeed[],
      fabrics: [],
      pendingIds: new Set<string>(),
      failedIds: new Set<string>(),
      supplySearchQuery: "",
      onSupplySearchChange: vi.fn(),
    };

    it("shows it as Unknown and counts it as still needed", () => {
      const threads = [createMockSupplyNeed({ quantityRequired: null, quantityAcquired: 0 })];
      render(<SupplyOverview {...unknownProps} threads={threads} onUpdateAcquired={vi.fn()} />);

      expect(screen.getByRole("button", { name: /click to edit/ })).toHaveTextContent("0/Unknown");
      expect(screen.getByText(/1 still needed/)).toBeInTheDocument();
    });

    it("keeps it still needed, never fulfilled, after skeins were bought against it", () => {
      const threads = [createMockSupplyNeed({ quantityRequired: null, quantityAcquired: 5 })];
      const { container } = render(
        <SupplyOverview {...unknownProps} threads={threads} onUpdateAcquired={vi.fn()} />,
      );

      expect(screen.getByText(/1 still needed/)).toBeInTheDocument();
      expect(container.querySelector(".bg-selected")).not.toBeInTheDocument();
    });

    it("totals a known need with an unknown one as 'N + unknown'", () => {
      const threads = [
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-a",
          projectName: "Project A",
          quantityRequired: 3,
          quantityAcquired: 3,
        }),
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-b",
          projectName: "Project B",
          quantityRequired: null,
          quantityAcquired: 0,
        }),
      ];
      const { container } = render(
        <SupplyOverview {...unknownProps} threads={threads} onUpdateAcquired={vi.fn()} />,
      );

      expect(screen.getByRole("button", { name: /click to edit/ })).toHaveTextContent(
        "3/3 + unknown",
      );
      expect(screen.getByText(/1 still needed/)).toBeInTheDocument();
      expect(container.querySelector(".bg-selected")).not.toBeInTheDocument();
    });

    it("totals lines that are all unknown as Unknown", () => {
      const threads = [
        createMockSupplyNeed({ supplyId: "shared-1", junctionId: "j-a", quantityRequired: null }),
        createMockSupplyNeed({ supplyId: "shared-1", junctionId: "j-b", quantityRequired: null }),
      ];
      render(<SupplyOverview {...unknownProps} threads={threads} onUpdateAcquired={vi.fn()} />);

      expect(screen.getByRole("button", { name: /click to edit/ })).toHaveTextContent("2/Unknown");
    });

    it("gives an increment to the unknown line once every known need is in hand", async () => {
      const onUpdateAcquired = vi.fn();
      const user = userEvent.setup();
      const threads = [
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-a",
          quantityRequired: 3,
          quantityAcquired: 3,
        }),
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-b",
          quantityRequired: null,
          quantityAcquired: 0,
        }),
      ];
      render(
        <SupplyOverview {...unknownProps} threads={threads} onUpdateAcquired={onUpdateAcquired} />,
      );

      await user.click(screen.getByRole("button", { name: "Increment quantity" }));

      expect(onUpdateAcquired).toHaveBeenCalledTimes(1);
      expect(onUpdateAcquired).toHaveBeenCalledWith("thread", "j-b", 1);
    });

    it("fills a known need before an unknown one, whatever order they arrive in", async () => {
      const onUpdateAcquired = vi.fn();
      const user = userEvent.setup();
      const threads = [
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-unknown",
          quantityRequired: null,
          quantityAcquired: 0,
        }),
        createMockSupplyNeed({
          supplyId: "shared-1",
          junctionId: "j-known",
          quantityRequired: 2,
          quantityAcquired: 0,
        }),
      ];
      render(
        <SupplyOverview {...unknownProps} threads={threads} onUpdateAcquired={onUpdateAcquired} />,
      );

      await user.click(screen.getByRole("button", { name: "Increment quantity" }));

      expect(onUpdateAcquired).toHaveBeenCalledTimes(1);
      expect(onUpdateAcquired).toHaveBeenCalledWith("thread", "j-known", 1);
    });
  });

  describe("Memoization", () => {
    const baseProps = {
      beads: [] as ShoppingSupplyNeed[],
      specialty: [] as ShoppingSupplyNeed[],
      fabrics: [],
      onUpdateAcquired: vi.fn(),
      pendingIds: new Set<string>(),
      failedIds: new Set<string>(),
      supplySearchQuery: "",
      onSupplySearchChange: vi.fn(),
    };

    it("re-render with changed pendingIds does not recompute aggregation", () => {
      const threads = [
        createMockSupplyNeed({ supplyId: "s-1", junctionId: "j-1", code: "310" }),
        createMockSupplyNeed({
          supplyId: "s-2",
          junctionId: "j-2",
          code: "321",
          colorName: "Red",
          hexColor: "#cc0000",
        }),
      ];

      const { rerender } = render(<SupplyOverview {...baseProps} threads={threads} />);

      expect(screen.getByText("Threads")).toBeInTheDocument();
      expect(screen.getByText(/2 types/)).toBeInTheDocument();

      // Aggregating walks the needs, so a second walk of the same array is a recompute
      const walkNeeds = vi.spyOn(threads, Symbol.iterator);
      rerender(<SupplyOverview {...baseProps} threads={threads} pendingIds={new Set(["j-1"])} />);

      expect(screen.getAllByRole("button", { name: "Increment quantity" })[0]).toBeDisabled();
      expect(screen.getByText(/2 types/)).toBeInTheDocument();
      expect(walkNeeds).not.toHaveBeenCalled();
    });

    it("re-render with changed threads array updates aggregation", () => {
      const oneThread = [createMockSupplyNeed({ supplyId: "s-1", junctionId: "j-1", code: "310" })];
      const twoThreads = [
        ...oneThread,
        createMockSupplyNeed({
          supplyId: "s-2",
          junctionId: "j-2",
          code: "321",
          colorName: "Red",
          hexColor: "#cc0000",
        }),
      ];

      const { rerender } = render(<SupplyOverview {...baseProps} threads={oneThread} />);

      expect(screen.getByText(/1 type[^s]/)).toBeInTheDocument();

      rerender(<SupplyOverview {...baseProps} threads={twoThreads} />);

      expect(screen.getByText(/2 types/)).toBeInTheDocument();
    });
  });

  describe("a colour counted for only some of its parts", () => {
    const REASON = "2 of its 3 parts counted. More may be needed.";
    const soFar = (over: Partial<ShoppingSupplyNeed> = {}) =>
      createMockSupplyNeed({ quantityRequired: 2, quantityAcquired: 2, soFar: REASON, ...over });
    const firm = createMockSupplyNeed({
      junctionId: "j-firm",
      projectId: "p2",
      projectName: "Sampler",
      quantityRequired: 3,
      quantityAcquired: 0,
    });
    function renderThreads(threads: ShoppingSupplyNeed[]) {
      const onUpdateAcquired = vi.fn();
      const view = render(
        <SupplyOverview
          threads={threads}
          beads={[]}
          specialty={[]}
          fabrics={[]}
          onUpdateAcquired={onUpdateAcquired}
          pendingIds={new Set()}
          failedIds={new Set()}
          supplySearchQuery=""
          onSupplySearchChange={vi.fn()}
        />,
      );
      return { onUpdateAcquired, ...view };
    }
    const figure = () => screen.getByRole("button", { name: /click to edit/ });

    it("stays needed with its skeins in hand, and says why", () => {
      renderThreads([soFar()]);

      expect(figure()).toHaveTextContent("2/2 so far");
      expect(screen.getByText(REASON)).toBeInTheDocument();
      expect(screen.getByText(/1 still needed/)).toBeInTheDocument();
    });

    it("names the project when the colour is in several", () => {
      renderThreads([soFar(), firm]);

      expect(figure()).toHaveTextContent("2/5 so far");
      expect(screen.getByText(`Test Project: ${REASON}`)).toBeInTheDocument();
    });

    it("reads '+ unknown' with the reason below when another project's need is unknown", () => {
      renderThreads([soFar(), { ...firm, quantityRequired: null }]);

      expect(figure()).toHaveTextContent(/^2\/2 \+ unknown$/);
      expect(screen.getByText(`Test Project: ${REASON}`)).toBeInTheDocument();
    });

    it("takes a spare skein back before one another project needs", async () => {
      const { onUpdateAcquired } = renderThreads([
        { ...firm, quantityAcquired: 3 },
        soFar({ quantityAcquired: 3 }),
      ]);
      await userEvent.click(screen.getByRole("button", { name: "Decrement quantity" }));

      expect(onUpdateAcquired.mock.calls).toEqual([["thread", "junction-1", 2]]);
    });

    it("fills every known figure first, then keeps the rest on the open one", async () => {
      const { onUpdateAcquired } = renderThreads([soFar({ quantityAcquired: 1 }), firm]);
      await userEvent.click(figure());
      await userEvent.clear(screen.getByRole("spinbutton"));
      await userEvent.type(screen.getByRole("spinbutton"), "7{enter}");

      expect(onUpdateAcquired.mock.calls).toEqual([
        ["thread", "junction-1", 4],
        ["thread", "j-firm", 3],
      ]);
    });
  });
});
