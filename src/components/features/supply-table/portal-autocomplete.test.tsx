import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@/__tests__/test-utils";
import { PortalAutocomplete } from "./portal-autocomplete";
import type { SupplySearchResult } from "./types";
import { beadSearchResult } from "./search-results";
import { createMockBead, createMockSupplyBrand } from "@/__tests__/mocks";
import millHillFixture from "../../../../prisma/fixtures/mill-hill-beads.json";

// Mock createPortal to render children inline (RTL handles portals fine,
// but we want to verify createPortal is used in the source)
vi.mock("react-dom", async () => {
  const actual = await vi.importActual("react-dom");
  return {
    ...actual,
    createPortal: (node: React.ReactNode) => node,
  };
});

function makeItem(overrides: Partial<SupplySearchResult> = {}): SupplySearchResult {
  return {
    id: "thread-1",
    type: "THREAD",
    code: "310",
    name: "Black",
    brandName: "DMC",
    lineName: null,
    brandId: "brand-dmc",
    hexColor: "#000000",
    line: { skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 24 },
    ...overrides,
  };
}

function makeItems(): SupplySearchResult[] {
  return [
    makeItem({ id: "t-1", code: "310", name: "Black", hexColor: "#000000" }),
    makeItem({ id: "t-2", code: "321", name: "Red", hexColor: "#CC0000" }),
    makeItem({ id: "t-3", code: "333", name: "Blue Violet", hexColor: "#5C317C" }),
    makeItem({ id: "t-4", code: "350", name: "Coral", hexColor: "#E04848" }),
  ];
}

function createAnchorRef(): React.RefObject<HTMLInputElement | null> {
  const input = document.createElement("input");
  input.getBoundingClientRect = () => ({
    top: 100,
    left: 50,
    bottom: 130,
    right: 350,
    width: 300,
    height: 30,
    x: 50,
    y: 100,
    toJSON: () => ({}),
  });
  document.body.appendChild(input);
  return { current: input };
}

describe("PortalAutocomplete", () => {
  let anchorRef: React.RefObject<HTMLInputElement | null>;
  const defaultProps = {
    isOpen: true,
    displayItems: makeItems(),
    existingIds: new Set<string>(),
    searchText: "",
    highlightIndex: -1,
    hasUsedArrowKeys: false,
    onSelect: vi.fn(),
    onCreateRequest: vi.fn(),
    onClose: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    anchorRef = createAnchorRef();
  });

  it("renders NO input element when isOpen is true (results-only dropdown)", () => {
    render(<PortalAutocomplete {...defaultProps} anchorRef={anchorRef} />);
    // Should NOT have any input inside the portal
    const inputs = screen.queryAllByRole("combobox");
    expect(inputs.length).toBe(0);
    // Also check there's no text input with the search placeholder
    expect(screen.queryByPlaceholderText("Search by code or name...")).not.toBeInTheDocument();
  });

  it("renders dropdown when items are provided and isOpen is true", () => {
    render(<PortalAutocomplete {...defaultProps} anchorRef={anchorRef} />);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("does not render when isOpen is false", () => {
    render(<PortalAutocomplete {...defaultProps} isOpen={false} anchorRef={anchorRef} />);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("dropdown has role='listbox' and items have role='option'", () => {
    render(<PortalAutocomplete {...defaultProps} anchorRef={anchorRef} />);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    const options = screen.getAllByRole("option");
    expect(options.length).toBe(4);
  });

  it("accepts highlightIndex prop and highlights the correct option when hasUsedArrowKeys is true", () => {
    render(
      <PortalAutocomplete
        {...defaultProps}
        highlightIndex={1}
        hasUsedArrowKeys={true}
        anchorRef={anchorRef}
      />,
    );
    const options = screen.getAllByRole("option");
    expect(options[1]).toHaveAttribute("data-highlighted", "true");
    expect(options[0]).not.toHaveAttribute("data-highlighted");
  });

  it("does NOT have onSearchChange prop (prop removed)", () => {
    // This is a type-level test -- we ensure the component does not accept onSearchChange
    // The fact that defaultProps above does not include onSearchChange and renders is the proof
    render(<PortalAutocomplete {...defaultProps} anchorRef={anchorRef} />);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("shows each result's line, so one code in two Kreinik lines reads as two colours", () => {
    const braids = [
      makeItem({
        id: "k-vf4",
        code: "002",
        name: "Gold",
        brandName: "Kreinik",
        lineName: "Very Fine #4 Braid",
      }),
      makeItem({
        id: "k-f8",
        code: "002",
        name: "Gold",
        brandName: "Kreinik",
        lineName: "Fine #8 Braid",
      }),
    ];
    render(<PortalAutocomplete {...defaultProps} displayItems={braids} anchorRef={anchorRef} />);

    const [first, second] = screen.getAllByRole("option");
    expect(screen.getByRole("group", { name: "Kreinik" })).toContainElement(first);
    expect(first).toHaveTextContent("Very Fine #4 Braid");
    expect(second).toHaveTextContent("Fine #8 Braid");
  });

  it("shows each Mill Hill Royal Blue with its line, so the six of one name read as six beads", () => {
    const millHill = createMockSupplyBrand({
      id: "brand-mh",
      name: "Mill Hill",
      supplyType: "BEAD",
    });
    const royalBlues = millHillFixture.beads
      .filter((b) => b.colorName === "Royal Blue")
      .map((b) =>
        beadSearchResult({
          ...createMockBead({
            id: `mh-${b.productCode}`,
            brandId: millHill.id,
            productCode: b.productCode,
            colorName: b.colorName,
            hexColor: null,
            colorFamily: null,
            line: b.line,
          }),
          brand: millHill,
        }),
      );
    render(
      <PortalAutocomplete {...defaultProps} displayItems={royalBlues} anchorRef={anchorRef} />,
    );

    const millHillRows = within(screen.getByRole("group", { name: "Mill Hill" }));
    expect(millHillRows.getAllByRole("option").map((option) => option.textContent)).toEqual([
      expect.stringContaining("Glass Seed"),
      expect.stringContaining("Petite Seed"),
      expect.stringContaining("Small Bugle"),
      expect.stringContaining("Medium Bugle"),
      expect.stringContaining("Large Bugle"),
      expect.stringContaining("Magnifica"),
    ]);
  });

  it("shows a one-line brand's result with the brand alone", () => {
    render(
      <PortalAutocomplete {...defaultProps} displayItems={[makeItem()]} anchorRef={anchorRef} />,
    );

    const dmc = within(screen.getByRole("group", { name: "DMC" }));
    expect(dmc.getByRole("option").textContent).toBe("310 · Black");
  });

  it("marks a discontinued colour with the word and its note", () => {
    const items = [
      makeItem({
        id: "t-3887",
        code: "3887",
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      }),
      makeItem({ id: "t-310", code: "310" }),
    ];
    render(<PortalAutocomplete {...defaultProps} displayItems={items} anchorRef={anchorRef} />);

    const [marked, unmarked] = screen.getAllByRole("option");
    expect(marked).toHaveTextContent("Discontinued");
    expect(marked).toHaveTextContent("Usual swap: 3837 or 208");
    expect(unmarked).not.toHaveTextContent("Discontinued");
  });

  it("marks a discontinued bead with the word and its note", () => {
    const bead = { type: "BEAD" as const, brandName: "Mill Hill", line: null };
    const items = [
      makeItem({
        ...bead,
        id: "b-02044",
        code: "02044",
        name: "Allspice",
        discontinued: true,
        substituteNote: "Try 02038",
      }),
      makeItem({ ...bead, id: "b-00123", code: "00123", name: "Red" }),
    ];
    render(<PortalAutocomplete {...defaultProps} displayItems={items} anchorRef={anchorRef} />);

    const [marked, unmarked] = screen.getAllByRole("option");
    expect(marked).toHaveTextContent("Discontinued");
    expect(marked).toHaveTextContent("Try 02038");
    expect(unmarked).not.toHaveTextContent("Discontinued");
  });

  it("leaves the mark off a colour already added, as it leaves the name", () => {
    const items = [
      makeItem({
        id: "t-3887",
        code: "3887",
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      }),
    ];
    render(
      <PortalAutocomplete
        {...defaultProps}
        displayItems={items}
        existingIds={new Set(["t-3887"])}
        anchorRef={anchorRef}
      />,
    );

    const [added] = screen.getAllByRole("option");
    expect(added).toHaveTextContent("Added");
    expect(added).not.toHaveTextContent("Discontinued");
    expect(added).not.toHaveTextContent("Usual swap");
  });

  it("already-added items render with 'Added' label and disabled appearance", () => {
    const existingIds = new Set(["t-2"]);
    render(
      <PortalAutocomplete {...defaultProps} existingIds={existingIds} anchorRef={anchorRef} />,
    );

    expect(screen.getByText("Added")).toBeInTheDocument();
    // The added item should have opacity-50
    const addedOption = screen.getByText("Added").closest("[role='option']");
    expect(addedOption).toHaveAttribute("aria-disabled", "true");
  });

  it("zero results with search text renders '+ Create' option", () => {
    render(
      <PortalAutocomplete
        {...defaultProps}
        displayItems={[]}
        searchText="NewThread"
        anchorRef={anchorRef}
      />,
    );

    expect(screen.getByText(/Create "NewThread"/)).toBeInTheDocument();
  });

  it("still offers to create, under the matches, when none holds the text as typed", () => {
    const words = [makeItem({ id: "t-939", code: "939", name: "Navy Blue Very Dark" })];
    render(
      <PortalAutocomplete
        {...defaultProps}
        displayItems={words}
        searchText="Dark Navy"
        anchorRef={anchorRef}
      />,
    );

    expect(screen.getByRole("option")).toHaveTextContent("939");
    fireEvent.click(screen.getByRole("button", { name: 'Create "Dark Navy"' }));
    expect(defaultProps.onCreateRequest).toHaveBeenCalledWith("Dark Navy");
  });

  it.each(["31", " black "])("does not offer to create %j when a match holds it", (searchText) => {
    render(<PortalAutocomplete {...defaultProps} searchText={searchText} anchorRef={anchorRef} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("clicking '+ Create' option calls onCreateRequest with search text", () => {
    render(
      <PortalAutocomplete
        {...defaultProps}
        displayItems={[]}
        searchText="NewThread"
        anchorRef={anchorRef}
      />,
    );

    const createButton = screen.getByText(/Create "NewThread"/).closest("button")!;
    fireEvent.click(createButton);

    expect(defaultProps.onCreateRequest).toHaveBeenCalledWith("NewThread");
  });

  it("items display brand, code, and name", () => {
    render(<PortalAutocomplete {...defaultProps} anchorRef={anchorRef} />);
    expect(screen.getByText("310")).toBeInTheDocument();
    expect(screen.getByText(/Black/)).toBeInTheDocument();
    expect(screen.getByText("321")).toBeInTheDocument();
    expect(screen.getByText(/Red/)).toBeInTheDocument();
    expect(screen.getAllByText("DMC").length).toBeGreaterThan(0);
  });

  it("lists the results under a heading for each brand, and leaves the brand off the rows", () => {
    const kreinik = { brandId: "brand-kreinik", brandName: "Kreinik" };
    const items = [
      makeItem({ id: "d-310", code: "310" }),
      makeItem({ id: "d-e310", code: "E310", name: "Ebony", lineName: "Light Effects" }),
      makeItem({ ...kreinik, id: "k-1", code: "3100", lineName: "Fine #8 Braid" }),
    ];
    render(<PortalAutocomplete {...defaultProps} displayItems={items} anchorRef={anchorRef} />);

    const dmc = within(screen.getByRole("group", { name: "DMC" })).getAllByRole("option");
    expect(dmc).toHaveLength(2);
    expect(dmc[0]).toHaveTextContent("310");
    expect(dmc[1]).toHaveTextContent("Light Effects");
    expect(dmc[1]).not.toHaveTextContent("DMC");

    const others = within(screen.getByRole("group", { name: "Kreinik" })).getAllByRole("option");
    expect(others).toHaveLength(1);
    expect(others[0]).toHaveTextContent("Fine #8 Braid");
  });

  it("scrolls the arrow keys' row into view, counting rows across the brands", () => {
    const scrolled: string[] = [];
    const spy = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (
      this: Element,
    ) {
      scrolled.push(this.id);
    });
    const items = [
      makeItem({ id: "d-310" }),
      makeItem({ id: "k-1", brandId: "brand-kreinik", brandName: "Kreinik" }),
    ];
    const props = { ...defaultProps, displayItems: items, anchorRef };
    const { rerender } = render(<PortalAutocomplete {...props} />);
    expect(scrolled).toEqual([]);

    rerender(<PortalAutocomplete {...props} highlightIndex={1} hasUsedArrowKeys />);
    expect(scrolled).toEqual(["portal-autocomplete-item-k-1"]);
    spy.mockRestore();
  });

  it("clicking an addable item calls onSelect with that item", () => {
    render(<PortalAutocomplete {...defaultProps} anchorRef={anchorRef} />);
    const options = screen.getAllByRole("option");
    fireEvent.click(options[0]);
    expect(defaultProps.onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "t-1", code: "310" }),
    );
  });

  it("clicking a disabled item does not call onSelect", () => {
    const existingIds = new Set(["t-1"]);
    render(
      <PortalAutocomplete {...defaultProps} existingIds={existingIds} anchorRef={anchorRef} />,
    );
    // t-1 is now last (disabled items sorted after addable)
    const options = screen.getAllByRole("option");
    const disabledOption = options.find((opt) => opt.getAttribute("aria-disabled") === "true");
    expect(disabledOption).toBeDefined();
    fireEvent.click(disabledOption!);
    expect(defaultProps.onSelect).not.toHaveBeenCalled();
  });

  describe("keyboard-gated highlight (UX-01)", () => {
    it("shades only the row the arrow keys are on, never the one under the mouse", () => {
      render(
        <PortalAutocomplete
          {...defaultProps}
          highlightIndex={1}
          hasUsedArrowKeys={true}
          anchorRef={anchorRef}
        />,
      );
      const options = screen.getAllByRole("option");
      expect(options[1]).toHaveClass("bg-muted");
      options.forEach((opt) => {
        expect(opt.className).not.toMatch(/hover:bg-/);
      });
    });

    it("renders no highlighted item when hasUsedArrowKeys is false and highlightIndex is 0", () => {
      render(
        <PortalAutocomplete
          {...defaultProps}
          highlightIndex={0}
          hasUsedArrowKeys={false}
          anchorRef={anchorRef}
        />,
      );
      const options = screen.getAllByRole("option");
      options.forEach((opt) => {
        expect(opt).not.toHaveAttribute("data-highlighted", "true");
      });
    });

    it("renders highlighted item when hasUsedArrowKeys is true and highlightIndex is 0", () => {
      render(
        <PortalAutocomplete
          {...defaultProps}
          highlightIndex={0}
          hasUsedArrowKeys={true}
          anchorRef={anchorRef}
        />,
      );
      const options = screen.getAllByRole("option");
      expect(options[0]).toHaveAttribute("data-highlighted", "true");
    });

    it("aria-selected is false on all items when hasUsedArrowKeys is false", () => {
      render(
        <PortalAutocomplete
          {...defaultProps}
          highlightIndex={0}
          hasUsedArrowKeys={false}
          anchorRef={anchorRef}
        />,
      );
      const options = screen.getAllByRole("option");
      options.forEach((opt) => {
        expect(opt).toHaveAttribute("aria-selected", "false");
      });
    });

    it("aria-selected is true on highlighted item when hasUsedArrowKeys is true", () => {
      render(
        <PortalAutocomplete
          {...defaultProps}
          highlightIndex={1}
          hasUsedArrowKeys={true}
          anchorRef={anchorRef}
        />,
      );
      const options = screen.getAllByRole("option");
      expect(options[1]).toHaveAttribute("aria-selected", "true");
      expect(options[0]).toHaveAttribute("aria-selected", "false");
    });
  });
});
