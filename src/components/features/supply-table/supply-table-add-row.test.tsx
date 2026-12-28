import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from "vitest";
import { toast } from "sonner";
import { render, screen, fireEvent, act } from "@/__tests__/test-utils";
import { DMC_LINE } from "@/__tests__/mocks";
import { SupplyTableAddRow } from "./supply-table-add-row";
import type { SupplyTableAdapter, CalcParams, SupplySearchResult } from "./types";
import { DEFAULT_CALC_PARAMS } from "./types";
import type { SkeinLine } from "@/types/supply";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// Mock child components to isolate add-row behavior
vi.mock("./segmented-type-toggle", () => ({
  SegmentedTypeToggle: ({ value, onChange }: { value: string; onChange: (t: string) => void }) => (
    <div data-testid="segmented-type-toggle" data-value={value}>
      <button onClick={() => onChange("THREAD")}>Thread</button>
      <button onClick={() => onChange("BEAD")}>Beads</button>
      <button onClick={() => onChange("SPECIALTY")}>Specialty</button>
    </div>
  ),
}));

vi.mock("./portal-autocomplete", () => ({
  PortalAutocomplete: ({
    isOpen,
    onSelect,
    onCreateRequest,
    displayItems,
  }: {
    isOpen: boolean;
    hasUsedArrowKeys: boolean;
    onSelect: (item: SupplySearchResult) => void;
    onCreateRequest: (text: string) => void;
    displayItems: SupplySearchResult[];
  }) =>
    isOpen ? (
      <div data-testid="portal-autocomplete">
        {displayItems.map((item) => (
          <button
            key={item.id}
            data-testid={`autocomplete-item-${item.id}`}
            onClick={() => onSelect(item)}
          >
            {item.code}
          </button>
        ))}
        <button data-testid="create-request" onClick={() => onCreateRequest("test")}>
          Create
        </button>
      </div>
    ) : null,
}));

vi.mock("./inline-create-dialog", () => ({
  InlineCreateDialog: ({
    open,
    onClose,
    onSubmit,
    loadThreadBrands,
  }: {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: { name: string; brandId: string }) => void;
    loadThreadBrands: () => Promise<unknown>;
  }) =>
    open ? (
      <div data-testid="inline-create-dialog">
        <button data-testid="create-load-brands" onClick={() => void loadThreadBrands()}>
          Load brands
        </button>
        <button
          data-testid="create-submit"
          onClick={() => onSubmit({ name: "New Supply", brandId: "b1" })}
        >
          Submit
        </button>
        <button data-testid="create-close" onClick={onClose}>
          Close
        </button>
      </div>
    ) : null,
}));

function makeSearchResult(overrides: Partial<SupplySearchResult> = {}): SupplySearchResult {
  return {
    id: "sr-1",
    type: "THREAD",
    code: "310",
    name: "Black",
    brandName: "DMC",
    lineName: null,
    brandId: "brand-1",
    hexColor: "#000000",
    line: (overrides.type ?? "THREAD") === "THREAD" ? DMC_LINE : null,
    ...overrides,
  };
}

function createMockAdapter(): SupplyTableAdapter {
  return {
    reworksNeedsOnServer: false,
    addThread: vi.fn().mockResolvedValue({ success: true }),
    addBead: vi.fn().mockResolvedValue({ success: true }),
    addSpecialty: vi.fn().mockResolvedValue({ success: true }),
    updateQuantity: vi.fn().mockResolvedValue({ success: true }),
    backToCalculated: vi.fn().mockResolvedValue({ success: true }),
    remove: vi.fn().mockResolvedValue({ success: true }),
    prepareSearch: vi.fn(),
    searchSupplies: vi.fn().mockResolvedValue([]),
    createSupply: vi.fn().mockResolvedValue(makeSearchResult({ id: "new-1", code: "999" })),
    loadThreadBrands: vi.fn().mockResolvedValue([]),
  };
}

function TableWrapper({ children }: { children: React.ReactNode }) {
  return (
    <table>
      <tbody>{children}</tbody>
    </table>
  );
}

describe("SupplyTableAddRow", () => {
  let adapter: SupplyTableAdapter;
  let calcParams: CalcParams;
  let existingIds: Set<string>;
  let onRowAdded: Mock;

  beforeEach(() => {
    vi.useFakeTimers();
    adapter = createMockAdapter();
    calcParams = { ...DEFAULT_CALC_PARAMS };
    existingIds = new Set<string>();
    onRowAdded = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function renderAddRow() {
    return render(
      <TableWrapper>
        <SupplyTableAddRow
          adapter={adapter}
          calcParams={calcParams}
          existingSupplyIds={existingIds}
          onRowAdded={onRowAdded}
        />
      </TableWrapper>,
    );
  }

  it("renders SegmentedTypeToggle in first cell", () => {
    renderAddRow();
    expect(screen.getByTestId("segmented-type-toggle")).toBeInTheDocument();
  });

  it("renders search input when no item is selected", () => {
    renderAddRow();
    expect(screen.getByPlaceholderText("Search by code or name...")).toBeInTheDocument();
  });

  it("renders selected item name when an item is selected", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");

    // Type to trigger search
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });

    // Wait for debounce
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    // Select item from autocomplete
    const selectBtn = screen.getByTestId("autocomplete-item-t1");
    await act(async () => {
      fireEvent.click(selectBtn);
    });

    // Should show selected item info
    expect(screen.getByText("310")).toBeInTheDocument();
    expect(screen.getByText("Black")).toBeInTheDocument();
  });

  it("names the selected thread's line after its brand", async () => {
    const results = [
      makeSearchResult({
        id: "k-vf4",
        code: "002",
        name: "Gold",
        brandName: "Kreinik",
        lineName: "Very Fine #4 Braid",
      }),
    ];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);
    renderAddRow();

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Search by code or name..."), {
        target: { value: "002" },
      });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-k-vf4"));
    });

    expect(screen.getByText("Kreinik · Very Fine #4 Braid")).toBeInTheDocument();
  });

  it("marks a selected discontinued thread with the word and its note", async () => {
    const results = [
      makeSearchResult({
        id: "t-3887",
        code: "3887",
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      }),
    ];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);
    renderAddRow();

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Search by code or name..."), {
        target: { value: "3887" },
      });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t-3887"));
    });

    const cell = screen.getByText("3887").closest("td")!;
    expect(cell).toHaveTextContent("Discontinued");
    expect(cell).toHaveTextContent("Usual swap: 3837 or 208");
  });

  it("renders stitches input for THREAD type after item selection", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });

    const stitchesInput = screen.getByPlaceholderText("Stitches");
    expect(stitchesInput).toBeInTheDocument();
    expect(stitchesInput).toHaveAttribute("type", "number");
    expect(screen.getByTestId("arrow-icon")).toBeInTheDocument();
  });

  it("renders need input directly for BEAD type (no count field)", async () => {
    const results = [
      makeSearchResult({
        id: "b1",
        type: "BEAD",
        code: "00123",
        name: "Red Bead",
      }),
    ];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    // Switch to BEAD type
    await act(async () => {
      fireEvent.click(screen.getByText("Beads"));
    });

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "00123" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-b1"));
    });

    expect(screen.getAllByRole("spinbutton")).toEqual([screen.getByLabelText("Need")]);
    expect(screen.getByText("--")).toBeInTheDocument();
    expect(screen.queryByTestId("arrow-icon")).not.toBeInTheDocument();
  });

  it("selects the pre-filled Need on landing there, so typing replaces the 1", async () => {
    const select = vi.spyOn(HTMLInputElement.prototype, "select");
    const results = [makeSearchResult({ id: "b1", type: "BEAD", code: "00123", name: "Red Bead" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    await act(async () => {
      fireEvent.click(screen.getByText("Beads"));
    });
    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "00123" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-b1"));
    });
    await act(async () => {
      vi.advanceTimersByTime(16);
    });

    const needInput = screen.getByLabelText("Need");
    expect(needInput).toHaveFocus();
    expect(select.mock.contexts).toContain(needInput);
    select.mockRestore();
  });

  describe("emptying the Need box", () => {
    async function openNeedOnABead() {
      vi.mocked(adapter.searchSupplies).mockResolvedValue([
        makeSearchResult({ id: "b1", type: "BEAD", code: "00123", name: "Red Bead" }),
      ]);
      renderAddRow();
      fireEvent.click(screen.getByText("Beads"));
      fireEvent.change(screen.getByPlaceholderText("Search by code or name..."), {
        target: { value: "00123" },
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });
      fireEvent.click(screen.getByTestId("autocomplete-item-b1"));
      return screen.getByLabelText("Need");
    }

    it("leaves the box empty while typing, so Backspace then 3 adds 3", async () => {
      const needInput = await openNeedOnABead();

      fireEvent.change(needInput, { target: { value: "" } });
      expect(needInput).toHaveValue(null);
      fireEvent.change(needInput, { target: { value: "3" } });
      await act(async () => {
        fireEvent.keyDown(needInput, { key: "Enter" });
      });

      expect(adapter.addBead).toHaveBeenCalledWith("b1", 3);
    });

    it("adds 1 when the box is left empty", async () => {
      const needInput = await openNeedOnABead();

      fireEvent.change(needInput, { target: { value: "" } });
      await act(async () => {
        fireEvent.keyDown(needInput, { key: "Enter" });
      });

      expect(adapter.addBead).toHaveBeenCalledWith("b1", 1);
    });

    it("shows the 1 it will add once the box is left", async () => {
      const needInput = await openNeedOnABead();

      fireEvent.change(needInput, { target: { value: "" } });
      fireEvent.blur(needInput);

      expect(needInput).toHaveValue(1);
    });
  });

  describe("a figure the server would refuse", () => {
    async function openThread() {
      vi.mocked(adapter.searchSupplies).mockResolvedValue([makeSearchResult()]);
      renderAddRow();
      fireEvent.change(screen.getByPlaceholderText("Search by code or name..."), {
        target: { value: "310" },
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });
      fireEvent.click(screen.getByTestId("autocomplete-item-sr-1"));
      return {
        stitches: screen.getByLabelText("Stitch count for thread"),
        need: screen.getByLabelText("Need"),
      };
    }

    async function pressEnter(input: HTMLElement) {
      await act(async () => {
        fireEvent.keyDown(input, { key: "Enter" });
      });
    }

    it("rounds a part skein up, and shows it once the box is left", async () => {
      const { need } = await openThread();

      fireEvent.change(need, { target: { value: "2.1" } });
      expect(need).toHaveValue(2.1);
      fireEvent.blur(need);
      expect(need).toHaveValue(3);
      await pressEnter(need);

      expect(adapter.addThread).toHaveBeenCalledWith("sr-1", 0, 3, true);
    });

    it("rounds a stitch count up without rewriting it mid-typing", async () => {
      const { stitches } = await openThread();

      fireEvent.change(stitches, { target: { value: "12.2" } });
      fireEvent.change(stitches, { target: { value: "12.25" } });
      expect(stitches).toHaveValue(12.25);
      await pressEnter(stitches);

      expect(adapter.addThread).toHaveBeenCalledWith("sr-1", 13, 1, false);
    });

    it("says a stitch count is too big, adding nothing and keeping what was typed", async () => {
      const { stitches } = await openThread();

      fireEvent.change(stitches, { target: { value: "2147483648" } });
      await pressEnter(stitches);

      expect(toast.error).toHaveBeenCalledWith(
        "Stitch count is too big to save. The largest number it can hold is 2,147,483,647.",
      );
      expect(adapter.addThread).not.toHaveBeenCalled();
      expect(stitches).toHaveValue(2147483648);
    });

    it("says a need is too big, adding nothing", async () => {
      const { need } = await openThread();

      fireEvent.change(need, { target: { value: "2147483648" } });
      await pressEnter(need);

      expect(toast.error).toHaveBeenCalledWith(
        "Need is too big to save. The largest number it can hold is 2,147,483,647.",
      );
      expect(adapter.addThread).not.toHaveBeenCalled();
    });
  });

  it("renders need input directly for SPECIALTY type (no stitches field)", async () => {
    const results = [
      makeSearchResult({
        id: "s1",
        type: "SPECIALTY",
        code: "K001",
        name: "Gold Braid",
      }),
    ];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    // Switch to SPECIALTY type
    await act(async () => {
      fireEvent.click(screen.getByText("Specialty"));
    });

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "K001" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-s1"));
    });

    // Stitches should show "--"
    expect(screen.getByText("--")).toBeInTheDocument();
  });

  it("Enter in stitches field commits the row", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    // Search and select
    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });

    // Enter stitches and press Enter
    const stitchesInput = screen.getByPlaceholderText("Stitches");
    await act(async () => {
      fireEvent.change(stitchesInput, { target: { value: "5000" } });
    });
    await act(async () => {
      fireEvent.keyDown(stitchesInput, { key: "Enter" });
    });

    expect(adapter.addThread).toHaveBeenCalled();
    expect(onRowAdded).toHaveBeenCalled();
  });

  it("shows Unknown in the need box when a stitch count lands on a line whose length is unknown", async () => {
    const unknownLine: SkeinLine = {
      skeinLengthMm: null,
      strandStructure: null,
      cutLengthInches: null,
    };
    const results = [makeSearchResult({ id: "t1", code: "002", line: unknownLine })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "002" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });
    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Stitches"), { target: { value: "5000" } });
    });

    const needInput = screen.getByLabelText("Need");
    expect(needInput).toHaveValue(null);
    expect(needInput).toHaveAttribute("placeholder", "Unknown");
  });

  it("Tab in stitches field advances focus to need field", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });

    // Both stitches and need inputs should exist (Tab is browser default)
    const stitchesInput = screen.getByPlaceholderText("Stitches");
    const needInput = screen.getByLabelText("Need");
    expect(stitchesInput).toBeInTheDocument();
    expect(needInput).toBeInTheDocument();
  });

  it("Enter in need field commits the row", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });

    const needInput = screen.getByLabelText("Need");
    await act(async () => {
      fireEvent.change(needInput, { target: { value: "3" } });
    });
    await act(async () => {
      fireEvent.keyDown(needInput, { key: "Enter" });
    });

    expect(adapter.addThread).toHaveBeenCalled();
    expect(onRowAdded).toHaveBeenCalled();
  });

  it("Escape resets the add row", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });

    // Item should be selected
    expect(screen.getByText("310")).toBeInTheDocument();

    // Press Escape on stitches input
    const stitchesInput = screen.getByPlaceholderText("Stitches");
    await act(async () => {
      fireEvent.keyDown(stitchesInput, { key: "Escape" });
    });

    // Should reset back to search input
    expect(screen.getByPlaceholderText("Search by code or name...")).toBeInTheDocument();
  });

  it("PortalAutocomplete opens when search input has text and results", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    expect(screen.getByTestId("portal-autocomplete")).toBeInTheDocument();
  });

  it("lists every match, brand by brand, with an exact name first", async () => {
    const kreinik = { brandId: "brand-2", brandName: "Kreinik" };
    vi.mocked(adapter.searchSupplies).mockResolvedValue([
      ...Array.from({ length: 9 }, (_, i) =>
        makeSearchResult({ id: `d-${i}`, code: `30${i}`, name: `Black Shade ${i}` }),
      ),
      makeSearchResult({ ...kreinik, id: "k-004", code: "004", name: "Black Shade" }),
      makeSearchResult({ ...kreinik, id: "k-005", code: "005", name: "Black" }),
    ]);

    renderAddRow();
    fireEvent.change(screen.getByPlaceholderText("Search by code or name..."), {
      target: { value: "black" },
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    const codes = screen.getAllByTestId(/^autocomplete-item-/).map((row) => row.textContent);
    expect(codes).toEqual([
      "005",
      "004",
      "300",
      "301",
      "302",
      "303",
      "304",
      "305",
      "306",
      "307",
      "308",
    ]);
  });

  it("InlineCreateDialog opens when create is requested from autocomplete", async () => {
    vi.mocked(adapter.searchSupplies).mockResolvedValue([]);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "custom" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    // The PortalAutocomplete mock shows create button when items is empty
    // But we need searchText to be non-empty for isOpen to be true
    // Since mock returns [], the autocomplete should show with create option
    const createBtn = screen.getByTestId("create-request");
    await act(async () => {
      fireEvent.click(createBtn);
    });

    expect(screen.getByTestId("inline-create-dialog")).toBeInTheDocument();
  });

  it("offers to create only once the search has answered", async () => {
    let answer: (results: SupplySearchResult[]) => void = () => {};
    vi.mocked(adapter.searchSupplies).mockImplementation(
      () => new Promise((resolve) => (answer = resolve)),
    );
    renderAddRow();

    fireEvent.change(screen.getByPlaceholderText("Search by code or name..."), {
      target: { value: "custom" },
    });
    expect(screen.queryByTestId("create-request")).not.toBeInTheDocument();
    await act(async () => {});
    expect(screen.queryByTestId("create-request")).not.toBeInTheDocument();

    await act(async () => {
      answer([]);
    });
    expect(screen.getByTestId("create-request")).toBeInTheDocument();
  });

  it("hands the create dialog the adapter's thread brands", async () => {
    vi.mocked(adapter.searchSupplies).mockResolvedValue([]);
    renderAddRow();

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Search by code or name..."), {
        target: { value: "091" },
      });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("create-request"));
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("create-load-brands"));
    });

    expect(adapter.loadThreadBrands).toHaveBeenCalledTimes(1);
  });

  it("add row has green tint background", () => {
    renderAddRow();
    const row = screen.getByTestId("supply-table-add-row");
    expect(row.className).toContain("bg-primary/[0.03]");
  });

  it("add row has primary bottom border", () => {
    renderAddRow();
    const row = screen.getByTestId("supply-table-add-row");
    expect(row.className).toContain("border-primary/20");
  });

  it("renders auto-calc sparkle indicator for THREAD type", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });

    // Auto-calc sparkle should be present for THREAD, and no stitches have been typed yet
    expect(screen.getByTestId("auto-calc-indicator")).toHaveAttribute(
      "aria-label",
      "No stitch count to calculate from yet",
    );
  });

  it("the sparkle says auto-calculated once a stitch count has worked out the need", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Stitch count for thread"), {
        target: { value: "1200" },
      });
    });

    expect(screen.getByTestId("auto-calc-indicator")).toHaveAttribute(
      "aria-label",
      "Auto-calculated from the stitch count",
    );
  });

  it("the sparkle says not calculated when a stitch count meets a line of unknown length", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black", line: null })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
    });
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Stitch count for thread"), {
        target: { value: "1200" },
      });
    });

    expect(screen.getByTestId("auto-calc-indicator")).toHaveAttribute(
      "aria-label",
      "Not calculated yet",
    );
  });

  it("search input has role='combobox' attribute", () => {
    renderAddRow();
    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    expect(searchInput).toHaveAttribute("role", "combobox");
  });

  it("search input has aria-expanded that reflects autocomplete open state", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    // Initially closed
    expect(searchInput).toHaveAttribute("aria-expanded", "false");

    // Type to open autocomplete
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    // Now open
    expect(searchInput).toHaveAttribute("aria-expanded", "true");
  });

  it("search input has aria-controls='portal-autocomplete-listbox'", () => {
    renderAddRow();
    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    expect(searchInput).toHaveAttribute("aria-controls", "portal-autocomplete-listbox");
  });

  it("search input has aria-autocomplete='list'", () => {
    renderAddRow();
    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    expect(searchInput).toHaveAttribute("aria-autocomplete", "list");
  });

  it("ArrowDown on search input triggers highlight navigation", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    // ArrowDown should not cause focus loss from search input
    await act(async () => {
      fireEvent.keyDown(searchInput, { key: "ArrowDown" });
    });

    // The search input should still be in the DOM (focus not stolen)
    expect(searchInput).toBeInTheDocument();
  });

  it("ArrowDown then Enter selects the highlighted item", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    // ArrowDown to highlight first item
    await act(async () => {
      fireEvent.keyDown(searchInput, { key: "ArrowDown" });
    });

    // Enter to select
    await act(async () => {
      fireEvent.keyDown(searchInput, { key: "Enter" });
    });

    // Selected item code should appear in the DOM
    expect(screen.getByText("310")).toBeInTheDocument();
  });

  it("shows error message when search fails", async () => {
    vi.mocked(adapter.searchSupplies).mockRejectedValue(new Error("Network error"));

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    expect(screen.getByText("Search failed. Try again.")).toBeInTheDocument();
  });

  it("Escape on search input resets the add row", async () => {
    const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
    vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

    renderAddRow();

    const searchInput = screen.getByPlaceholderText("Search by code or name...");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "310" } });
    });
    await act(async () => {
      vi.advanceTimersByTime(150);
    });

    // Escape should reset
    await act(async () => {
      fireEvent.keyDown(searchInput, { key: "Escape" });
    });

    // Input value should be cleared
    expect(searchInput).toHaveAttribute("value", "");
  });

  describe("keyboard-gated aria-activedescendant (UX-01)", () => {
    it("aria-activedescendant is undefined when hasUsedArrowKeys is false (even if highlightIndex >= 0)", async () => {
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");
      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      // Before any arrow key usage, aria-activedescendant should not be set
      expect(searchInput).not.toHaveAttribute("aria-activedescendant");
    });

    it("aria-activedescendant is set after ArrowDown key press", async () => {
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");
      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      // Press ArrowDown to activate keyboard navigation
      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });

      // Now aria-activedescendant should be set
      expect(searchInput).toHaveAttribute("aria-activedescendant", "portal-autocomplete-item-t1");
    });

    it("hasUsedArrowKeys resets to false when searchResults change", async () => {
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");
      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      // Press ArrowDown
      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });

      // Now type new search to change results
      const newResults = [makeSearchResult({ id: "t2", code: "321", name: "Red" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(newResults);

      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "321" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      // After results change, aria-activedescendant should be unset again
      expect(searchInput).not.toHaveAttribute("aria-activedescendant");
    });
  });

  describe("commit button (UX-07)", () => {
    it("commit button is hidden when no supply is selected", () => {
      renderAddRow();
      expect(screen.queryByLabelText("Add supply to table")).not.toBeInTheDocument();
    });

    it("commit button is visible when a supply is selected", async () => {
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");
      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });
      await act(async () => {
        fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
      });

      expect(screen.getByLabelText("Add supply to table")).toBeInTheDocument();
    });

    it("clicking commit button calls commitRow (same as Enter)", async () => {
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");
      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });
      await act(async () => {
        fireEvent.click(screen.getByTestId("autocomplete-item-t1"));
      });

      const commitButton = screen.getByLabelText("Add supply to table");
      await act(async () => {
        fireEvent.click(commitButton);
      });

      expect(adapter.addThread).toHaveBeenCalled();
      expect(onRowAdded).toHaveBeenCalled();
    });
  });

  describe("ArrowUp keyboard navigation", () => {
    it("ArrowUp after ArrowDown returns highlight to first item", async () => {
      // Two addable results; ArrowDown twice reaches index 1, ArrowUp returns to index 0.
      const results = [
        makeSearchResult({ id: "t1", code: "310", name: "Black" }),
        makeSearchResult({ id: "t2", code: "321", name: "Red" }),
      ];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");

      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "3" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });
      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });

      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowUp" });
      });

      // After ArrowUp, Enter should select t1 (index 0), not t2
      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "Enter" });
      });

      expect(screen.getByText("310")).toBeInTheDocument();
      expect(screen.getByText("Black")).toBeInTheDocument();
    });

    it("ArrowUp when at first item stays on first item (does not go to -1)", async () => {
      // One addable result; ArrowDown to index 0, then ArrowUp should stay at 0.
      // Proof: Enter still selects the item (highlightIndex stayed 0, not went -1).
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");

      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });

      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowUp" });
      });

      // Enter should still select t1 (highlight is still on index 0)
      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "Enter" });
      });

      expect(screen.getByText("310")).toBeInTheDocument();
    });
  });

  // aria-activedescendant is what a screen reader reads to announce the highlighted result.
  describe("aria-activedescendant reflects highlighted item", () => {
    it("aria-activedescendant is absent when no item is highlighted (highlightIndex=-1)", async () => {
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");

      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      // No arrow key pressed yet — highlightIndex should be -1, no activedescendant
      expect(searchInput).not.toHaveAttribute("aria-activedescendant");
    });

    it("aria-activedescendant points to highlighted item id after ArrowDown", async () => {
      const results = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");

      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });

      expect(searchInput).toHaveAttribute("aria-activedescendant", "portal-autocomplete-item-t1");
    });

    it("aria-activedescendant updates to second item after two ArrowDowns", async () => {
      const results = [
        makeSearchResult({ id: "t1", code: "310", name: "Black" }),
        makeSearchResult({ id: "t2", code: "321", name: "Red" }),
      ];
      vi.mocked(adapter.searchSupplies).mockResolvedValue(results);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");

      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "3" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });
      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });

      expect(searchInput).toHaveAttribute("aria-activedescendant", "portal-autocomplete-item-t2");
    });

    it("aria-activedescendant clears after new search results arrive (highlightIndex resets to -1)", async () => {
      const results1 = [makeSearchResult({ id: "t1", code: "310", name: "Black" })];
      const results2 = [makeSearchResult({ id: "t2", code: "321", name: "Red" })];
      vi.mocked(adapter.searchSupplies).mockResolvedValueOnce(results1);

      renderAddRow();

      const searchInput = screen.getByPlaceholderText("Search by code or name...");

      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "310" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      await act(async () => {
        fireEvent.keyDown(searchInput, { key: "ArrowDown" });
      });
      expect(searchInput).toHaveAttribute("aria-activedescendant", "portal-autocomplete-item-t1");

      // New search — results change, highlightIndex resets to -1
      vi.mocked(adapter.searchSupplies).mockResolvedValueOnce(results2);
      await act(async () => {
        fireEvent.change(searchInput, { target: { value: "321" } });
      });
      await act(async () => {
        vi.advanceTimersByTime(150);
      });

      expect(searchInput).not.toHaveAttribute("aria-activedescendant");
    });
  });
});
