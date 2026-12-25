import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, userEvent } from "@/__tests__/test-utils";
import { SupplyFormModal, type InitialData } from "./supply-form-modal";
import { createMockSupplyBrandWithLines, createMockThread } from "@/__tests__/mocks";
import type { SupplyBrandWithLines } from "@/types/supply";
import { beadSchema, threadSchema } from "@/lib/validations/supply";

const mockCreateThread = vi.fn();
const mockUpdateThread = vi.fn();
const mockCreateBead = vi.fn();
const mockUpdateBead = vi.fn();
const mockCreateSpecialtyItem = vi.fn();
const mockCreateSupplyBrand = vi.fn();

vi.mock("@/lib/actions/supply-actions", () => ({
  createThread: (...args: unknown[]) => mockCreateThread(...args),
  updateThread: (...args: unknown[]) => mockUpdateThread(...args),
  createBead: (...args: unknown[]) => mockCreateBead(...args),
  createSpecialtyItem: (...args: unknown[]) => mockCreateSpecialtyItem(...args),
  createSupplyBrand: (...args: unknown[]) => mockCreateSupplyBrand(...args),
  updateBead: (...args: unknown[]) => mockUpdateBead(...args),
  updateSpecialtyItem: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const dmcBrand = createMockSupplyBrandWithLines({
  id: "brand-dmc",
  name: "DMC",
  website: "https://www.dmc.com",
  supplyType: "THREAD",
});

const brands = [dmcBrand];

describe("SupplyFormModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders form fields for thread creation (brandId, colorCode, colorName, hexColor, colorFamily)", () => {
    render(
      <SupplyFormModal
        open={true}
        onOpenChange={vi.fn()}
        mode="create"
        supplyType="thread"
        brands={brands}
      />,
    );

    expect(screen.getByRole("button", { name: /Add Thread/i })).toBeInTheDocument();
    expect(screen.getByText("Brand")).toBeInTheDocument();
    expect(screen.getByLabelText(/Color Code/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Color Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Hex Color/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Color Family/i)).toBeInTheDocument();
  });

  it.each(["thread", "bead", "specialty"] as const)(
    "stops a %s's text boxes at the length the server takes",
    (supplyType) => {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType={supplyType}
          brands={brands}
        />,
      );

      expect(screen.getByLabelText(/(Color|Product) Code/i)).toHaveAttribute("maxlength", "50");
      expect(screen.getByLabelText(/Color Name/i)).toHaveAttribute("maxlength", "200");
      if (supplyType === "specialty") {
        expect(screen.getByLabelText(/Description/i)).toHaveAttribute("maxlength", "2000");
      }
    },
  );

  it("calls createThread on submit with valid data", async () => {
    const user = userEvent.setup();
    mockCreateThread.mockResolvedValue({ success: true, thread: createMockThread() });
    const onOpenChange = vi.fn();

    render(
      <SupplyFormModal
        open={true}
        onOpenChange={onOpenChange}
        mode="create"
        supplyType="thread"
        brands={brands}
      />,
    );

    await user.clear(screen.getByLabelText(/Color Code/i));
    await user.type(screen.getByLabelText(/Color Code/i), "310");
    await user.clear(screen.getByLabelText(/Color Name/i));
    await user.type(screen.getByLabelText(/Color Name/i), "Black");

    // Set hex color
    const hexInput = screen.getByLabelText(/Hex Color/i);
    await user.clear(hexInput);
    await user.type(hexInput, "#000000");

    // Submit the form
    const submitButton = screen.getByRole("button", { name: /Add Thread/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockCreateThread).toHaveBeenCalledWith(
        expect.objectContaining({
          colorCode: "310",
          colorName: "Black",
          hexColor: "#000000",
        }),
      );
    });
  });

  it("shows validation error for invalid hex color", async () => {
    const user = userEvent.setup();
    mockCreateThread.mockResolvedValue({
      success: false,
      error: "Must be a valid hex color (e.g., #FF5733)",
    });

    render(
      <SupplyFormModal
        open={true}
        onOpenChange={vi.fn()}
        mode="create"
        supplyType="thread"
        brands={brands}
      />,
    );

    // Fill required fields with invalid hex
    await user.clear(screen.getByLabelText(/Color Code/i));
    await user.type(screen.getByLabelText(/Color Code/i), "310");
    await user.clear(screen.getByLabelText(/Color Name/i));
    await user.type(screen.getByLabelText(/Color Name/i), "Black");

    const hexInput = screen.getByLabelText(/Hex Color/i);
    await user.clear(hexInput);
    await user.type(hexInput, "invalid");

    const submitButton = screen.getByRole("button", { name: /Add Thread/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/Must be a valid hex color/)).toBeInTheDocument();
    });
  });

  describe("a thread with no published colour", () => {
    const colourless = {
      id: "thread-k002",
      brandId: "brand-dmc",
      colorCode: "002",
      colorName: "Gold",
      hexColor: null,
      colorFamily: null,
      discontinued: false,
      substituteNote: null,
    };

    function renderEdit() {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          supplyType="thread"
          brands={brands}
          initialData={colourless}
        />,
      );
    }

    it("opens with an empty colour box, Unclassified and the empty swatch", () => {
      renderEdit();

      expect(screen.getByLabelText(/Hex Color/i)).toHaveValue("");
      expect(screen.getByLabelText(/Color Family/i)).toHaveDisplayValue("Unclassified");
      expect(screen.getByRole("img", { name: "No published colour" })).toBeInTheDocument();
    });

    it("stays colourless when saved without picking a colour", async () => {
      const user = userEvent.setup();
      mockUpdateThread.mockResolvedValue({ success: true });
      renderEdit();

      await user.clear(screen.getByLabelText(/Color Name/i));
      await user.type(screen.getByLabelText(/Color Name/i), "Gold Metallic");
      await user.click(screen.getByRole("button", { name: /Save Changes/i }));

      await waitFor(() => expect(mockUpdateThread).toHaveBeenCalledTimes(1));
      const [id, payload] = mockUpdateThread.mock.calls[0];
      expect(id).toBe("thread-k002");
      expect(threadSchema.parse(payload)).toMatchObject({
        colorName: "Gold Metallic",
        hexColor: null,
        colorFamily: null,
      });
    });

    it("takes a colour Beth picks by hand", async () => {
      const user = userEvent.setup();
      mockUpdateThread.mockResolvedValue({ success: true });
      renderEdit();

      await user.type(screen.getByLabelText(/Hex Color/i), "#D4AF37");
      await user.selectOptions(screen.getByLabelText(/Color Family/i), "YELLOW");
      await user.click(screen.getByRole("button", { name: /Save Changes/i }));

      await waitFor(() => expect(mockUpdateThread).toHaveBeenCalledTimes(1));
      expect(threadSchema.parse(mockUpdateThread.mock.calls[0][1])).toMatchObject({
        hexColor: "#D4AF37",
        colorFamily: "YELLOW",
      });
    });
  });

  it("refuses a specialty item with no colour before it reaches the server", async () => {
    const user = userEvent.setup();
    const specialtyBrand = createMockSupplyBrandWithLines({
      id: "brand-kreinik",
      name: "Kreinik",
      supplyType: "SPECIALTY",
    });

    render(
      <SupplyFormModal
        open={true}
        onOpenChange={vi.fn()}
        mode="create"
        supplyType="specialty"
        brands={[specialtyBrand]}
      />,
    );

    await user.type(screen.getByLabelText(/Product Code/i), "KR-001");
    await user.type(screen.getByLabelText(/Color Name|^Name/i), "Gold braid");
    await user.clear(screen.getByLabelText(/Hex Color/i));
    await user.click(screen.getByRole("button", { name: /Add Item/i }));

    expect(await screen.findByText(/Must be a valid hex color/)).toBeInTheDocument();
    expect(mockCreateSpecialtyItem).not.toHaveBeenCalled();
  });

  describe("a new supply's brand", () => {
    const beadBrand = createMockSupplyBrandWithLines({
      id: "brand-mh",
      name: "Mill Hill",
      supplyType: "BEAD",
    });

    async function fillAndSave(brandList: SupplyBrandWithLines[]) {
      const user = userEvent.setup();
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="bead"
          brands={brandList}
        />,
      );
      await user.type(screen.getByLabelText(/Product Code/i), "00123");
      await user.type(screen.getByLabelText(/Color Name/i), "Cream");
      await user.click(screen.getByRole("button", { name: "Add Bead" }));
    }

    it("is the first brand of the supply's own type, not the first in the list", async () => {
      mockCreateBead.mockResolvedValue({ success: true });

      await fillAndSave([dmcBrand, beadBrand]);

      expect(mockCreateBead).toHaveBeenCalledWith(expect.objectContaining({ brandId: "brand-mh" }));
    });

    it("is asked for when there is no brand of that type yet", async () => {
      await fillAndSave([dmcBrand]);

      expect(screen.getByText("Brand is required")).toBeInTheDocument();
      expect(mockCreateBead).not.toHaveBeenCalled();
    });
  });

  it("shows Save Changes button in edit mode", () => {
    render(
      <SupplyFormModal
        open={true}
        onOpenChange={vi.fn()}
        mode="edit"
        supplyType="thread"
        brands={brands}
        initialData={{
          id: "t1",
          brandId: "brand-dmc",
          colorCode: "310",
          colorName: "Black",
          hexColor: "#000000",
          colorFamily: "BLACK",
          discontinued: false,
          substituteNote: null,
        }}
      />,
    );

    expect(screen.getByRole("button", { name: /Save Changes/i })).toBeInTheDocument();
  });

  it("shows Cancel button", () => {
    render(
      <SupplyFormModal
        open={true}
        onOpenChange={vi.fn()}
        mode="create"
        supplyType="thread"
        brands={brands}
      />,
    );

    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
  });

  describe("the line in the summary", () => {
    const kreinik = createMockSupplyBrandWithLines({
      id: "brand-kt",
      name: "Kreinik",
      supplyType: "THREAD",
    });
    const braid = {
      id: "thread-k002",
      brandId: "brand-kt",
      colorCode: "002",
      colorName: "Gold",
      hexColor: "#C9A43A",
      colorFamily: "YELLOW" as const,
      lineName: "Very Fine #4 Braid",
      discontinued: false,
      substituteNote: null,
    };

    it("names a thread's line after its brand, and drops it when the thread moves brand", async () => {
      const user = userEvent.setup();
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          supplyType="thread"
          brands={[dmcBrand, kreinik]}
          initialData={braid}
        />,
      );

      expect(screen.getByText(/^Kreinik · Very Fine #4 Braid/)).toBeInTheDocument();

      await user.click(screen.getByText("Kreinik"));
      await user.click(await screen.findByRole("option", { name: "DMC" }));

      expect(screen.queryByText(/Very Fine #4 Braid/)).not.toBeInTheDocument();
    });
  });

  describe("a bead's line in the summary", () => {
    it("names the bead's own line, and keeps it when the bead moves brand", async () => {
      const user = userEvent.setup();
      const millHill = createMockSupplyBrandWithLines({
        id: "brand-mh",
        name: "Mill Hill",
        supplyType: "BEAD",
      });
      const other = createMockSupplyBrandWithLines({
        id: "brand-o",
        name: "Other Beads",
        supplyType: "BEAD",
      });
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          supplyType="bead"
          brands={[millHill, other]}
          initialData={{
            id: "bead-557",
            brandId: "brand-mh",
            productCode: "00557",
            colorName: "Gold",
            hexColor: "#C9A43A",
            colorFamily: "YELLOW",
            lineName: "Glass Seed",
            discontinued: false,
            substituteNote: null,
          }}
        />,
      );

      expect(screen.getByText(/^Mill Hill · Glass Seed/)).toBeInTheDocument();

      await user.click(screen.getByText("Mill Hill"));
      await user.click(await screen.findByRole("option", { name: "Other Beads" }));

      expect(screen.getByText(/^Other Beads · Glass Seed/)).toBeInTheDocument();
    });
  });

  describe("a colour from its maker's list", () => {
    const black = {
      id: "thread-310",
      brandId: "brand-dmc",
      colorCode: "310",
      colorName: "Black",
      hexColor: "#000000" as string | null,
      colorFamily: "BLACK" as "BLACK" | null,
      discontinued: false,
      substituteNote: null as string | null,
    };
    const millHill = createMockSupplyBrandWithLines({
      id: "brand-mh",
      name: "Mill Hill",
      supplyType: "BEAD",
    });
    const gold = {
      id: "bead-557",
      brandId: "brand-mh",
      productCode: "00557",
      colorName: "Gold",
      hexColor: "#C9A43A" as string | null,
      colorFamily: "YELLOW" as "YELLOW" | null,
      discontinued: false,
      substituteNote: null as string | null,
    };

    /** The brand picker's trigger, which is named only by the brand it shows. */
    const brandPicker = (brandName: string) =>
      screen.getByText(brandName).closest('[role="combobox"]');

    function renderEdit(
      supplyType: "thread" | "bead",
      initialData: InitialData,
      brandList: SupplyBrandWithLines[],
    ) {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          supplyType={supplyType}
          brands={brandList}
          initialData={initialData}
        />,
      );
    }

    it.each([
      ["thread", "Color Code", { ...black, fromCatalogue: true }, brands, "DMC"],
      ["bead", "Product Code", { ...gold, fromCatalogue: true }, [millHill], "Mill Hill"],
    ] as const)(
      "shows a marked %s's code and brand without letting either change, and says why",
      (supplyType, codeLabel, initialData, brandList, brandName) => {
        renderEdit(supplyType, initialData, [...brandList]);

        expect(screen.getByLabelText(codeLabel)).toBeDisabled();
        expect(brandPicker(brandName)).toBeDisabled();
        expect(
          screen.getByText(`${brandName}'s list sets this colour's code and brand`),
        ).toBeInTheDocument();
      },
    );

    it.each([
      ["thread", "Color Code", black, brands, "DMC"],
      ["bead", "Product Code", gold, [millHill], "Mill Hill"],
    ] as const)(
      "leaves a %s Beth entered herself free to change",
      (supplyType, codeLabel, initialData, brandList, brandName) => {
        renderEdit(supplyType, initialData, [...brandList]);

        expect(screen.getByLabelText(codeLabel)).toBeEnabled();
        expect(brandPicker(brandName)).toBeEnabled();
        expect(
          screen.queryByText(/list sets this colour's code and brand/),
        ).not.toBeInTheDocument();
      },
    );

    it("still saves a marked thread's other changes, sending its code and brand as saved", async () => {
      const user = userEvent.setup();
      mockUpdateThread.mockResolvedValue({ success: true });
      renderEdit("thread", { ...black, fromCatalogue: true }, brands);

      await user.clear(screen.getByLabelText("Color Name"));
      await user.type(screen.getByLabelText("Color Name"), "Black (dark)");
      await user.click(screen.getByRole("button", { name: /Save Changes/i }));

      await waitFor(() => expect(mockUpdateThread).toHaveBeenCalledTimes(1));
      expect(mockUpdateThread.mock.calls[0][1]).toMatchObject({
        brandId: "brand-dmc",
        colorCode: "310",
        colorName: "Black (dark)",
      });
    });
  });

  describe("the discontinued mark", () => {
    const lavender = {
      id: "thread-3887",
      brandId: "brand-dmc",
      colorCode: "3887",
      colorName: "Very Dark Lavender",
      hexColor: "#6B4C8A" as string | null,
      colorFamily: "PURPLE" as "PURPLE" | null,
      discontinued: false,
      substituteNote: null as string | null,
    };

    function renderEdit(initialData = lavender) {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          supplyType="thread"
          brands={brands}
          initialData={initialData}
        />,
      );
    }

    async function saveAndRead(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole("button", { name: /Save Changes/i }));
      await waitFor(() => expect(mockUpdateThread).toHaveBeenCalledTimes(1));
      return threadSchema.parse(mockUpdateThread.mock.calls[0][1]);
    }

    beforeEach(() => {
      mockUpdateThread.mockResolvedValue({ success: true });
    });

    it("offers an unticked box on a new thread, with no note box until it is ticked", async () => {
      const user = userEvent.setup();
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="thread"
          brands={brands}
        />,
      );

      const box = screen.getByRole("checkbox", { name: "Discontinued" });
      expect(box).not.toBeChecked();
      expect(screen.queryByLabelText("Substitute note")).not.toBeInTheDocument();

      await user.click(box);

      expect(screen.getByLabelText("Substitute note")).toBeInTheDocument();
    });

    it("ticks the mark and saves the note", async () => {
      const user = userEvent.setup();
      renderEdit();

      await user.click(screen.getByRole("checkbox", { name: "Discontinued" }));
      await user.type(screen.getByLabelText("Substitute note"), "Usual swap: 3837 or 208");

      expect(await saveAndRead(user)).toMatchObject({
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      });
    });

    it("unticks the mark, hiding the note but keeping it for a later tick", async () => {
      const user = userEvent.setup();
      renderEdit({ ...lavender, discontinued: true, substituteNote: "Usual swap: 3837 or 208" });

      await user.click(screen.getByRole("checkbox", { name: "Discontinued" }));

      expect(screen.queryByLabelText("Substitute note")).not.toBeInTheDocument();
      expect(await saveAndRead(user)).toMatchObject({
        discontinued: false,
        substituteNote: "Usual swap: 3837 or 208",
      });
    });

    it("brings a kept note back when the mark is ticked again", async () => {
      const user = userEvent.setup();
      renderEdit({ ...lavender, substituteNote: "Usual swap: 3837 or 208" });

      await user.click(screen.getByRole("checkbox", { name: "Discontinued" }));

      expect(screen.getByLabelText("Substitute note")).toHaveValue("Usual swap: 3837 or 208");
    });

    it("keeps the mark and the note when an edit leaves them alone", async () => {
      const user = userEvent.setup();
      renderEdit({ ...lavender, discontinued: true, substituteNote: "Usual swap: 3837 or 208" });

      await user.clear(screen.getByLabelText(/Color Name/i));
      await user.type(screen.getByLabelText(/Color Name/i), "Lavender");

      expect(await saveAndRead(user)).toMatchObject({
        colorName: "Lavender",
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      });
    });

    it("leaves a no-colour thread no-colour when it is ticked", async () => {
      const user = userEvent.setup();
      renderEdit({ ...lavender, hexColor: null, colorFamily: null });

      await user.click(screen.getByRole("checkbox", { name: "Discontinued" }));

      expect(await saveAndRead(user)).toMatchObject({
        hexColor: null,
        colorFamily: null,
        discontinued: true,
      });
    });

    it("holds the note to the 300 characters the server takes", () => {
      renderEdit({ ...lavender, discontinued: true });

      expect(screen.getByLabelText("Substitute note")).toHaveAttribute("maxLength", "300");
    });

    it("offers no mark on a specialty item", () => {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="specialty"
          brands={brands}
        />,
      );

      expect(screen.queryByRole("checkbox", { name: "Discontinued" })).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Substitute note")).not.toBeInTheDocument();
    });
  });

  describe("a bead's discontinued mark", () => {
    const millHill = createMockSupplyBrandWithLines({
      id: "brand-mh",
      name: "Mill Hill",
      supplyType: "BEAD",
    });
    const allspice = {
      id: "bead-02044",
      brandId: "brand-mh",
      productCode: "02044",
      colorName: "Allspice",
      hexColor: null as string | null,
      colorFamily: null as "BROWN" | null,
      discontinued: false,
      substituteNote: null as string | null,
    };

    function renderEdit(initialData = allspice) {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          supplyType="bead"
          brands={[millHill]}
          initialData={initialData}
        />,
      );
    }

    async function saveAndRead(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole("button", { name: /Save Changes/i }));
      await waitFor(() => expect(mockUpdateBead).toHaveBeenCalledTimes(1));
      return beadSchema.parse(mockUpdateBead.mock.calls[0][1]);
    }

    beforeEach(() => {
      mockUpdateBead.mockResolvedValue({ success: true });
    });

    it("offers an unticked box on a new bead, with no note box until it is ticked", async () => {
      const user = userEvent.setup();
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="bead"
          brands={[millHill]}
        />,
      );

      const box = screen.getByRole("checkbox", { name: "Discontinued" });
      expect(box).not.toBeChecked();
      expect(screen.queryByLabelText("Substitute note")).not.toBeInTheDocument();

      await user.click(box);

      expect(screen.getByLabelText("Substitute note")).toBeInTheDocument();
    });

    it("shows a marked bead's box ticked, with its note", () => {
      renderEdit({ ...allspice, discontinued: true, substituteNote: "Try 00330 Copper" });

      expect(screen.getByRole("checkbox", { name: "Discontinued" })).toBeChecked();
      expect(screen.getByLabelText("Substitute note")).toHaveValue("Try 00330 Copper");
    });

    it("ticks the mark and saves the note", async () => {
      const user = userEvent.setup();
      renderEdit();

      await user.click(screen.getByRole("checkbox", { name: "Discontinued" }));
      await user.type(screen.getByLabelText("Substitute note"), "Try 00330 Copper");

      expect(await saveAndRead(user)).toMatchObject({
        discontinued: true,
        substituteNote: "Try 00330 Copper",
      });
    });

    it("unticks the mark, hiding the note but keeping it for a later tick", async () => {
      const user = userEvent.setup();
      renderEdit({ ...allspice, discontinued: true, substituteNote: "Try 00330 Copper" });

      await user.click(screen.getByRole("checkbox", { name: "Discontinued" }));

      expect(screen.queryByLabelText("Substitute note")).not.toBeInTheDocument();
      expect(await saveAndRead(user)).toMatchObject({
        discontinued: false,
        substituteNote: "Try 00330 Copper",
      });
    });

    it("keeps the mark and the note when an edit leaves them alone", async () => {
      const user = userEvent.setup();
      renderEdit({ ...allspice, discontinued: true, substituteNote: "Try 00330 Copper" });

      await user.clear(screen.getByLabelText(/Color Name/i));
      await user.type(screen.getByLabelText(/Color Name/i), "Allspice Brown");

      expect(await saveAndRead(user)).toMatchObject({
        colorName: "Allspice Brown",
        discontinued: true,
        substituteNote: "Try 00330 Copper",
      });
    });

    it("leaves a no-colour bead no-colour when it is ticked", async () => {
      const user = userEvent.setup();
      renderEdit();

      await user.click(screen.getByRole("checkbox", { name: "Discontinued" }));

      expect(await saveAndRead(user)).toMatchObject({
        hexColor: null,
        colorFamily: null,
        discontinued: true,
      });
    });

    it("holds the note to the 300 characters the server takes", () => {
      renderEdit({ ...allspice, discontinued: true });

      expect(screen.getByLabelText("Substitute note")).toHaveAttribute("maxLength", "300");
    });
  });

  describe("choosing a line", () => {
    const line = (id: string, name: string, skeinLengthMm: number) => ({
      id,
      name,
      skeinLengthMm,
      strandStructure: "USED_WHOLE" as const,
      cutLengthInches: 15,
    });
    const dmcWithLines = {
      ...dmcBrand,
      threadLines: [
        { ...line("line-dmc", "", 8000), strandStructure: "SIX_STRAND" as const },
        line("line-le", "Light Effects", 8000),
      ],
    };
    const kreinik = {
      ...createMockSupplyBrandWithLines({ id: "brand-kt", name: "Kreinik", supplyType: "THREAD" }),
      threadLines: [
        line("line-bf", "Blending Filament", 50000),
        line("line-4", "Very Fine #4 Braid", 11000),
        line("line-8", "Fine #8 Braid", 10000),
      ],
    };
    const pearl = {
      ...createMockSupplyBrandWithLines({ id: "brand-pc", name: "Pearl Co", supplyType: "THREAD" }),
      threadLines: [line("line-pc", "Pearl Cotton #5", 4572)],
    };
    const lineBrands = [dmcWithLines, kreinik, pearl];

    function renderCreate() {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="thread"
          brands={lineBrands}
        />,
      );
    }

    /** The brand picker's trigger: the line picker names the brand too, as "DMC". */
    const brandTrigger = (brandName: string) =>
      screen.getAllByText(brandName).find((el) => el.closest('[role="combobox"]'))!;

    async function pickBrand(user: ReturnType<typeof userEvent.setup>, from: string, to: string) {
      await user.click(brandTrigger(from));
      await user.click(await screen.findByRole("option", { name: to }));
    }

    async function fillColour(user: ReturnType<typeof userEvent.setup>) {
      await user.type(screen.getByLabelText(/Color Code/i), "002");
      await user.type(screen.getByLabelText(/Color Name/i), "Gold");
    }

    it("asks for the line when the brand has several, naming each as a label does", async () => {
      const user = userEvent.setup();
      renderCreate();

      await pickBrand(user, "DMC", "Kreinik");

      const picker = screen.getByLabelText("Line");
      expect(Array.from(picker.querySelectorAll("option")).map((o) => o.textContent)).toEqual([
        "Choose a line...",
        "Kreinik · Blending Filament",
        "Kreinik · Very Fine #4 Braid",
        "Kreinik · Fine #8 Braid",
      ]);
      expect(picker).toHaveValue("");
    });

    it("names a brand's unnamed line by the brand alone", () => {
      renderCreate();

      const picker = screen.getByLabelText("Line");
      expect(Array.from(picker.querySelectorAll("option")).map((o) => o.textContent)).toEqual([
        "Choose a line...",
        "DMC",
        "DMC · Light Effects",
      ]);
    });

    it("asks for no line when the brand has one, even a named one", async () => {
      const user = userEvent.setup();
      mockCreateThread.mockResolvedValue({ success: true, thread: createMockThread() });
      renderCreate();

      await pickBrand(user, "DMC", "Pearl Co");
      expect(screen.queryByLabelText("Line")).not.toBeInTheDocument();
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: /Add Thread/i }));

      await waitFor(() => expect(mockCreateThread).toHaveBeenCalledTimes(1));
      expect(mockCreateThread.mock.calls[0][0]).toMatchObject({ brandId: "brand-pc" });
      expect(mockCreateThread.mock.calls[0][0].lineId).toBeUndefined();
    });

    it("holds a thread back until its line is chosen", async () => {
      const user = userEvent.setup();
      renderCreate();

      await pickBrand(user, "DMC", "Kreinik");
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: /Add Thread/i }));

      expect(screen.getByText("Choose the line this thread belongs to")).toBeInTheDocument();
      expect(mockCreateThread).not.toHaveBeenCalled();
    });

    it("sends the line chosen, and names it in the summary", async () => {
      const user = userEvent.setup();
      mockCreateThread.mockResolvedValue({ success: true, thread: createMockThread() });
      renderCreate();

      await pickBrand(user, "DMC", "Kreinik");
      await user.selectOptions(screen.getByLabelText("Line"), "line-4");
      expect(
        screen.getByText(/^Kreinik · Very Fine #4 Braid/, { selector: "p" }),
      ).toBeInTheDocument();
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: /Add Thread/i }));

      await waitFor(() => expect(mockCreateThread).toHaveBeenCalledTimes(1));
      expect(mockCreateThread.mock.calls[0][0]).toMatchObject({
        brandId: "brand-kt",
        lineId: "line-4",
      });
    });

    it("forgets a line chosen when the brand changes", async () => {
      const user = userEvent.setup();
      renderCreate();

      await pickBrand(user, "DMC", "Kreinik");
      await user.selectOptions(screen.getByLabelText("Line"), "line-4");
      await pickBrand(user, "Kreinik", "DMC");

      expect(screen.getByLabelText("Line")).toHaveValue("");
    });

    describe("editing a thread", () => {
      const braid = {
        id: "thread-k002",
        brandId: "brand-kt",
        lineId: "line-4",
        colorCode: "002",
        colorName: "Gold",
        hexColor: "#C9A43A",
        colorFamily: "YELLOW" as const,
        lineName: "Very Fine #4 Braid",
        discontinued: false,
        substituteNote: null,
      };

      function renderEdit(initialData: InitialData) {
        render(
          <SupplyFormModal
            open={true}
            onOpenChange={vi.fn()}
            mode="edit"
            supplyType="thread"
            brands={lineBrands}
            initialData={initialData}
          />,
        );
      }

      it("opens on the thread's own line and sends a move to another", async () => {
        const user = userEvent.setup();
        mockUpdateThread.mockResolvedValue({ success: true });
        renderEdit(braid);

        expect(screen.getByLabelText("Line")).toHaveValue("line-4");
        await user.selectOptions(screen.getByLabelText("Line"), "line-8");
        await user.click(screen.getByRole("button", { name: /Save Changes/i }));

        await waitFor(() => expect(mockUpdateThread).toHaveBeenCalledTimes(1));
        expect(mockUpdateThread.mock.calls[0][1]).toMatchObject({
          brandId: "brand-kt",
          lineId: "line-8",
        });
      });

      it("returns to the thread's own line when its brand is changed and changed back", async () => {
        const user = userEvent.setup();
        renderEdit(braid);

        await pickBrand(user, "Kreinik", "DMC");
        await pickBrand(user, "DMC", "Kreinik");

        expect(screen.getByLabelText("Line")).toHaveValue("line-4");
      });

      it("locks the line of a colour from its maker's list", () => {
        renderEdit({ ...braid, fromCatalogue: true });

        expect(screen.getByLabelText("Line")).toBeDisabled();
        expect(screen.getByText("Kreinik's list sets this colour's line")).toBeInTheDocument();
      });
    });
  });

  describe("brand selection via SearchableSelect", () => {
    it("renders a searchable brand selector with brand options", () => {
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="thread"
          brands={brands}
        />,
      );

      // SearchableSelect renders as a button trigger showing the selected brand
      expect(screen.getByText("DMC")).toBeInTheDocument();
    });

    it("brand selector shows Add New option in dropdown", async () => {
      const user = userEvent.setup();
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="thread"
          brands={brands}
        />,
      );

      // Click the SearchableSelect trigger to open the dropdown
      await user.click(screen.getByText("DMC"));

      // "Add New" should be visible immediately (no typing required)
      expect(screen.getByText("Add New")).toBeInTheDocument();
    });

    it("clicking Add New opens the brand creation dialog", async () => {
      const user = userEvent.setup();
      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="thread"
          brands={brands}
        />,
      );

      await user.click(screen.getByText("DMC"));
      await user.click(screen.getByText("Add New"));

      await waitFor(() => {
        expect(screen.getByText("Add New Brand")).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/Brand name/i)).toBeInTheDocument();
      });
    });

    it("submitting brand dialog calls createSupplyBrand with correct supplyType", async () => {
      const user = userEvent.setup();
      const newBrand = createMockSupplyBrandWithLines({
        id: "brand-new",
        name: "Anchor",
        supplyType: "THREAD",
      });
      mockCreateSupplyBrand.mockResolvedValue({ success: true, brand: newBrand });

      render(
        <SupplyFormModal
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          supplyType="thread"
          brands={brands}
        />,
      );

      await user.click(screen.getByText("DMC"));
      await user.click(screen.getByText("Add New"));

      await waitFor(() => {
        expect(screen.getByPlaceholderText(/Brand name/i)).toBeInTheDocument();
      });

      // Brand name field starts empty — type the name and submit
      const brandNameInput = screen.getByPlaceholderText(/Brand name/i);
      await user.type(brandNameInput, "Anchor");
      await user.click(screen.getByRole("button", { name: /Add Brand/i }));

      await waitFor(() => {
        expect(mockCreateSupplyBrand).toHaveBeenCalledWith(
          expect.objectContaining({
            name: "Anchor",
            supplyType: "THREAD",
            website: "",
          }),
        );
      });
    });
  });
});
