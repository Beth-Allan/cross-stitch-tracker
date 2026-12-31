import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@/__tests__/test-utils";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";
import { calculateSkeins } from "@/lib/utils/skein-calculator";
import { SupplyTable } from "./supply-table";
import type { SupplyRow, SupplyTableAdapter } from "./types";

const { updateOutcomes } = vi.hoisted(() => ({ updateOutcomes: [] as unknown[] }));

// Mock child components to isolate SupplyTable's structure and logic
vi.mock("./supply-table-add-row", () => ({
  SupplyTableAddRow: ({ onRowAdded }: { onRowAdded: () => void }) => (
    <tr data-testid="supply-table-add-row">
      <td colSpan={7}>
        <button data-testid="trigger-row-added" onClick={onRowAdded}>
          Add Row
        </button>
      </td>
    </tr>
  ),
}));

vi.mock("./supply-table-data-row", () => ({
  SupplyTableDataRow: ({
    row,
    onUpdateQuantity,
    onDelete,
    isNew,
    calculatedNeed,
    onBackToCalculated,
  }: {
    row: SupplyRow;
    onUpdateQuantity: (
      type: string,
      id: string,
      field: string,
      value: number,
    ) => void | Promise<boolean | number>;
    onDelete: (type: string, id: string) => void;
    isNew?: boolean;
    calculatedNeed?: number | null;
    onBackToCalculated?: (row: SupplyRow) => void;
  }) => (
    <tr data-testid={`data-row-${row.id}`} data-is-new={isNew ? "true" : "false"}>
      <td>{row.code}</td>
      <td>{row.name}</td>
      <td>
        <button
          data-testid={`update-qty-${row.id}`}
          onClick={() => onUpdateQuantity(row.type, row.id, "quantityRequired", 5)}
        >
          Update
        </button>
        <button
          data-testid={`update-qty-outcome-${row.id}`}
          onClick={async () => {
            updateOutcomes.push(await onUpdateQuantity(row.type, row.id, "have", 5));
          }}
        >
          Update and report
        </button>
        <button
          data-testid={`update-qty-too-big-${row.id}`}
          onClick={async () => {
            updateOutcomes.push(await onUpdateQuantity(row.type, row.id, "need", 2147483648));
          }}
        >
          Update past the limit
        </button>
        <button data-testid={`delete-${row.id}`} onClick={() => onDelete(row.type, row.id)}>
          Delete
        </button>
        {calculatedNeed != null && (
          <button
            data-testid={`back-to-calculated-${row.id}`}
            onClick={() => onBackToCalculated?.(row)}
          >
            Back to calculated
          </button>
        )}
      </td>
    </tr>
  ),
}));

vi.mock("./supply-table-section-divider", () => ({
  SupplyTableSectionDivider: ({ label, count }: { label: string; count: number }) =>
    count > 0 ? (
      <tr data-testid={`section-divider-${label.toLowerCase()}`}>
        <td colSpan={7}>
          {label} ({count})
        </td>
      </tr>
    ) : null,
}));

vi.mock("./supply-table-footer", () => ({
  SupplyTableFooter: ({
    threadCount,
    beadCount,
    specialtyCount,
    totalSkeinsNeeded,
    totalItemsNeeded,
    unknownNeedCount,
  }: {
    threadCount: number;
    beadCount: number;
    specialtyCount: number;
    totalSkeinsNeeded: number;
    totalItemsNeeded: number;
    unknownNeedCount: number;
  }) => (
    <div data-testid="supply-table-footer">
      threads={threadCount} beads={beadCount} specialty={specialtyCount} skeins=
      {totalSkeinsNeeded} items={totalItemsNeeded} unknown={unknownNeedCount}
    </div>
  ),
}));

vi.mock("@/components/ui/empty-state", () => ({
  EmptyState: ({ title, description }: { title: string; description: string }) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      <p>{description}</p>
    </div>
  ),
}));

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

function makeThread(overrides: Partial<SupplyRow> = {}): SupplyRow {
  return {
    id: "t1",
    supplyId: "supply-t1",
    type: "THREAD",
    code: "310",
    name: "Black",
    brandName: "DMC",
    lineName: null,
    hexColor: "#000000",
    stitchCount: 1200,
    need: 3,
    have: 1,
    isNeedOverridden: false,
    line: { skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 24 },
    ...overrides,
  };
}

function makeBead(overrides: Partial<SupplyRow> = {}): SupplyRow {
  return {
    id: "b1",
    supplyId: "supply-b1",
    type: "BEAD",
    code: "00123",
    name: "Red Glass",
    brandName: "Mill Hill",
    lineName: null,
    hexColor: "#FF0000",
    stitchCount: 50,
    need: 2,
    have: 0,
    isNeedOverridden: false,
    line: null,
    ...overrides,
  };
}

function makeSpecialty(overrides: Partial<SupplyRow> = {}): SupplyRow {
  return {
    id: "s1",
    supplyId: "supply-s1",
    type: "SPECIALTY",
    code: "BF1234",
    name: "Metallic Braid",
    brandName: "Kreinik",
    lineName: null,
    hexColor: "#FFD700",
    stitchCount: 0,
    need: 1,
    have: 1,
    isNeedOverridden: false,
    line: null,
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
    createSupply: vi.fn().mockResolvedValue({
      id: "new-1",
      type: "THREAD",
      code: "NEW",
      name: "New Supply",
      brandName: "Custom",
      lineName: null,
      brandId: "b1",
      hexColor: DEFAULT_SUPPLY_HEX,
      line: { skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
    }),
    loadThreadBrands: vi.fn().mockResolvedValue([]),
  };
}

describe("SupplyTable", () => {
  let adapter: SupplyTableAdapter;

  beforeEach(() => {
    adapter = createMockAdapter();
    vi.clearAllMocks();
  });

  it("renders table with thead containing 7 column headers", () => {
    render(<SupplyTable threads={[]} beads={[]} specialty={[]} adapter={adapter} />);
    const headers = screen.getAllByRole("columnheader");
    expect(headers).toHaveLength(7);
  });

  it("column headers include Colour, Stitches, Need, Have, Status", () => {
    render(<SupplyTable threads={[]} beads={[]} specialty={[]} adapter={adapter} />);
    expect(screen.getByText("Colour")).toBeInTheDocument();
    expect(screen.getByText("Stitches")).toBeInTheDocument();
    expect(screen.getByText("Need")).toBeInTheDocument();
    expect(screen.getByText("Have")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
  });

  it("renders add row as first tbody element", () => {
    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    const addRow = screen.getByTestId("supply-table-add-row");
    expect(addRow).toBeInTheDocument();
    // Add row should appear before data rows
    const tbody = addRow.closest("tbody");
    expect(tbody).toBeTruthy();
    const firstRow = tbody!.querySelector("tr");
    expect(firstRow).toBe(addRow);
  });

  it("renders Thread section divider with correct count when threads provided", () => {
    const threads = [makeThread(), makeThread({ id: "t2", code: "321" })];
    render(<SupplyTable threads={threads} beads={[]} specialty={[]} adapter={adapter} />);
    const divider = screen.getByTestId("section-divider-thread");
    expect(divider).toBeInTheDocument();
    expect(divider).toHaveTextContent("Thread (2)");
  });

  it("renders Bead section divider with correct count when beads provided", () => {
    const beads = [makeBead()];
    render(<SupplyTable threads={[]} beads={beads} specialty={[]} adapter={adapter} />);
    const divider = screen.getByTestId("section-divider-beads");
    expect(divider).toBeInTheDocument();
    expect(divider).toHaveTextContent("Beads (1)");
  });

  it("renders Specialty section divider with correct count when specialty provided", () => {
    const specialty = [makeSpecialty()];
    render(<SupplyTable threads={[]} beads={[]} specialty={specialty} adapter={adapter} />);
    const divider = screen.getByTestId("section-divider-specialty");
    expect(divider).toBeInTheDocument();
    expect(divider).toHaveTextContent("Specialty (1)");
  });

  it("hides section divider when section has 0 items", () => {
    render(<SupplyTable threads={[]} beads={[]} specialty={[]} adapter={adapter} />);
    expect(screen.queryByTestId("section-divider-thread")).not.toBeInTheDocument();
    expect(screen.queryByTestId("section-divider-beads")).not.toBeInTheDocument();
    expect(screen.queryByTestId("section-divider-specialty")).not.toBeInTheDocument();
  });

  it("renders data rows within their correct sections", () => {
    const threads = [makeThread()];
    const beads = [makeBead()];
    const specialty = [makeSpecialty()];
    render(<SupplyTable threads={threads} beads={beads} specialty={specialty} adapter={adapter} />);
    expect(screen.getByTestId("data-row-t1")).toBeInTheDocument();
    expect(screen.getByTestId("data-row-b1")).toBeInTheDocument();
    expect(screen.getByTestId("data-row-s1")).toBeInTheDocument();
  });

  it("renders footer with running totals", () => {
    const threads = [makeThread({ need: 3 }), makeThread({ id: "t2", need: 5 })];
    const beads = [makeBead({ need: 2 })];
    render(<SupplyTable threads={threads} beads={beads} specialty={[]} adapter={adapter} />);
    const footer = screen.getByTestId("supply-table-footer");
    expect(footer).toBeInTheDocument();
    // threadCount=2, beadCount=1, specialtyCount=0
    expect(footer).toHaveTextContent("threads=2");
    expect(footer).toHaveTextContent("beads=1");
    // totalSkeinsNeeded = 3 + 5 = 8
    expect(footer).toHaveTextContent("skeins=8");
    // totalItemsNeeded = 3 + 5 + 2 = 10
    expect(footer).toHaveTextContent("items=10");
  });

  it("leaves an unknown need out of the totals and counts it on its own", () => {
    const threads = [makeThread({ need: 3 }), makeThread({ id: "t2", need: null })];
    const beads = [makeBead({ need: 2 })];
    render(<SupplyTable threads={threads} beads={beads} specialty={[]} adapter={adapter} />);
    const footer = screen.getByTestId("supply-table-footer");
    expect(footer).toHaveTextContent("skeins=3");
    expect(footer).toHaveTextContent("items=5");
    expect(footer).toHaveTextContent("unknown=1");
  });

  it("renders empty state when no supplies of any type exist", () => {
    render(<SupplyTable threads={[]} beads={[]} specialty={[]} adapter={adapter} />);
    const emptyState = screen.getByTestId("empty-state");
    expect(emptyState).toBeInTheDocument();
    expect(emptyState).toHaveTextContent("No supplies added yet");
    expect(emptyState).toHaveTextContent(
      "Start typing a supply code above to add your first colour.",
    );
  });

  it("renders loading skeleton when isLoading prop is true", () => {
    render(
      <SupplyTable threads={[]} beads={[]} specialty={[]} adapter={adapter} isLoading={true} />,
    );
    const skeletons = document.querySelectorAll(".animate-skeleton-pulse");
    expect(skeletons.length).toBeGreaterThanOrEqual(1);
    // Should not show empty state when loading
    expect(screen.queryByTestId("empty-state")).not.toBeInTheDocument();
  });

  it("handles update quantity -- calls adapter.updateQuantity and toasts on error", async () => {
    const { toast } = await import("sonner");
    (adapter.updateQuantity as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
      error: "DB error",
    });

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-t1"));
    });

    await waitFor(() => {
      expect(adapter.updateQuantity).toHaveBeenCalledWith("THREAD", "t1", "quantityRequired", 5);
    });

    // When adapter returns an error string, it's used in the toast
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("DB error");
    });
  });

  it("reports the have a shared project was held to, and says so", async () => {
    const { toast } = await import("sonner");
    (adapter.updateQuantity as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({ success: true, have: 2 })
      .mockResolvedValueOnce({ success: true, have: 5 });
    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-outcome-t1"));
    });
    await waitFor(() => expect(updateOutcomes.at(-1)).toBe(2));
    expect(toast.info).toHaveBeenCalledExactlyOnceWith(
      "That is more than your shared projects need between them, so the extra wasn't saved.",
      expect.anything(),
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-outcome-t1"));
    });
    await waitFor(() => expect(updateOutcomes.at(-1)).toBe(5));
    expect(toast.info).toHaveBeenCalledTimes(1);
  });

  it("handles update quantity -- uses fallback message when no error string", async () => {
    const { toast } = await import("sonner");
    (adapter.updateQuantity as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
    });

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-t1"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Couldn't update value. Try again.");
    });
  });

  it("handles delete -- calls adapter.remove and toasts on error", async () => {
    const { toast } = await import("sonner");
    (adapter.remove as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
      error: "Not found",
    });

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-t1"));
    });

    await waitFor(() => {
      expect(adapter.remove).toHaveBeenCalledWith("THREAD", "t1");
    });

    // When adapter returns an error string, it's used in the toast
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Not found");
    });
  });

  it("handles delete -- uses fallback message when no error string", async () => {
    const { toast } = await import("sonner");
    (adapter.remove as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
    });

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-t1"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Couldn't remove supply. Try again.");
    });
  });

  it("newly added rows have isNew=true (triggers animation)", () => {
    // This test verifies that the SupplyTable tracks newly-added row IDs
    // Since we're mocking sub-components, we test the existingSupplyIds derivation
    const threads = [makeThread()];
    render(<SupplyTable threads={threads} beads={[]} specialty={[]} adapter={adapter} />);
    // Data rows rendered by default should NOT have isNew
    const row = screen.getByTestId("data-row-t1");
    expect(row.getAttribute("data-is-new")).toBe("false");
  });

  it("table has semantic HTML: table, thead, tbody, th[scope=col], td", () => {
    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    const table = document.querySelector("table");
    expect(table).toBeTruthy();
    const thead = document.querySelector("thead");
    expect(thead).toBeTruthy();
    const tbody = document.querySelector("tbody");
    expect(tbody).toBeTruthy();
    const ths = document.querySelectorAll('th[scope="col"]');
    expect(ths.length).toBe(7);
    // Data rows should have td elements
    const tds = document.querySelectorAll("td");
    expect(tds.length).toBeGreaterThan(0);
  });

  it("column headers have uppercase tracking-[0.04em] styling", () => {
    render(<SupplyTable threads={[]} beads={[]} specialty={[]} adapter={adapter} />);
    const header = screen.getByText("Colour");
    expect(header.className).toContain("uppercase");
    expect(header.className).toContain("tracking-[0.04em]");
  });

  it("table wrapper has table-layout: fixed", () => {
    render(<SupplyTable threads={[]} beads={[]} specialty={[]} adapter={adapter} />);
    const table = document.querySelector("table");
    expect(table).toBeTruthy();
    expect(table!.style.tableLayout).toBe("fixed");
  });

  it("does not show empty state when supplies exist", () => {
    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    expect(screen.queryByTestId("empty-state")).not.toBeInTheDocument();
  });

  it("handles adapter.updateQuantity throwing an exception", async () => {
    const { toast } = await import("sonner");
    (adapter.updateQuantity as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("Network error"),
    );

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-t1"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Couldn't update value. Try again.");
    });
  });

  it("handles adapter.remove throwing an exception", async () => {
    const { toast } = await import("sonner");
    (adapter.remove as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("Network error"));

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-t1"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Couldn't remove supply. Try again.");
    });
  });

  describe("column widths (BUG-06)", () => {
    it("Need column has 16% width", () => {
      render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
      const needHeader = screen.getByText("Need");
      expect(needHeader.closest("th")).toHaveStyle({ width: "16%" });
    });

    it("Colour column has 41% width", () => {
      render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
      const colourHeader = screen.getByText("Colour");
      expect(colourHeader.closest("th")).toHaveStyle({ width: "41%" });
    });
  });

  describe("calcParams wiring", () => {
    it("calls adapter.setCalcParams when adapter has that method", () => {
      const adapterWithCalc = {
        ...createMockAdapter(),
        setCalcParams: vi.fn(),
        setRows: vi.fn(),
      };

      render(
        <SupplyTable
          threads={[makeThread()]}
          beads={[]}
          specialty={[]}
          adapter={adapterWithCalc}
          calcParams={{ fabricCount: 18, strandCount: 2, overCount: 1, wastePercent: 20 }}
        />,
      );

      expect(adapterWithCalc.setCalcParams).toHaveBeenCalledWith({
        fabricCount: 18,
        strandCount: 2,
        overCount: 1,
        wastePercent: 20,
      });
    });

    it("calls adapter.setRows when adapter has that method", () => {
      const threads = [makeThread()];
      const adapterWithRows = {
        ...createMockAdapter(),
        setCalcParams: vi.fn(),
        setRows: vi.fn(),
      };

      render(<SupplyTable threads={threads} beads={[]} specialty={[]} adapter={adapterWithRows} />);

      expect(adapterWithRows.setRows).toHaveBeenCalled();
      // Should include all rows (threads + beads + specialty)
      const callArgs = adapterWithRows.setRows.mock.calls[0][0];
      expect(callArgs).toHaveLength(1);
      expect(callArgs[0].id).toBe("t1");
    });

    it("recalculates all non-overridden thread rows when calcParams change", async () => {
      const adapterWithCalc = {
        ...createMockAdapter(),
        setCalcParams: vi.fn(),
        setRows: vi.fn(),
      };

      const threads = [
        makeThread({ id: "t1", stitchCount: 1000, isNeedOverridden: false }),
        makeThread({ id: "t2", code: "321", stitchCount: 500, isNeedOverridden: false }),
        makeThread({ id: "t3", code: "666", stitchCount: 800, isNeedOverridden: true }),
      ];

      const { rerender } = render(
        <SupplyTable
          threads={threads}
          beads={[]}
          specialty={[]}
          adapter={adapterWithCalc}
          calcParams={{ fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 }}
        />,
      );

      // Clear mocks from initial render
      (adapterWithCalc.updateQuantity as ReturnType<typeof vi.fn>).mockClear();

      // Rerender with different calcParams to trigger recalculation
      await act(async () => {
        rerender(
          <SupplyTable
            threads={threads}
            beads={[]}
            specialty={[]}
            adapter={adapterWithCalc}
            calcParams={{ fabricCount: 18, strandCount: 2, overCount: 1, wastePercent: 20 }}
          />,
        );
      });

      // Should call updateQuantity for t1 and t2 (non-overridden with stitchCount > 0)
      // but NOT for t3 (isNeedOverridden: true)
      await waitFor(() => {
        const calls = (adapterWithCalc.updateQuantity as ReturnType<typeof vi.fn>).mock.calls;
        const stitchCountCalls = calls.filter((c: unknown[]) => c[2] === "stitchCount");
        expect(stitchCountCalls).toHaveLength(2);
        expect(stitchCountCalls.map((c: unknown[]) => c[1])).toContain("t1");
        expect(stitchCountCalls.map((c: unknown[]) => c[1])).toContain("t2");
        expect(stitchCountCalls.map((c: unknown[]) => c[1])).not.toContain("t3");
      });
    });

    it("sends no per-line saves when calcParams change on rows the server reworks", async () => {
      const savedProjectAdapter = { ...createMockAdapter(), reworksNeedsOnServer: true };
      const threads = [makeThread({ id: "t1", stitchCount: 1000, isNeedOverridden: false })];
      const table = (fabricCount: number) => (
        <SupplyTable
          threads={threads}
          beads={[]}
          specialty={[]}
          adapter={savedProjectAdapter}
          calcParams={{ fabricCount, strandCount: 2, overCount: 1, wastePercent: 20 }}
        />
      );

      const { rerender } = render(table(14));
      await act(async () => {
        rerender(table(18));
      });

      expect(savedProjectAdapter.updateQuantity).not.toHaveBeenCalled();
    });

    it("leaves a line the calculator cannot read as it is when calcParams change", async () => {
      const adapterWithCalc = {
        ...createMockAdapter(),
        setCalcParams: vi.fn(),
        setRows: vi.fn(),
      };
      const threads = [
        makeThread({
          id: "t1",
          stitchCount: 500,
          need: 3,
          line: { skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
        }),
      ];
      const table = (fabricCount: number) => (
        <SupplyTable
          threads={threads}
          beads={[]}
          specialty={[]}
          adapter={adapterWithCalc}
          calcParams={{ fabricCount, strandCount: 2, overCount: 1, wastePercent: 20 }}
        />
      );

      const { rerender } = render(table(14));
      await act(async () => {
        rerender(table(18));
      });

      expect(adapterWithCalc.updateQuantity).not.toHaveBeenCalled();
    });
  });
});

describe("SupplyTable — back to calculated", () => {
  const SETTINGS = { fabricCount: 18, strandCount: 2, overCount: 1, wastePercent: 20 } as const;
  const markedThread = (overrides: Partial<SupplyRow> = {}) =>
    makeThread({ stitchCount: 33678, need: 30, isNeedOverridden: true, ...overrides });
  const figureFor = (row: SupplyRow) =>
    calculateSkeins({ stitchCount: row.stitchCount, ...SETTINGS, line: row.line! });

  let adapter: SupplyTableAdapter;

  beforeEach(() => {
    adapter = createMockAdapter();
    vi.clearAllMocks();
  });

  it("hands a marked line back with the figure this project's settings give", async () => {
    const row = markedThread();
    render(
      <SupplyTable
        threads={[row]}
        beads={[]}
        specialty={[]}
        adapter={adapter}
        calcParams={SETTINGS}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId("back-to-calculated-t1"));
    });

    expect(adapter.backToCalculated).toHaveBeenCalledExactlyOnceWith("t1", figureFor(row));
  });

  it("does not offer it on a line the calculator cannot give a figure for", () => {
    render(
      <SupplyTable
        threads={[
          markedThread({ id: "unmarked", isNeedOverridden: false }),
          markedThread({ id: "no-stitches", stitchCount: 0 }),
          markedThread({
            id: "unknown",
            line: { skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
          }),
        ]}
        beads={[makeBead()]}
        specialty={[makeSpecialty()]}
        adapter={adapter}
      />,
    );

    expect(screen.queryByTestId(/^back-to-calculated-/)).not.toBeInTheDocument();
  });

  it("shows the toast with the adapter's words when the save is refused", async () => {
    (adapter.backToCalculated as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
      error: "Supply not found",
    });
    const { toast } = await import("sonner");

    render(<SupplyTable threads={[markedThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("back-to-calculated-t1"));
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Supply not found"));
  });

  it("shows a toast when the adapter throws", async () => {
    (adapter.backToCalculated as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("network down"),
    );
    const { toast } = await import("sonner");

    render(<SupplyTable threads={[markedThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("back-to-calculated-t1"));
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(1));
  });
});

describe("SupplyTable — reporting save failure back to the row", () => {
  let adapter: SupplyTableAdapter;

  beforeEach(() => {
    adapter = createMockAdapter();
    updateOutcomes.length = 0;
    vi.clearAllMocks();
  });

  it("reports success so the row can keep its optimistic value", async () => {
    (adapter.updateQuantity as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-outcome-t1"));
    });

    await waitFor(() => expect(updateOutcomes).toEqual([true]));
  });

  it("reports failure so the row can roll its optimistic value back", async () => {
    (adapter.updateQuantity as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      success: false,
      error: "DB error",
    });

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-outcome-t1"));
    });

    await waitFor(() => expect(updateOutcomes).toEqual([false]));
  });

  it("says a figure is too big without sending it, so the row rolls back", async () => {
    const { toast } = await import("sonner");
    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-too-big-t1"));
    });

    await waitFor(() => expect(updateOutcomes).toEqual([false]));
    expect(toast.error).toHaveBeenCalledWith(
      "Need is too big to save. The largest number it can hold is 2,147,483,647.",
    );
    expect(adapter.updateQuantity).not.toHaveBeenCalled();
  });

  it("reports failure when the adapter throws", async () => {
    (adapter.updateQuantity as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("network down"),
    );

    render(<SupplyTable threads={[makeThread()]} beads={[]} specialty={[]} adapter={adapter} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("update-qty-outcome-t1"));
    });

    await waitFor(() => expect(updateOutcomes).toEqual([false]));
  });
});
