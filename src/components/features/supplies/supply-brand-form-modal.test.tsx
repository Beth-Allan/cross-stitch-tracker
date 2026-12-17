import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@/__tests__/test-utils";
import userEvent from "@testing-library/user-event";
import { createMockSupplyBrand } from "@/__tests__/mocks";
import type { SupplyBrandWithCounts } from "@/types/supply";
import { SupplyBrandFormModal } from "./supply-brand-form-modal";

const mockCreateSupplyBrand = vi.fn();
const mockUpdateSupplyBrand = vi.fn();

vi.mock("@/lib/actions/supply-actions", () => ({
  createSupplyBrand: (...args: unknown[]) => mockCreateSupplyBrand(...args),
  updateSupplyBrand: (...args: unknown[]) => mockUpdateSupplyBrand(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

/** Kreinik cut down to two of its lines, the second with its length in yards and its cut unknown. */
const kreinik: SupplyBrandWithCounts = {
  ...createMockSupplyBrand({ id: "brand-k", name: "Kreinik", website: null }),
  _count: { threads: 300, beads: 0, specialtyItems: 0 },
  threadLines: [
    {
      id: "line-bf",
      name: "Blending Filament",
      skeinLengthMm: 50000,
      strandStructure: "USED_WHOLE",
      cutLengthInches: 15,
    },
    {
      id: "line-8",
      name: "Fine #8 Braid",
      skeinLengthMm: 10058,
      strandStructure: "USED_WHOLE",
      cutLengthInches: null,
    },
  ],
};

const millHill: SupplyBrandWithCounts = {
  ...createMockSupplyBrand({ id: "brand-mh", name: "Mill Hill", supplyType: "BEAD" }),
  _count: { threads: 0, beads: 540, specialtyItems: 0 },
  threadLines: [],
};

function renderEditing(brand: SupplyBrandWithCounts) {
  render(<SupplyBrandFormModal open onOpenChange={vi.fn()} brand={brand} />);
}

describe("SupplyBrandFormModal — a brand's thread lines", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateSupplyBrand.mockResolvedValue({ success: true, brand: kreinik });
    mockCreateSupplyBrand.mockResolvedValue({ success: true, brand: kreinik });
  });

  it("shows each saved line with its name, length, strands and cut", () => {
    renderEditing(kreinik);

    const names = screen.getAllByLabelText("Line name");
    expect(names.map((input) => (input as HTMLInputElement).value)).toEqual([
      "Blending Filament",
      "Fine #8 Braid",
    ]);
    const lengths = screen.getAllByLabelText("Skein length");
    expect(lengths.map((input) => (input as HTMLInputElement).value)).toEqual(["50", "11"]);
    const units = screen.getAllByLabelText("Length unit");
    expect(units.map((select) => (select as HTMLSelectElement).value)).toEqual(["m", "yd"]);
    const strands = screen.getAllByLabelText("Strands");
    expect(strands.map((select) => (select as HTMLSelectElement).value)).toEqual([
      "USED_WHOLE",
      "USED_WHOLE",
    ]);
    const cuts = screen.getAllByLabelText("Cut (inches)");
    expect(cuts.map((input) => (input as HTMLInputElement).value)).toEqual(["15", ""]);
  });

  it("offers no strand structure of its own: a line's strands start as not known", async () => {
    const user = userEvent.setup();
    renderEditing({ ...kreinik, name: "Weeks Dye Works" });

    await user.click(screen.getByRole("button", { name: "Add a line" }));

    const strands = screen.getAllByLabelText("Strands");
    expect((strands[2] as HTMLSelectElement).value).toBe("");
    expect((screen.getAllByLabelText("Cut (inches)")[2] as HTMLInputElement).value).toBe("");
    expect(screen.getAllByRole("option", { name: "Not known" }).length).toBeGreaterThan(0);
  });

  it("starts a new Kreinik line used whole with a 15-inch cut, as Beth gave for every Kreinik line", async () => {
    // THR-013: every Kreinik line is used whole; THR-016 and D-44: Kreinik is cut to 15 inches
    const user = userEvent.setup();
    renderEditing(kreinik);

    await user.click(screen.getByRole("button", { name: "Add a line" }));

    expect((screen.getAllByLabelText("Strands")[2] as HTMLSelectElement).value).toBe("USED_WHOLE");
    expect((screen.getAllByLabelText("Cut (inches)")[2] as HTMLInputElement).value).toBe("15");
    expect((screen.getAllByLabelText("Skein length")[2] as HTMLInputElement).value).toBe("");
  });

  it("sends every line as typed, a new one included, when the brand is saved", async () => {
    const user = userEvent.setup();
    renderEditing(kreinik);

    await user.click(screen.getByRole("button", { name: "Add a line" }));
    const names = screen.getAllByLabelText("Line name");
    await user.type(names[2], "Ribbon");
    await user.type(screen.getAllByLabelText("Skein length")[2], "10");
    await user.selectOptions(screen.getAllByLabelText("Length unit")[2], "yd");
    await user.selectOptions(screen.getAllByLabelText("Strands")[2], "USED_WHOLE");
    await user.clear(screen.getAllByLabelText("Cut (inches)")[2]);
    await user.type(screen.getAllByLabelText("Cut (inches)")[2], "15");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(mockUpdateSupplyBrand).toHaveBeenCalled());
    expect(mockUpdateSupplyBrand).toHaveBeenCalledWith("brand-k", {
      name: "Kreinik",
      website: "",
      supplyType: "THREAD",
      lines: [
        {
          id: "line-bf",
          name: "Blending Filament",
          skeinLength: "50",
          skeinLengthUnit: "m",
          strandStructure: "USED_WHOLE",
          cutLengthInches: "15",
        },
        {
          id: "line-8",
          name: "Fine #8 Braid",
          skeinLength: "11",
          skeinLengthUnit: "yd",
          strandStructure: "USED_WHOLE",
          cutLengthInches: "",
        },
        {
          name: "Ribbon",
          skeinLength: "10",
          skeinLengthUnit: "yd",
          strandStructure: "USED_WHOLE",
          cutLengthInches: "15",
        },
      ],
    });
  });

  it("lets a line be renamed and its length cleared, leaving it unknown", async () => {
    const user = userEvent.setup();
    renderEditing(kreinik);

    const [name] = screen.getAllByLabelText("Line name");
    await user.clear(name);
    await user.type(name, "Blending Filament 032");
    await user.clear(screen.getAllByLabelText("Skein length")[0]);
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(mockUpdateSupplyBrand).toHaveBeenCalled());
    const [line] = mockUpdateSupplyBrand.mock.calls[0][1].lines;
    expect(line).toMatchObject({ id: "line-bf", name: "Blending Filament 032", skeinLength: "" });
  });

  it("starts a new thread brand with one blank line, and sends it", async () => {
    const user = userEvent.setup();
    render(<SupplyBrandFormModal open onOpenChange={vi.fn()} brand={null} />);

    expect(screen.getAllByLabelText("Line name")).toHaveLength(1);
    await user.type(screen.getByPlaceholderText("e.g., DMC"), "Weeks Dye Works");
    await user.type(screen.getByLabelText("Skein length"), "5");
    await user.selectOptions(screen.getByLabelText("Length unit"), "yd");
    await user.click(screen.getByRole("button", { name: "Add Brand" }));

    await waitFor(() => expect(mockCreateSupplyBrand).toHaveBeenCalled());
    expect(mockCreateSupplyBrand.mock.calls[0][0].lines).toEqual([
      {
        name: "",
        skeinLength: "5",
        skeinLengthUnit: "yd",
        strandStructure: "",
        cutLengthInches: "",
      },
    ]);
  });

  it("shows no lines for a bead brand, and sends none", async () => {
    const user = userEvent.setup();
    mockUpdateSupplyBrand.mockResolvedValueOnce({ success: true, brand: millHill });
    renderEditing(millHill);

    expect(screen.queryByLabelText("Line name")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a line" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(mockUpdateSupplyBrand).toHaveBeenCalled());
    expect(mockUpdateSupplyBrand.mock.calls[0][1]).not.toHaveProperty("lines");
  });

  it("shows the server's refusal in the form and keeps it open", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mockUpdateSupplyBrand.mockResolvedValueOnce({
      success: false,
      error: 'Two lines can\'t both be called "ribbon".',
    });
    render(<SupplyBrandFormModal open onOpenChange={onOpenChange} brand={kreinik} />);

    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      'Two lines can\'t both be called "ribbon".',
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
