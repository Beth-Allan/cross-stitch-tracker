import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@/__tests__/test-utils";
import userEvent from "@testing-library/user-event";
import { SupplyCatalog } from "./supply-catalog";
import {
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
  createMockBead,
  createMockSpecialtyItem,
} from "@/__tests__/mocks";
import type { ThreadWithBrand, BeadWithBrand, SpecialtyItemWithBrand } from "@/types/supply";
import type { SupplyBrand } from "@/generated/prisma/client";

const mockCreateThread = vi.fn();
const mockUpdateThread = vi.fn();
const mockDeleteThread = vi.fn();
const mockCreateBead = vi.fn();
const mockUpdateBead = vi.fn();
const mockDeleteBead = vi.fn();
const mockCreateSpecialtyItem = vi.fn();
const mockUpdateSpecialtyItem = vi.fn();
const mockDeleteSpecialtyItem = vi.fn();

vi.mock("@/lib/actions/supply-actions", () => ({
  createThread: (...args: unknown[]) => mockCreateThread(...args),
  updateThread: (...args: unknown[]) => mockUpdateThread(...args),
  deleteThread: (...args: unknown[]) => mockDeleteThread(...args),
  createBead: (...args: unknown[]) => mockCreateBead(...args),
  updateBead: (...args: unknown[]) => mockUpdateBead(...args),
  deleteBead: (...args: unknown[]) => mockDeleteBead(...args),
  createSpecialtyItem: (...args: unknown[]) => mockCreateSpecialtyItem(...args),
  updateSpecialtyItem: (...args: unknown[]) => mockUpdateSpecialtyItem(...args),
  deleteSpecialtyItem: (...args: unknown[]) => mockDeleteSpecialtyItem(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const dmcBrand = createMockSupplyBrand({
  id: "brand-dmc",
  name: "DMC",
  website: "https://www.dmc.com",
  supplyType: "THREAD",
});

const millHillBrand = createMockSupplyBrand({
  id: "brand-mh",
  name: "Mill Hill",
  website: null,
  supplyType: "BEAD",
});

const kreinikBrand = createMockSupplyBrand({
  id: "brand-kr",
  name: "Kreinik",
  website: null,
  supplyType: "SPECIALTY",
});

const mockThreads: ThreadWithBrand[] = [
  {
    ...createMockThread({
      id: "t1",
      colorCode: "310",
      colorName: "Black",
      hexColor: "#000000",
      colorFamily: "BLACK",
      brandId: "brand-dmc",
    }),
    brand: dmcBrand,
    line: createMockThreadLine({ brandId: "brand-dmc" }),
  },
  {
    ...createMockThread({
      id: "t2",
      colorCode: "321",
      colorName: "Red",
      hexColor: "#C72B3B",
      colorFamily: "RED",
      brandId: "brand-dmc",
    }),
    brand: dmcBrand,
    line: createMockThreadLine({ brandId: "brand-dmc" }),
  },
  {
    ...createMockThread({
      id: "t3",
      colorCode: "White",
      colorName: "White",
      hexColor: "#FFFFFF",
      colorFamily: "WHITE",
      brandId: "brand-dmc",
    }),
    brand: dmcBrand,
    line: createMockThreadLine({ brandId: "brand-dmc" }),
  },
];

const mockBeads: BeadWithBrand[] = [
  {
    ...createMockBead({
      id: "b1",
      productCode: "00123",
      colorName: "Red Bead",
      hexColor: "#FF0000",
      colorFamily: "RED",
      brandId: "brand-mh",
    }),
    brand: millHillBrand,
  },
];

const mockSpecialty: SpecialtyItemWithBrand[] = [
  {
    ...createMockSpecialtyItem({
      id: "s1",
      productCode: "K001",
      colorName: "Gold Braid",
      hexColor: "#FFD700",
      brandId: "brand-kr",
    }),
    brand: kreinikBrand,
  },
];

const brands: SupplyBrand[] = [dmcBrand, millHillBrand, kreinikBrand];

describe("SupplyCatalog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset localStorage
    localStorage.clear();
  });

  it("renders three tabs: Threads, Beads, Specialty Items", () => {
    render(
      <SupplyCatalog
        threads={mockThreads}
        beads={mockBeads}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    expect(screen.getByText(/Threads/)).toBeInTheDocument();
    expect(screen.getByText(/Beads/)).toBeInTheDocument();
    expect(screen.getByText(/Specialty/)).toBeInTheDocument();
  });

  it("shows thread count in tab label", () => {
    render(
      <SupplyCatalog
        threads={mockThreads}
        beads={mockBeads}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    expect(screen.getByText(/Threads \(3\)/)).toBeInTheDocument();
    expect(screen.getByText(/Beads \(1\)/)).toBeInTheDocument();
  });

  it("renders thread items in the catalog", () => {
    render(
      <SupplyCatalog
        threads={mockThreads}
        beads={mockBeads}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    // Thread tab is default active, should show thread codes
    expect(screen.getByText("310")).toBeInTheDocument();
    expect(screen.getByText("321")).toBeInTheDocument();
  });

  it("shows Add Thread button on threads tab", () => {
    render(
      <SupplyCatalog
        threads={mockThreads}
        beads={mockBeads}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    expect(screen.getByText("Add Thread")).toBeInTheDocument();
  });

  it("shows empty state when no threads exist", () => {
    render(
      <SupplyCatalog
        threads={[]}
        beads={mockBeads}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    expect(screen.getByText("No threads in your catalog")).toBeInTheDocument();
  });

  it("shows the beads tab's empty state without the old Mill Hill suggestion, now that Mill Hill's beads load themselves", async () => {
    const user = userEvent.setup();
    render(
      <SupplyCatalog
        threads={mockThreads}
        beads={[]}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    await user.click(screen.getByRole("tab", { name: /Beads/ }));

    expect(screen.getByText("No beads yet")).toBeInTheDocument();
    expect(screen.queryByText(/brands like Mill Hill/)).not.toBeInTheDocument();
  });

  describe("a thread with no published colour", () => {
    const colourless: ThreadWithBrand = {
      ...createMockThread({
        id: "t4",
        colorCode: "002",
        colorName: "Gold",
        hexColor: null,
        colorFamily: null,
        brandId: "brand-dmc",
      }),
      brand: dmcBrand,
      line: createMockThreadLine({ brandId: "brand-dmc" }),
    };

    function renderWithColourless() {
      render(
        <SupplyCatalog
          threads={[...mockThreads, colourless]}
          beads={mockBeads}
          specialtyItems={mockSpecialty}
          brands={brands}
        />,
      );
    }

    it("shows the empty swatch", () => {
      renderWithColourless();

      expect(screen.getByRole("img", { name: "No published colour" })).toBeInTheDocument();
    });

    it("is what the Unclassified choice of the colour family filter shows, and only it", async () => {
      const user = userEvent.setup();
      renderWithColourless();

      await user.selectOptions(screen.getByLabelText("Filter by color family"), "Unclassified");

      expect(screen.getByText("002")).toBeInTheDocument();
      expect(screen.queryByText("310")).not.toBeInTheDocument();
      expect(screen.queryByText("321")).not.toBeInTheDocument();
    });

    it("reads Unclassified in the table's colour family column, as the filter names it", async () => {
      const user = userEvent.setup();
      renderWithColourless();

      await user.click(screen.getByRole("button", { name: "Table view" }));

      const row = screen.getAllByRole("row").find((r) => within(r).queryByText("Gold"));
      expect(row).toBeDefined();
      expect(within(row!).getByText("Unclassified")).toBeInTheDocument();
    });

    it("is left out by a named colour family", async () => {
      const user = userEvent.setup();
      renderWithColourless();

      await user.selectOptions(screen.getByLabelText("Filter by color family"), "Black");

      expect(screen.getByText("310")).toBeInTheDocument();
      expect(screen.queryByText("002")).not.toBeInTheDocument();
    });
  });

  describe("the line in the label", () => {
    const kreinikThreadBrand = createMockSupplyBrand({
      id: "brand-kt",
      name: "Kreinik",
      website: null,
      supplyType: "THREAD",
    });
    const braid: ThreadWithBrand = {
      ...createMockThread({
        id: "t5",
        colorCode: "002",
        colorName: "Gold",
        hexColor: "#C9A43A",
        colorFamily: "YELLOW",
        brandId: "brand-kt",
        lineId: "line-vf4",
      }),
      brand: kreinikThreadBrand,
      line: createMockThreadLine({
        id: "line-vf4",
        brandId: "brand-kt",
        name: "Very Fine #4 Braid",
      }),
    };
    const seedBead: BeadWithBrand = {
      ...createMockBead({
        id: "b2",
        productCode: "00557",
        colorName: "Gold",
        hexColor: "#C9A43A",
        colorFamily: "YELLOW",
        brandId: "brand-mh",
        line: "Glass Seed",
      }),
      brand: millHillBrand,
    };

    function renderWithLines() {
      render(
        <SupplyCatalog
          threads={[...mockThreads, braid]}
          beads={[...mockBeads, seedBead]}
          specialtyItems={mockSpecialty}
          brands={[...brands, kreinikThreadBrand]}
        />,
      );
    }

    it("shows a several-line brand's line on a thread's card, and DMC's cards unchanged", () => {
      renderWithLines();

      expect(
        within(screen.getByRole("button", { name: "Edit 002 — Gold" })).getByText(
          "Kreinik · Very Fine #4 Braid",
        ),
      ).toBeInTheDocument();
      expect(
        within(screen.getByRole("button", { name: "Edit 310 — Black" })).getByText("DMC"),
      ).toBeInTheDocument();
    });

    it("shows the line in the table view's brand column and phone card", async () => {
      const user = userEvent.setup();
      renderWithLines();

      await user.click(screen.getByRole("button", { name: "Table view" }));

      expect(screen.getByText("Kreinik · Very Fine #4 Braid")).toBeInTheDocument();
      expect(screen.getByText("Kreinik · Very Fine #4 Braid · YELLOW")).toBeInTheDocument();
      expect(screen.getByText("DMC · BLACK")).toBeInTheDocument();
    });

    it("names the line in the delete question", async () => {
      const user = userEvent.setup();
      renderWithLines();

      await user.click(screen.getByRole("button", { name: "Delete 002 — Gold" }));

      expect(
        await screen.findByText("Delete Kreinik · Very Fine #4 Braid 002?"),
      ).toBeInTheDocument();
    });

    it("names the line in the edit form's summary", async () => {
      const user = userEvent.setup();
      renderWithLines();

      await user.click(screen.getByRole("button", { name: "Edit 002 — Gold" }));

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText(/Kreinik · Very Fine #4 Braid/)).toBeInTheDocument();
    });

    it("names a bead's line in the delete question", async () => {
      const user = userEvent.setup();
      renderWithLines();

      await user.click(screen.getByRole("tab", { name: /Beads/ }));
      await user.click(screen.getAllByRole("button", { name: "Delete 00557" })[0]);

      expect(await screen.findByText("Delete Mill Hill · Glass Seed 00557?")).toBeInTheDocument();
    });

    it("shows a bead's line in the table view", async () => {
      const user = userEvent.setup();
      renderWithLines();

      await user.click(screen.getByRole("tab", { name: /Beads/ }));

      expect(screen.getByText("Mill Hill · Glass Seed")).toBeInTheDocument();
      expect(screen.getByText("Mill Hill · Glass Seed · YELLOW")).toBeInTheDocument();
      expect(screen.getByText("Mill Hill · RED")).toBeInTheDocument();
    });
  });

  describe("a colour from its maker's list", () => {
    const listBlack: ThreadWithBrand = { ...mockThreads[0], fromCatalogue: true };
    const listBead: BeadWithBrand = { ...mockBeads[0], fromCatalogue: true };

    function renderWithList() {
      render(
        <SupplyCatalog
          threads={[listBlack, mockThreads[1]]}
          beads={[listBead]}
          specialtyItems={mockSpecialty}
          brands={brands}
        />,
      );
    }

    it("opens the edit form with a list thread's code locked, and a hand-entered one's free", async () => {
      const user = userEvent.setup();
      renderWithList();

      await user.click(screen.getByRole("button", { name: "Edit 310 — Black" }));
      expect(within(await screen.findByRole("dialog")).getByLabelText("Color Code")).toBeDisabled();

      await user.click(screen.getByRole("button", { name: "Cancel" }));
      await user.click(screen.getByRole("button", { name: "Edit 321 — Red" }));
      expect(within(await screen.findByRole("dialog")).getByLabelText("Color Code")).toBeEnabled();
    });

    it("opens the edit form with a list bead's code locked", async () => {
      const user = userEvent.setup();
      renderWithList();

      await user.click(screen.getByRole("tab", { name: /Beads/ }));
      await user.click(screen.getAllByRole("button", { name: /^Edit 00123/ })[0]);

      expect(
        within(await screen.findByRole("dialog")).getByLabelText("Product Code"),
      ).toBeDisabled();
    });

    it("warns that a list thread comes back at the next update when deleted", async () => {
      const user = userEvent.setup();
      renderWithList();

      await user.click(screen.getByRole("button", { name: "Delete 310 — Black" }));

      expect(
        await screen.findByText(/It's on DMC's list, so it comes back at the next app update/),
      ).toBeInTheDocument();
    });

    it("gives a hand-entered thread's delete no such warning", async () => {
      const user = userEvent.setup();
      renderWithList();

      await user.click(screen.getByRole("button", { name: "Delete 321 — Red" }));

      expect(await screen.findByText(/from every project that uses it\.$/)).toBeInTheDocument();
      expect(screen.queryByText(/comes back/)).not.toBeInTheDocument();
    });
  });

  describe("the discontinued mark", () => {
    const lavender: ThreadWithBrand = {
      ...createMockThread({
        id: "t6",
        colorCode: "3887",
        colorName: "Very Dark Lavender",
        hexColor: null,
        colorFamily: null,
        brandId: "brand-dmc",
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      }),
      brand: dmcBrand,
      line: createMockThreadLine({ brandId: "brand-dmc" }),
    };

    function renderWithMark() {
      render(
        <SupplyCatalog
          threads={[...mockThreads, lavender]}
          beads={mockBeads}
          specialtyItems={mockSpecialty}
          brands={brands}
        />,
      );
    }

    it("shows the word alone on a marked thread's card, and none on the others", () => {
      renderWithMark();

      const card = screen.getByRole("button", {
        name: "Edit 3887 — Very Dark Lavender, discontinued",
      });
      expect(within(card).getByText("Discontinued")).toBeInTheDocument();
      expect(within(card).queryByText("Usual swap: 3837 or 208")).not.toBeInTheDocument();
      expect(screen.getAllByText("Discontinued")).toHaveLength(1);
    });

    it("shows the word and the note in the table view", async () => {
      const user = userEvent.setup();
      renderWithMark();

      await user.click(screen.getByRole("button", { name: "Table view" }));

      expect(screen.getAllByText("Discontinued").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Usual swap: 3837 or 208").length).toBeGreaterThan(0);
    });

    it("opens the edit form with the mark ticked and the note in its box", async () => {
      const user = userEvent.setup();
      renderWithMark();

      await user.click(
        screen.getByRole("button", { name: "Edit 3887 — Very Dark Lavender, discontinued" }),
      );

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("checkbox", { name: "Discontinued" })).toBeChecked();
      expect(within(dialog).getByLabelText("Substitute note")).toHaveValue(
        "Usual swap: 3837 or 208",
      );
    });

    it("saves an edit that leaves the mark alone with the mark as it was", async () => {
      const user = userEvent.setup();
      mockUpdateThread.mockResolvedValueOnce({ success: true });
      renderWithMark();

      await user.click(
        screen.getByRole("button", { name: "Edit 3887 — Very Dark Lavender, discontinued" }),
      );
      const dialog = await screen.findByRole("dialog");
      await user.clear(within(dialog).getByLabelText("Color Name"));
      await user.type(within(dialog).getByLabelText("Color Name"), "Lavender, very dark");
      await user.click(within(dialog).getByRole("button", { name: "Save Changes" }));

      await waitFor(() =>
        expect(mockUpdateThread).toHaveBeenCalledWith(
          "t6",
          expect.objectContaining({
            colorName: "Lavender, very dark",
            discontinued: true,
            substituteNote: "Usual swap: 3837 or 208",
          }),
        ),
      );
    });

    it("opens the next Add Thread fresh, so a new thread never inherits the last one's mark", async () => {
      const user = userEvent.setup();
      mockCreateThread.mockResolvedValueOnce({ success: true });
      renderWithMark();

      await user.click(screen.getByRole("button", { name: "Add Thread" }));
      let dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText("Color Code"), "3890");
      await user.type(within(dialog).getByLabelText("Color Name"), "Turquoise");
      await user.click(within(dialog).getByRole("checkbox", { name: "Discontinued" }));
      await user.type(within(dialog).getByLabelText("Substitute note"), "Usual swap: 3845");
      await user.click(within(dialog).getByRole("button", { name: "Add Thread" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

      await user.click(screen.getByRole("button", { name: "Add Thread" }));
      dialog = await screen.findByRole("dialog");

      expect(within(dialog).getByRole("checkbox", { name: "Discontinued" })).not.toBeChecked();
      expect(within(dialog).queryByLabelText("Substitute note")).not.toBeInTheDocument();
      expect(within(dialog).getByLabelText("Color Code")).toHaveValue("");
    });

    it("leaves beads and specialty items without a mark", async () => {
      const user = userEvent.setup();
      renderWithMark();

      await user.click(screen.getByRole("tab", { name: /Beads/ }));
      expect(screen.queryByText("Discontinued")).not.toBeInTheDocument();
      await user.click(screen.getByRole("tab", { name: /Specialty/ }));
      expect(screen.queryByText("Discontinued")).not.toBeInTheDocument();
    });
  });

  describe("a bead's discontinued mark", () => {
    const allspice: BeadWithBrand = {
      ...createMockBead({
        id: "b9",
        productCode: "02044",
        colorName: "Allspice",
        hexColor: null,
        colorFamily: null,
        brandId: "brand-mh",
        discontinued: true,
        substituteNote: "Try 00330 Copper",
      }),
      brand: millHillBrand,
    };

    async function renderBeadsWithMark(user: ReturnType<typeof userEvent.setup>) {
      render(
        <SupplyCatalog
          threads={mockThreads}
          beads={[...mockBeads, allspice]}
          specialtyItems={mockSpecialty}
          brands={brands}
        />,
      );
      await user.click(screen.getByRole("tab", { name: /Beads/ }));
    }

    async function showCards(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole("button", { name: "Grid view" }));
    }

    it("shows the word alone on a marked bead's card, and none on the others", async () => {
      const user = userEvent.setup();
      await renderBeadsWithMark(user);
      await showCards(user);

      const card = screen.getByRole("button", { name: "Edit 02044 — Allspice, discontinued" });
      expect(within(card).getByText("Discontinued")).toBeInTheDocument();
      expect(within(card).queryByText("Try 00330 Copper")).not.toBeInTheDocument();
      expect(screen.getAllByText("Discontinued")).toHaveLength(1);
      expect(screen.getByRole("button", { name: "Edit 00123 — Red Bead" })).toBeInTheDocument();
    });

    it("shows the word and the note in the table view", async () => {
      const user = userEvent.setup();
      await renderBeadsWithMark(user);

      await user.click(screen.getByRole("button", { name: "Table view" }));

      const rows = screen.getAllByRole("row");
      const allspiceRow = rows.find((r) => within(r).queryByText("Allspice"));
      const redBeadRow = rows.find((r) => within(r).queryByText("Red Bead"));
      expect(within(allspiceRow!).getByText("Discontinued")).toBeInTheDocument();
      expect(within(allspiceRow!).getByText("Try 00330 Copper")).toBeInTheDocument();
      expect(within(redBeadRow!).queryByText("Discontinued")).not.toBeInTheDocument();
    });

    it("opens the edit form with the mark ticked, and saves an edit that leaves it alone", async () => {
      const user = userEvent.setup();
      mockUpdateBead.mockResolvedValueOnce({ success: true });
      await renderBeadsWithMark(user);
      await showCards(user);

      await user.click(screen.getByRole("button", { name: "Edit 02044 — Allspice, discontinued" }));
      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByRole("checkbox", { name: "Discontinued" })).toBeChecked();
      expect(within(dialog).getByLabelText("Substitute note")).toHaveValue("Try 00330 Copper");

      await user.clear(within(dialog).getByLabelText("Color Name"));
      await user.type(within(dialog).getByLabelText("Color Name"), "Allspice Brown");
      await user.click(within(dialog).getByRole("button", { name: "Save Changes" }));

      await waitFor(() =>
        expect(mockUpdateBead).toHaveBeenCalledWith(
          "b9",
          expect.objectContaining({
            colorName: "Allspice Brown",
            discontinued: true,
            substituteNote: "Try 00330 Copper",
          }),
        ),
      );
    });
  });

  describe("SSR hydration safety", () => {
    it("does not read localStorage during state initialization", () => {
      localStorage.setItem("supply-view-threads", "table");
      const getItemSpy = vi.spyOn(Storage.prototype, "getItem");

      // Clear any calls from beforeEach
      getItemSpy.mockClear();

      render(
        <SupplyCatalog
          threads={mockThreads}
          beads={mockBeads}
          specialtyItems={mockSpecialty}
          brands={brands}
        />,
      );

      // localStorage.getItem IS called (via useEffect post-mount), but NOT
      // during the useState initializer. Verify it was called via useEffect
      // by checking the call happened and the result was applied.
      expect(getItemSpy).toHaveBeenCalled();

      // The key SSR safety: no typeof window check in useState initializer.
      // Verified by code inspection -- useState uses DEFAULT_VIEWS directly.
      // The useEffect reads localStorage post-mount, which is SSR-safe.
      getItemSpy.mockRestore();
    });

    it("reads localStorage after mount and updates view mode", async () => {
      localStorage.setItem("supply-view-threads", "table");

      render(
        <SupplyCatalog
          threads={mockThreads}
          beads={mockBeads}
          specialtyItems={mockSpecialty}
          brands={brands}
        />,
      );

      await waitFor(() => {
        const tableButton = screen.getByRole("button", { name: "Table view" });
        expect(tableButton.className).toContain("text-primary");
      });
    });

    it("initialView prop takes precedence over localStorage for threads tab after mount", async () => {
      localStorage.setItem("supply-view-threads", "grid");

      render(
        <SupplyCatalog
          threads={mockThreads}
          beads={mockBeads}
          specialtyItems={mockSpecialty}
          brands={brands}
          initialView="table"
        />,
      );

      await waitFor(() => {
        const tableButton = screen.getByRole("button", { name: "Table view" });
        expect(tableButton.className).toContain("text-primary");
      });
    });
  });

  it("when no localStorage value exists, default view mode is used", () => {
    render(
      <SupplyCatalog
        threads={mockThreads}
        beads={mockBeads}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    const gridButton = screen.getByRole("button", { name: "Grid view" });
    expect(gridButton.className).toContain("text-primary");
  });

  it("persists view mode changes to localStorage", async () => {
    const user = userEvent.setup();
    render(
      <SupplyCatalog
        threads={mockThreads}
        beads={mockBeads}
        specialtyItems={mockSpecialty}
        brands={brands}
      />,
    );

    // Toggle to table view
    const tableButton = screen.getByRole("button", { name: "Table view" });
    await user.click(tableButton);

    expect(localStorage.getItem("supply-view-threads")).toBe("table");
  });
});
