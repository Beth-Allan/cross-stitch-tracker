import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, userEvent } from "@/__tests__/test-utils";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";
import { createMockSupplyBrandWithLines } from "@/__tests__/mocks";
import type { SupplyBrandWithLines } from "@/types/supply";
import { InlineCreateDialog } from "./inline-create-dialog";

// Mock the Dialog components to render inline for testing
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
    open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode; showCloseButton?: boolean }) => (
    <div data-testid="dialog-content">{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dialog-header">{children}</div>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2 data-testid="dialog-title">{children}</h2>
  ),
  DialogDescription: ({ children }: { children: React.ReactNode }) => (
    <p data-testid="dialog-description">{children}</p>
  ),
  DialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dialog-footer">{children}</div>
  ),
}));

describe("InlineCreateDialog", () => {
  const defaultProps = {
    open: true,
    onClose: vi.fn(),
    onSubmit: vi.fn(),
    supplyType: "THREAD" as const,
    loadThreadBrands: vi.fn(async (): Promise<SupplyBrandWithLines[]> => []),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders dialog when open=true with contextual title", () => {
    render(<InlineCreateDialog {...defaultProps} />);
    expect(screen.getByText("Create Thread")).toBeInTheDocument();
  });

  it("does not render when open=false", () => {
    render(<InlineCreateDialog {...defaultProps} open={false} />);
    expect(screen.queryByText("Create Thread")).not.toBeInTheDocument();
  });

  it("has Name input field (required)", () => {
    render(<InlineCreateDialog {...defaultProps} />);
    expect(screen.getByLabelText("Color Name")).toBeInTheDocument();
  });

  it("has Code input field (optional)", () => {
    render(<InlineCreateDialog {...defaultProps} />);
    expect(screen.getByLabelText("Color Code")).toBeInTheDocument();
  });

  it("stops the name and code at the length the server takes", () => {
    render(<InlineCreateDialog {...defaultProps} />);

    expect(screen.getByLabelText("Color Name")).toHaveAttribute("maxlength", "200");
    expect(screen.getByLabelText("Color Code")).toHaveAttribute("maxlength", "20");
  });

  it("has 'Create & Add' submit button", () => {
    render(<InlineCreateDialog {...defaultProps} />);
    expect(screen.getByRole("button", { name: "Create & Add" })).toBeInTheDocument();
  });

  it("has Cancel button that calls onClose", () => {
    render(<InlineCreateDialog {...defaultProps} />);
    const cancelButton = screen.getByRole("button", { name: "Cancel" });
    fireEvent.click(cancelButton);
    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it("submit calls onSubmit with correct data", async () => {
    render(<InlineCreateDialog {...defaultProps} />);

    const nameInput = screen.getByLabelText("Color Name");
    const codeInput = screen.getByLabelText("Color Code");

    fireEvent.change(nameInput, { target: { value: "Custom Thread" } });
    fireEvent.change(codeInput, { target: { value: "CT-001" } });
    fireEvent.change(screen.getByLabelText("Color Family"), { target: { value: "RED" } });

    const submitButton = screen.getByRole("button", { name: "Create & Add" });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        name: "Custom Thread",
        code: "CT-001",
        brandId: "default",
        brandName: "Custom (Thread)",
        hexColor: DEFAULT_SUPPLY_HEX,
        colorFamily: "RED",
      });
    });
  });

  it("empty name shows validation error", async () => {
    render(<InlineCreateDialog {...defaultProps} />);

    fireEvent.change(screen.getByLabelText("Color Family"), { target: { value: "RED" } });

    const submitButton = screen.getByRole("button", { name: "Create & Add" });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("Name is required")).toBeInTheDocument();
    });
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it("whitespace-only name shows validation error (trim validation)", async () => {
    render(<InlineCreateDialog {...defaultProps} />);

    const nameInput = screen.getByLabelText("Color Name");
    fireEvent.change(nameInput, { target: { value: "   " } });
    fireEvent.change(screen.getByLabelText("Color Family"), { target: { value: "RED" } });

    const submitButton = screen.getByRole("button", { name: "Create & Add" });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("Name is required")).toBeInTheDocument();
    });
    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it("pre-fills code from defaultCode prop", () => {
    render(<InlineCreateDialog {...defaultProps} defaultCode="ABC" />);
    const codeInput = screen.getByLabelText("Color Code") as HTMLInputElement;
    expect(codeInput.value).toBe("ABC");
  });

  it("resets form fields when dialog opens", () => {
    const { rerender } = render(<InlineCreateDialog {...defaultProps} open={false} />);

    // Open the dialog
    rerender(<InlineCreateDialog {...defaultProps} open={true} />);

    const nameInput = screen.getByLabelText("Color Name") as HTMLInputElement;
    expect(nameInput.value).toBe("");
  });

  describe("contextual labels per supply type (UX-08)", () => {
    it("THREAD type shows 'Create Thread' title, 'Color Name' label, and 'Color Code' label", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="THREAD" />);
      expect(screen.getByText("Create Thread")).toBeInTheDocument();
      expect(screen.getByLabelText("Color Name")).toBeInTheDocument();
      expect(screen.getByLabelText("Color Code")).toBeInTheDocument();
    });

    it("BEAD type shows 'Create Bead' title, 'Bead Name' label, and 'Product Code' label", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="BEAD" />);
      expect(screen.getByText("Create Bead")).toBeInTheDocument();
      expect(screen.getByLabelText("Bead Name")).toBeInTheDocument();
      expect(screen.getByLabelText("Product Code")).toBeInTheDocument();
    });

    it("SPECIALTY type shows 'Create Specialty Item' title, 'Product Name' label, and 'Product Code' label", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="SPECIALTY" />);
      expect(screen.getByText("Create Specialty Item")).toBeInTheDocument();
      expect(screen.getByLabelText("Product Name")).toBeInTheDocument();
      expect(screen.getByLabelText("Product Code")).toBeInTheDocument();
    });

    it("THREAD name placeholder is 'e.g. Christmas Red'", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="THREAD" />);
      expect(screen.getByPlaceholderText("e.g. Christmas Red")).toBeInTheDocument();
    });

    it("BEAD code placeholder is 'e.g. 02013 (optional)'", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="BEAD" />);
      expect(screen.getByPlaceholderText("e.g. 02013 (optional)")).toBeInTheDocument();
    });

    it("SPECIALTY name box shows no example, and its code box says 'Optional'", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="SPECIALTY" />);
      expect(screen.getByLabelText("Product Name")).not.toHaveAttribute("placeholder");
      expect(screen.getByLabelText("Product Code")).toHaveAttribute("placeholder", "Optional");
    });

    it("description still uses contextual type label", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="BEAD" />);
      expect(screen.getByText(/Create a new bead and add it to the table/)).toBeInTheDocument();
    });
  });

  describe("color family", () => {
    it("asks for a color family when creating a thread", () => {
      render(<InlineCreateDialog {...defaultProps} />);
      expect(screen.getByLabelText("Color Family")).toBeInTheDocument();
    });

    it("asks for a color family when creating a bead", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="BEAD" />);
      expect(screen.getByLabelText("Color Family")).toBeInTheDocument();
    });

    it("does not ask for a color family for a specialty item", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="SPECIALTY" />);
      expect(screen.queryByLabelText("Color Family")).not.toBeInTheDocument();
    });

    it("starts with no family chosen rather than defaulting to Neutral", () => {
      render(<InlineCreateDialog {...defaultProps} />);
      expect(screen.getByLabelText("Color Family")).toHaveValue("");
    });

    it("keeps Create & Add disabled until a family is chosen", () => {
      render(<InlineCreateDialog {...defaultProps} />);
      fireEvent.change(screen.getByLabelText("Color Name"), {
        target: { value: "Christmas Red" },
      });

      expect(screen.getByRole("button", { name: "Create & Add" })).toBeDisabled();

      fireEvent.change(screen.getByLabelText("Color Family"), { target: { value: "RED" } });

      expect(screen.getByRole("button", { name: "Create & Add" })).toBeEnabled();
    });

    it("takes a family the list does not offer as no choice", () => {
      render(<InlineCreateDialog {...defaultProps} />);
      fireEvent.change(screen.getByLabelText("Color Name"), { target: { value: "Gold" } });
      const family = screen.getByLabelText("Color Family");
      const stray = document.createElement("option");
      stray.value = "PLAID";
      family.append(stray);

      fireEvent.change(family, { target: { value: "PLAID" } });

      expect(screen.getByRole("button", { name: "Create & Add" })).toBeDisabled();
    });

    it("submits a bead under the chosen family rather than NEUTRAL", async () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="BEAD" />);

      fireEvent.change(screen.getByLabelText("Bead Name"), { target: { value: "Sea Glass" } });
      fireEvent.change(screen.getByLabelText("Color Family"), { target: { value: "BLUE" } });
      fireEvent.click(screen.getByRole("button", { name: "Create & Add" }));

      await waitFor(() => {
        expect(defaultProps.onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ name: "Sea Glass", colorFamily: "BLUE" }),
        );
      });
    });

    it("leaves Create & Add enabled for a specialty item with only a name", () => {
      render(<InlineCreateDialog {...defaultProps} supplyType="SPECIALTY" />);
      fireEvent.change(screen.getByLabelText("Product Name"), {
        target: { value: "Kreinik Braid" },
      });

      expect(screen.getByRole("button", { name: "Create & Add" })).toBeEnabled();
    });

    it("names the missing family when Enter bypasses the disabled button", async () => {
      render(<InlineCreateDialog {...defaultProps} />);

      const nameInput = screen.getByLabelText("Color Name");
      fireEvent.change(nameInput, { target: { value: "Christmas Red" } });
      fireEvent.keyDown(nameInput, { key: "Enter" });

      await waitFor(() => {
        expect(screen.getByText("Choose a color family")).toBeInTheDocument();
      });
      expect(defaultProps.onSubmit).not.toHaveBeenCalled();
    });

    it("forgets the previous choice when the dialog reopens", () => {
      const { rerender } = render(<InlineCreateDialog {...defaultProps} />);
      fireEvent.change(screen.getByLabelText("Color Family"), { target: { value: "GREEN" } });

      rerender(<InlineCreateDialog {...defaultProps} open={false} />);
      rerender(<InlineCreateDialog {...defaultProps} open={true} />);

      expect(screen.getByLabelText("Color Family")).toHaveValue("");
    });
  });

  describe("brand and line", () => {
    const line = (id: string, name: string, skeinLengthMm: number) => ({
      id,
      name,
      skeinLengthMm,
      strandStructure: "USED_WHOLE" as const,
      cutLengthInches: 15,
    });
    const dmc = {
      ...createMockSupplyBrandWithLines({ id: "brand-dmc", name: "DMC", supplyType: "THREAD" }),
      threadLines: [{ ...line("line-dmc", "", 8000), strandStructure: "SIX_STRAND" as const }],
    };
    const kreinik = {
      ...createMockSupplyBrandWithLines({ id: "brand-kt", name: "Kreinik", supplyType: "THREAD" }),
      threadLines: [
        line("line-bf", "Blending Filament", 50000),
        line("line-4", "Very Fine #4 Braid", 11000),
        line("line-r", '1/16" Ribbon', 10000),
      ],
    };
    const loadThreadBrands = vi.fn(async (): Promise<SupplyBrandWithLines[]> => [dmc, kreinik]);

    function renderThread(load = loadThreadBrands) {
      return render(<InlineCreateDialog {...defaultProps} loadThreadBrands={load} />);
    }

    const brandTrigger = (brandName: string) =>
      screen.getAllByText(brandName).find((el) => el.closest('[role="combobox"]'))!;

    async function pickBrand(user: ReturnType<typeof userEvent.setup>, from: string, to: string) {
      await user.click(brandTrigger(from));
      await user.click(await screen.findByRole("option", { name: to }));
    }

    async function fillColour(user: ReturnType<typeof userEvent.setup>) {
      await user.type(screen.getByLabelText("Color Name"), "Star Yellow");
      await user.type(screen.getByLabelText("Color Code"), "091");
      await user.selectOptions(screen.getByLabelText("Color Family"), "YELLOW");
    }

    it("starts a thread on Custom (Thread), and sends it as before when she picks nothing", async () => {
      const user = userEvent.setup();
      renderThread();
      await waitFor(() => expect(loadThreadBrands).toHaveBeenCalled());

      expect(screen.getByRole("group", { name: "Brand" })).toHaveTextContent("Custom (Thread)");
      expect(screen.queryByLabelText("Line")).not.toBeInTheDocument();
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: "Create & Add" }));

      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        name: "Star Yellow",
        code: "091",
        brandId: "default",
        brandName: "Custom (Thread)",
        hexColor: DEFAULT_SUPPLY_HEX,
        colorFamily: "YELLOW",
      });
    });

    it("offers her thread brands after Custom (Thread)", async () => {
      const user = userEvent.setup();
      renderThread();

      await user.click(brandTrigger("Custom (Thread)"));

      const list = await screen.findByRole("listbox");
      expect(
        within(list)
          .getAllByRole("option")
          .map((o) => o.textContent),
      ).toEqual(["Custom (Thread)", "DMC", "Kreinik"]);
    });

    it("lists Custom (Thread) once when that brand already exists", async () => {
      const user = userEvent.setup();
      const custom = createMockSupplyBrandWithLines({ id: "brand-ct", name: "Custom (Thread)" });
      renderThread(vi.fn(async () => [custom, dmc]));

      await user.click(brandTrigger("Custom (Thread)"));

      const list = await screen.findByRole("listbox");
      expect(
        within(list)
          .getAllByRole("option")
          .map((o) => o.textContent),
      ).toEqual(["Custom (Thread)", "DMC"]);
    });

    it("asks for the line when her own Custom (Thread) brand has several", async () => {
      const user = userEvent.setup();
      const custom = {
        ...createMockSupplyBrandWithLines({ id: "brand-ct", name: "Custom (Thread)" }),
        threadLines: [line("line-ct", "", 8000), line("line-ct-silk", "Silk", 5000)],
      };
      renderThread(vi.fn(async () => [custom, dmc]));
      await waitFor(() => expect(screen.getByLabelText("Line")).toBeInTheDocument());

      await user.selectOptions(screen.getByLabelText("Line"), "line-ct-silk");
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: "Create & Add" }));

      expect(defaultProps.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          brandId: "default",
          brandName: "Custom (Thread)",
          lineId: "line-ct-silk",
        }),
      );
    });

    it("files a colour under a one-line brand without asking for its line", async () => {
      const user = userEvent.setup();
      renderThread();

      await pickBrand(user, "Custom (Thread)", "DMC");
      expect(screen.queryByLabelText("Line")).not.toBeInTheDocument();
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: "Create & Add" }));

      expect(defaultProps.onSubmit).toHaveBeenCalledTimes(1);
      const sent = vi.mocked(defaultProps.onSubmit).mock.calls[0][0];
      expect(sent).toMatchObject({ brandId: "brand-dmc", brandName: "DMC" });
      expect(sent.lineId).toBeUndefined();
    });

    it("asks for the line when the brand has several, naming each as a label does", async () => {
      const user = userEvent.setup();
      renderThread();

      await pickBrand(user, "Custom (Thread)", "Kreinik");

      const picker = screen.getByLabelText("Line");
      expect(Array.from(picker.querySelectorAll("option")).map((o) => o.textContent)).toEqual([
        "Choose a line...",
        "Kreinik · Blending Filament",
        "Kreinik · Very Fine #4 Braid",
        'Kreinik · 1/16" Ribbon',
      ]);
      expect(picker).toHaveValue("");
    });

    it("refuses to send a colour in a several-line brand without its line", async () => {
      const user = userEvent.setup();
      renderThread();

      await pickBrand(user, "Custom (Thread)", "Kreinik");
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: "Create & Add" }));

      expect(screen.getByText("Choose the line this thread belongs to")).toBeInTheDocument();
      expect(screen.getByLabelText("Line")).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByLabelText("Line")).toHaveAccessibleDescription(
        "Choose the line this thread belongs to",
      );
      expect(defaultProps.onSubmit).not.toHaveBeenCalled();
    });

    it("files a colour under the brand and line she chose", async () => {
      const user = userEvent.setup();
      renderThread();

      await pickBrand(user, "Custom (Thread)", "Kreinik");
      await user.selectOptions(screen.getByLabelText("Line"), "line-r");
      await fillColour(user);
      await user.click(screen.getByRole("button", { name: "Create & Add" }));

      expect(defaultProps.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ brandId: "brand-kt", brandName: "Kreinik", lineId: "line-r" }),
      );
    });

    it("forgets the line when the brand changes", async () => {
      const user = userEvent.setup();
      renderThread();

      await pickBrand(user, "Custom (Thread)", "Kreinik");
      await user.selectOptions(screen.getByLabelText("Line"), "line-4");
      await pickBrand(user, "Kreinik", "DMC");
      await pickBrand(user, "DMC", "Kreinik");

      expect(screen.getByLabelText("Line")).toHaveValue("");
    });

    it("goes back to Custom (Thread) when the brand is cleared", async () => {
      const user = userEvent.setup();
      renderThread();

      await pickBrand(user, "Custom (Thread)", "Kreinik");
      await user.click(screen.getByRole("button", { name: "Clear selection" }));

      expect(screen.getByRole("group", { name: "Brand" })).toHaveTextContent("Custom (Thread)");
      expect(screen.queryByLabelText("Line")).not.toBeInTheDocument();
    });

    it("starts on Custom (Thread) again when the dialog reopens", async () => {
      const user = userEvent.setup();
      const { rerender } = renderThread();

      await pickBrand(user, "Custom (Thread)", "Kreinik");
      rerender(
        <InlineCreateDialog {...defaultProps} open={false} loadThreadBrands={loadThreadBrands} />,
      );
      rerender(<InlineCreateDialog {...defaultProps} loadThreadBrands={loadThreadBrands} />);

      expect(screen.getByRole("group", { name: "Brand" })).toHaveTextContent("Custom (Thread)");
      expect(screen.queryByLabelText("Line")).not.toBeInTheDocument();
    });

    it("still files under Custom (Thread) when her brands could not be loaded", async () => {
      const user = userEvent.setup();
      const failing = vi.fn(async (): Promise<SupplyBrandWithLines[]> => {
        throw new Error("offline");
      });
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
      renderThread(failing);
      await waitFor(() => expect(consoleError).toHaveBeenCalled());

      expect(
        screen.getByText("Couldn't load your brands, so only Custom (Thread) is offered."),
      ).toBeInTheDocument();

      await fillColour(user);
      await user.click(screen.getByRole("button", { name: "Create & Add" }));

      expect(defaultProps.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ brandId: "default", brandName: "Custom (Thread)" }),
      );
      consoleError.mockRestore();
    });

    it("offers no brand for a bead, which is filed under Custom (Bead)", async () => {
      const user = userEvent.setup();
      render(
        <InlineCreateDialog
          {...defaultProps}
          supplyType="BEAD"
          loadThreadBrands={loadThreadBrands}
        />,
      );

      expect(screen.queryByRole("group", { name: "Brand" })).not.toBeInTheDocument();
      expect(loadThreadBrands).not.toHaveBeenCalled();
      await user.type(screen.getByLabelText("Bead Name"), "Gold");
      await user.selectOptions(screen.getByLabelText("Color Family"), "YELLOW");
      await user.click(screen.getByRole("button", { name: "Create & Add" }));

      expect(defaultProps.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ brandId: "default", brandName: "Custom (Bead)" }),
      );
    });
  });
});
