import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { CalculatorCard } from "./calculator-card";
import type { CalcParams } from "@/components/features/supply-table/types";

// Mock SearchableSelect since it uses Popover/Command internals
vi.mock("./searchable-select", () => ({
  SearchableSelect: ({
    options,
    value,
    onChange,
    placeholder,
    emptyMessage,
  }: {
    options: { value: string; label: string }[];
    value: string | null;
    onChange: (value: string | null) => void;
    placeholder?: string;
    emptyMessage?: string;
  }) => (
    <select
      data-testid="fabric-select"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      aria-label={placeholder}
      data-empty-message={emptyMessage ?? ""}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

// Mock EditableNumber to simplify interaction testing
vi.mock("@/components/features/charts/editable-number", () => ({
  EditableNumber: ({
    value,
    onSave,
    ariaLabel,
    formatDisplay,
  }: {
    value: number;
    onSave: (v: number) => void;
    ariaLabel?: string;
    min?: number;
    max?: number;
    formatDisplay?: (v: number) => string;
    className?: string;
  }) => (
    <button
      data-testid={`editable-${ariaLabel?.toLowerCase().replace(/\s+/g, "-") ?? "number"}`}
      aria-label={ariaLabel}
      onClick={() => onSave(value + 1)}
    >
      {formatDisplay ? formatDisplay(value) : value}
    </button>
  ),
}));

describe("CalculatorCard", () => {
  const defaultCalcParams: CalcParams = {
    fabricCount: 14,
    strandCount: 2,
    overCount: 1,
    wastePercent: 20,
  };

  const defaultFabricOptions = [
    { value: "fab-1", label: "28ct Cashel Linen", count: 28 },
    { value: "fab-2", label: "14ct Aida", count: 14 },
  ];

  const defaultProps = {
    calcParams: defaultCalcParams,
    onCalcParamsChange: vi.fn(),
    fabricId: null as string | null,
    onFabricChange: vi.fn(),
    fabricOptions: defaultFabricOptions,
    plannedFabricCount: null as number | null,
    design: { name: "Guitar", stitchesWide: 62, stitchesHigh: 50 },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders "Skein Calculator" title', () => {
    render(<CalculatorCard {...defaultProps} />);
    expect(screen.getByText("Skein Calculator")).toBeInTheDocument();
  });

  it('renders fabric dropdown with "Select fabric..." placeholder when no fabric selected', () => {
    render(<CalculatorCard {...defaultProps} />);
    const select = screen.getByTestId("fabric-select");
    expect(select).toBeInTheDocument();
    expect(screen.getByText("Select fabric...")).toBeInTheDocument();
  });

  it("renders Over segmented control with buttons for 1 and 2", () => {
    render(<CalculatorCard {...defaultProps} />);
    expect(screen.getByRole("button", { name: /stitch over 1 thread/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /stitch over 2 thread/i })).toBeInTheDocument();
  });

  it("Over button 1 shows active state (aria-pressed=true) when overCount is 1", () => {
    render(<CalculatorCard {...defaultProps} />);
    const over1 = screen.getByRole("button", { name: /stitch over 1 thread/i });
    expect(over1).toHaveAttribute("aria-pressed", "true");
    const over2 = screen.getByRole("button", { name: /stitch over 2 thread/i });
    expect(over2).toHaveAttribute("aria-pressed", "false");
  });

  it("Over button 2 shows active state when overCount is 2", () => {
    render(
      <CalculatorCard {...defaultProps} calcParams={{ ...defaultCalcParams, overCount: 2 }} />,
    );
    const over2 = screen.getByRole("button", { name: /stitch over 2 thread/i });
    expect(over2).toHaveAttribute("aria-pressed", "true");
    const over1 = screen.getByRole("button", { name: /stitch over 1 thread/i });
    expect(over1).toHaveAttribute("aria-pressed", "false");
  });

  it("clicking Over button calls onCalcParamsChange with updated overCount", async () => {
    const user = userEvent.setup();
    const onCalcParamsChange = vi.fn();
    render(<CalculatorCard {...defaultProps} onCalcParamsChange={onCalcParamsChange} />);

    await user.click(screen.getByRole("button", { name: /stitch over 2 thread/i }));
    expect(onCalcParamsChange).toHaveBeenCalledWith({
      ...defaultCalcParams,
      overCount: 2,
    });
  });

  it("renders Strands editable number", () => {
    render(<CalculatorCard {...defaultProps} />);
    expect(screen.getByTestId("editable-strand-count")).toBeInTheDocument();
  });

  it("renders Waste editable number with % suffix", () => {
    render(<CalculatorCard {...defaultProps} />);
    const waste = screen.getByTestId("editable-waste-percentage");
    expect(waste).toBeInTheDocument();
    expect(waste).toHaveTextContent("20%");
  });

  it("selecting fabric calls onFabricChange with fabric ID", async () => {
    const user = userEvent.setup();
    const onFabricChange = vi.fn();
    render(<CalculatorCard {...defaultProps} onFabricChange={onFabricChange} />);

    const select = screen.getByTestId("fabric-select");
    await user.selectOptions(select, "fab-1");
    expect(onFabricChange).toHaveBeenCalledWith("fab-1", 28);
  });

  it("selecting fabric delegates fabricCount update to parent via onFabricChange, not onCalcParamsChange", async () => {
    const user = userEvent.setup();
    const onCalcParamsChange = vi.fn();
    const onFabricChange = vi.fn();
    render(
      <CalculatorCard
        {...defaultProps}
        onCalcParamsChange={onCalcParamsChange}
        onFabricChange={onFabricChange}
      />,
    );

    const select = screen.getByTestId("fabric-select");
    await user.selectOptions(select, "fab-1");
    // Parent handles fabricCount via onFabricChange — child should NOT double-update
    expect(onFabricChange).toHaveBeenCalledWith("fab-1", 28);
    expect(onCalcParamsChange).not.toHaveBeenCalled();
  });

  it("clearing the fabric hands back the no-fabric count, not the cleared piece's count", async () => {
    const user = userEvent.setup();
    const onFabricChange = vi.fn();
    render(
      <CalculatorCard
        {...defaultProps}
        calcParams={{ ...defaultCalcParams, fabricCount: 28 }}
        fabricId="fab-1"
        onFabricChange={onFabricChange}
      />,
    );

    await user.selectOptions(screen.getByTestId("fabric-select"), "");

    expect(onFabricChange).toHaveBeenCalledWith(null, 14);
  });

  it("clearing the fabric hands back the project's own count when it has one (D-113)", async () => {
    const user = userEvent.setup();
    const onFabricChange = vi.fn();
    render(
      <CalculatorCard
        {...defaultProps}
        calcParams={{ ...defaultCalcParams, fabricCount: 28 }}
        fabricId="fab-1"
        plannedFabricCount={18}
        onFabricChange={onFabricChange}
      />,
    );

    await user.selectOptions(screen.getByTestId("fabric-select"), "");

    expect(onFabricChange).toHaveBeenCalledWith(null, 18);
  });

  it("with no fabric linked, offers the counts the app offers and hands back the one chosen (FAB-008)", async () => {
    const user = userEvent.setup();
    const onCalcParamsChange = vi.fn();
    render(<CalculatorCard {...defaultProps} onCalcParamsChange={onCalcParamsChange} />);

    const count = screen.getByRole("combobox", { name: "Fabric count" });
    expect(
      Array.from(count.querySelectorAll("option")).map((option) => option.textContent),
    ).toEqual(["14", "16", "18", "20", "22", "25", "28", "30", "32", "36", "40"]);
    expect(count).toHaveValue("14");

    await user.selectOptions(count, "18");

    expect(onCalcParamsChange).toHaveBeenCalledWith({ ...defaultCalcParams, fabricCount: 18 });
  });

  it("with a fabric linked, shows the fabric's count and takes no change to it (D-113)", () => {
    render(
      <CalculatorCard
        {...defaultProps}
        calcParams={{ ...defaultCalcParams, fabricCount: 28 }}
        fabricId="fab-1"
        plannedFabricCount={18}
      />,
    );

    expect(screen.queryByRole("combobox", { name: "Fabric count" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Fabric count" })).not.toBeInTheDocument();
    expect(screen.getByText("COUNT").parentElement).toHaveTextContent("28");
  });

  it('has role="group" and aria-label="Skein calculator settings"', () => {
    render(<CalculatorCard {...defaultProps} />);
    const group = screen.getByRole("group", {
      name: /skein calculator settings/i,
    });
    expect(group).toBeInTheDocument();
  });

  describe("a piece several projects are on", () => {
    const note = 'Shared piece · 18" x 27" · with Sugar Skull and Marigolds';
    const shared = { value: "fab-3", label: "Antique White", count: 28, sharedNote: note };
    const onIt = {
      ...defaultProps,
      fabricOptions: [shared, ...defaultFabricOptions],
      fabricId: "fab-3",
      calcParams: { ...defaultCalcParams, fabricCount: 28, overCount: 2 as const },
    };

    it("says who is on it, the design's size on it, and that fit is not checked", () => {
      render(<CalculatorCard {...onIt} />);

      expect(screen.getByText(note)).toBeInTheDocument();
      expect(
        screen.getByText(
          `Guitar would be 4.5" x 3.6" on it, with no margin added. The app doesn't check a shared piece for fit.`,
        ),
      ).toBeInTheDocument();
    });

    it("gives the size over 1 once over 1 is picked", () => {
      render(<CalculatorCard {...onIt} calcParams={{ ...onIt.calcParams, overCount: 1 }} />);

      expect(screen.getByText(/Guitar would be 2\.3" x 1\.8" on it/)).toBeInTheDocument();
    });

    it("gives no size for a design with no width and height", () => {
      render(
        <CalculatorCard {...onIt} design={{ name: "Guitar", stitchesWide: 0, stitchesHigh: 50 }} />,
      );

      expect(
        screen.getByText(
          "Guitar has no width and height recorded, so there is no size to show. The app doesn't check a shared piece for fit.",
        ),
      ).toBeInTheDocument();
    });

    it("says nothing for a spare piece, or before one is picked", () => {
      const { rerender } = render(<CalculatorCard {...onIt} fabricId="fab-1" />);
      expect(screen.queryByText(/shared piece/i)).not.toBeInTheDocument();

      rerender(<CalculatorCard {...onIt} fabricId={null} />);
      expect(screen.queryByText(/shared piece/i)).not.toBeInTheDocument();
    });
  });
});

describe("CalculatorCard — fabric list failed to load", () => {
  const props = {
    calcParams: {
      fabricCount: 14,
      strandCount: 2,
      overCount: 1,
      wastePercent: 20,
    } as CalcParams,
    plannedFabricCount: null,
    design: { name: "Guitar", stitchesWide: 62, stitchesHigh: 50 },
    onCalcParamsChange: vi.fn(),
    fabricId: null as string | null,
    onFabricChange: vi.fn(),
  };

  it("says the fabric list could not load instead of offering an empty picker", () => {
    render(<CalculatorCard {...props} fabricOptions={null} />);

    expect(screen.getByText("Couldn't load your fabric")).toBeInTheDocument();
    expect(screen.queryByText("Select fabric...")).not.toBeInTheDocument();
  });

  it("still offers the normal placeholder when the list genuinely has no fabric", () => {
    render(<CalculatorCard {...props} fabricOptions={[]} />);

    expect(screen.getByText("Select fabric...")).toBeInTheDocument();
    expect(screen.queryByText("Couldn't load your fabric")).not.toBeInTheDocument();
  });

  it("tells the open dropdown the fabric list could not load, not that there are no results", () => {
    render(<CalculatorCard {...props} fabricOptions={null} />);

    expect(screen.getByTestId("fabric-select")).toHaveAttribute(
      "data-empty-message",
      "Couldn't load your fabric. Try refreshing the page.",
    );
  });

  it("leaves the dropdown's generic no-results line alone when the list genuinely has no fabric", () => {
    render(<CalculatorCard {...props} fabricOptions={[]} />);

    expect(screen.getByTestId("fabric-select")).toHaveAttribute("data-empty-message", "");
  });
});
