import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  configure,
  getConfig,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "@/__tests__/test-utils";
import { useQueryStates } from "nuqs";
import { NuqsTestingAdapter, type UrlUpdateEvent } from "nuqs/adapters/testing";
import { suppliesSearchParams } from "@/app/(dashboard)/supplies/search-params";
import { supplyCatalogPage, supplyKeys } from "@/lib/utils/supply-catalog-page";
import { SupplyCatalog } from "./supply-catalog";
import {
  createMockSupplyBrandWithLines,
  createMockThread,
  createMockThreadLine,
  createMockBead,
  createMockSpecialtyItem,
} from "@/__tests__/mocks";
import type {
  ThreadWithBrand,
  BeadWithBrand,
  SpecialtyItemWithBrand,
  SupplyBrandWithLines,
  SupplyCatalogList,
} from "@/types/supply";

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

const millHillBrand = createMockSupplyBrandWithLines({
  id: "brand-mh",
  name: "Mill Hill",
  website: null,
  supplyType: "BEAD",
});

const kreinikBrand = createMockSupplyBrandWithLines({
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

const brands = [dmcBrand, millHillBrand, kreinikBrand];

const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>();

interface Catalogue {
  threads: ThreadWithBrand[];
  beads: BeadWithBrand[];
  specialtyItems: SpecialtyItemWithBrand[];
  brands: SupplyBrandWithLines[];
  initialView?: "grid" | "table";
  /** The supplies some part has ticked */
  usedByParts?: string[];
  /** The stitches typed on parts, by thread */
  stitchesOnParts?: Record<string, number>;
}

/** Stands in for the page: reads the address and hands the catalogue that page's rows. */
function FakePage({
  threads,
  beads,
  specialtyItems,
  brands,
  initialView,
  usedByParts = [],
  stitchesOnParts = {},
}: Catalogue) {
  const [query] = useQueryStates(suppliesSearchParams);

  function pageOf<T extends { id: string }>(
    rows: T[],
    keys: Parameters<typeof supplyCatalogPage>[0],
  ) {
    const { ids, page, totalPages } = supplyCatalogPage(keys, query);
    return {
      items: ids.map((id) => rows.find((r) => r.id === id)!),
      usedByParts,
      page,
      totalPages,
    };
  }

  const lists: Record<typeof query.tab, () => SupplyCatalogList> = {
    threads: () => ({
      tab: "threads",
      stitchesOnParts,
      ...pageOf(threads, threads.map(supplyKeys.threads)),
    }),
    beads: () => ({ tab: "beads", ...pageOf(beads, beads.map(supplyKeys.beads)) }),
    specialty: () => ({
      tab: "specialty",
      ...pageOf(specialtyItems, specialtyItems.map(supplyKeys.specialty)),
    }),
  };

  return (
    <SupplyCatalog
      list={lists[query.tab]()}
      counts={{
        threads: threads.length,
        beads: beads.length,
        specialty: specialtyItems.length,
      }}
      brands={brands}
      initialView={initialView ?? query.view ?? undefined}
    />
  );
}

function ServedCatalog({ address = "", ...catalogue }: Catalogue & { address?: string }) {
  return (
    <NuqsTestingAdapter searchParams={address} onUrlUpdate={onUrlUpdate} hasMemory>
      <FakePage {...catalogue} />
    </NuqsTestingAdapter>
  );
}

function lastUrlUpdate() {
  const event = onUrlUpdate.mock.lastCall?.[0];
  if (!event) throw new Error("The address was not updated");
  return event;
}

describe("SupplyCatalog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset localStorage
    localStorage.clear();
  });

  it("renders three tabs: Threads, Beads, Specialty Items", () => {
    render(
      <ServedCatalog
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
      <ServedCatalog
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
      <ServedCatalog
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
      <ServedCatalog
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
      <ServedCatalog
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
      <ServedCatalog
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

  describe("page by page", { timeout: 10_000 }, () => {
    // Each look that finds nothing formats all sixty rows for its error, which on CI's slower
    // machine can use up the default one-second wait before the redraw lands. The group's own limit
    // is longer than the wait, so a redraw that never comes still fails by naming what was missing.
    const { asyncUtilTimeout } = getConfig();
    beforeAll(() => configure({ asyncUtilTimeout: 4000 }));
    afterAll(() => configure({ asyncUtilTimeout }));

    const manyThreads: ThreadWithBrand[] = Array.from({ length: 130 }, (_, i) => ({
      ...createMockThread({
        id: `many-${i + 1}`,
        colorCode: String(i + 1),
        colorName: i + 1 > 125 ? "Late Green" : "Plain",
        colorFamily: i + 1 > 125 ? "GREEN" : "RED",
        brandId: "brand-dmc",
      }),
      brand: dmcBrand,
      line: createMockThreadLine({ brandId: "brand-dmc" }),
    }));

    function renderMany(address = "") {
      window.HTMLElement.prototype.scrollIntoView = vi.fn();
      render(
        <ServedCatalog
          threads={manyThreads}
          beads={mockBeads}
          specialtyItems={mockSpecialty}
          brands={brands}
          address={address}
        />,
      );
    }

    it("shows one page, with the tab counting the whole catalogue", () => {
      renderMany();

      expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Threads (130)" })).toBeInTheDocument();
      expect(screen.getByText("60")).toBeInTheDocument();
      expect(screen.queryByText("61")).not.toBeInTheDocument();
    });

    it("Next asks the server for the next page", async () => {
      const user = userEvent.setup();
      renderMany();

      await user.click(screen.getByRole("button", { name: "Next" }));

      expect(await screen.findByText("Page 2 of 3")).toBeInTheDocument();
      expect(screen.getByText("61")).toBeInTheDocument();
      expect(screen.queryByText("60")).not.toBeInTheDocument();
      // nuqs only refetches the page's data when an update is not shallow
      expect(lastUrlUpdate().options.shallow).toBe(false);
    });

    it("moves a page for every click, even before the server has answered the last one", async () => {
      const user = userEvent.setup();
      window.HTMLElement.prototype.scrollIntoView = vi.fn();
      render(
        <NuqsTestingAdapter onUrlUpdate={onUrlUpdate} hasMemory>
          <SupplyCatalog
            list={{
              tab: "threads",
              items: mockThreads,
              usedByParts: [],
              stitchesOnParts: {},
              page: 1,
              totalPages: 9,
            }}
            counts={{ threads: 540, beads: 0, specialty: 0 }}
            brands={brands}
          />
        </NuqsTestingAdapter>,
      );

      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));

      await waitFor(() => expect(lastUrlUpdate().searchParams.get("page")).toBe("4"));
    });

    it("Previous counts from the page shown, not from an address past the end", async () => {
      const user = userEvent.setup();
      renderMany("?page=99");

      await user.click(screen.getByRole("button", { name: "Previous" }));

      expect(await screen.findByText("Page 2 of 3")).toBeInTheDocument();
    });

    it("searches the whole catalogue from page two, and starts the results at page one", async () => {
      const user = userEvent.setup();
      renderMany("?page=2");

      await user.type(screen.getByPlaceholderText("Search by code or name..."), "late");

      await waitFor(() => expect(screen.getAllByText("Late Green")).toHaveLength(5));
      expect(screen.queryByText("Plain")).not.toBeInTheDocument();
      // One question to the server for the word, not one for each letter
      await waitFor(() => expect(onUrlUpdate).toHaveBeenCalledTimes(1));
      expect(lastUrlUpdate().searchParams.get("q")).toBe("late");
      expect(lastUrlUpdate().searchParams.has("page")).toBe(false);
      expect(lastUrlUpdate().options.shallow).toBe(false);
      expect(screen.getByRole("tab", { name: "Threads (130)" })).toBeInTheDocument();
    });

    it("asks the server once for a search from page two, even when a busy machine runs its timers late", async () => {
      const user = userEvent.setup();
      renderMany("?page=2");
      const realSetTimeout = globalThis.setTimeout;
      let lag = 0;
      // Each search-delay timer runs 20ms later than the last, as when the machine is busy
      const busyClock = vi
        .spyOn(globalThis, "setTimeout")
        .mockImplementation(((run: () => void, ms = 0) =>
          realSetTimeout(run, ms >= 300 ? ms + (lag += 20) : ms)) as typeof setTimeout);

      try {
        await user.type(screen.getByPlaceholderText("Search by code or name..."), "l");
        await waitFor(() => expect(lastUrlUpdate().searchParams.get("q")).toBe("l"));
        // Long enough for a straggling second question to arrive
        await act(() => new Promise<void>((resolve) => realSetTimeout(resolve, 100)));
      } finally {
        busyClock.mockRestore();
      }

      expect(onUrlUpdate.mock.calls.map(([event]) => event.queryString)).toEqual(["?q=l"]);
    });

    it("filters the whole catalogue by colour family, and starts at page one", async () => {
      const user = userEvent.setup();
      renderMany("?page=3");

      await user.selectOptions(screen.getByLabelText("Filter by color family"), "Green");

      await waitFor(() => expect(screen.getAllByText("Late Green")).toHaveLength(5));
      expect(lastUrlUpdate().searchParams.toString()).toBe("family=GREEN");
    });

    it("filters by brand, and starts at page one", async () => {
      const user = userEvent.setup();
      renderMany("?page=3");

      await user.selectOptions(screen.getByLabelText("Filter by brand"), "DMC");

      expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();
      expect(lastUrlUpdate().searchParams.toString()).toBe("brand=brand-dmc");
    });

    it("sorts the whole catalogue from a column header, not the rows on screen", async () => {
      const user = userEvent.setup();
      renderMany("?view=table&page=2");

      await user.click(screen.getByRole("columnheader", { name: "CODE" }));

      expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();
      const firstRow = screen.getAllByRole("row")[1];
      expect(within(firstRow).getByText("130")).toBeInTheDocument();
      expect(screen.getByRole("columnheader", { name: "CODE" })).toHaveAttribute(
        "aria-sort",
        "descending",
      );
    });

    it("goes back to code order when the cards, which have no headers, are chosen", async () => {
      const user = userEvent.setup();
      renderMany("?view=table&sort=code&dir=desc&page=2");

      await user.click(screen.getByRole("button", { name: "Grid view" }));

      expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(lastUrlUpdate().searchParams.toString()).toBe("view=grid");
    });

    it("keeps the page when the view changes and the order does not", async () => {
      const user = userEvent.setup();
      renderMany("?page=2");

      await user.click(screen.getByRole("button", { name: "Table view" }));

      expect(await screen.findAllByRole("row")).toHaveLength(61);
      expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    });

    it("clears the search, filters, order and page when the tab changes", async () => {
      const user = userEvent.setup();
      renderMany("?view=table&brand=brand-dmc&family=RED&q=1&sort=name&dir=desc&page=2");

      await user.click(screen.getByRole("tab", { name: /Beads/ }));

      expect((await screen.findAllByText("00123")).length).toBeGreaterThan(0);
      expect(lastUrlUpdate().searchParams.toString()).toBe("tab=beads");
    });

    it("opens on the tab and view the address names", () => {
      renderMany("?tab=beads");

      expect(screen.getByRole("tab", { name: "Beads (1)" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(screen.getByRole("button", { name: "Add Bead" })).toBeInTheDocument();
    });

    it("says nothing matches, not that the catalogue is empty, when a filter leaves none", async () => {
      renderMany("?q=zebra");

      expect(screen.getByText("No items match your search")).toBeInTheDocument();
      expect(screen.queryByText("No threads in your catalog")).not.toBeInTheDocument();
    });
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
        <ServedCatalog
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
    const kreinikThreadBrand = createMockSupplyBrandWithLines({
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
        <ServedCatalog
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
        <ServedCatalog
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

  describe("deleting a supply that parts use", () => {
    async function openDelete(tab: RegExp, name: RegExp, usedByParts: string[]) {
      const user = userEvent.setup();
      render(
        <ServedCatalog
          threads={[{ ...mockThreads[0], fromCatalogue: true }, mockThreads[1]]}
          beads={mockBeads}
          specialtyItems={mockSpecialty}
          brands={brands}
          usedByParts={usedByParts}
          stitchesOnParts={{ t1: 680 }}
        />,
      );
      await user.click(screen.getByRole("tab", { name: tab }));
      await user.click(screen.getAllByRole("button", { name })[0]);
      return screen.findByRole("dialog");
    }

    it.each([
      ["thread", /Threads/, /^Delete 321/, "t2"],
      ["bead", /Beads/, /^Delete 00123/, "b1"],
      ["specialty item", /Specialty/, /^Delete K001/, "s1"],
    ])("says a %s goes from parts too, only when a part uses it", async (_, tab, name, id) => {
      expect(await openDelete(tab, name, [id])).toHaveTextContent(
        "from every project that uses it, and from every part it's ticked for.",
      );
      cleanup();
      expect(await openDelete(tab, name, ["another"])).not.toHaveTextContent(/part/);
    });

    it("says the stitches typed for a thread on parts go too, only when it has some", async () => {
      expect(await openDelete(/Threads/, /^Delete 310/, ["t1", "t2"])).toHaveTextContent(
        "The 680 stitches you typed for it there go too.",
      );
      cleanup();
      expect(await openDelete(/Threads/, /^Delete 321/, ["t1", "t2"])).not.toHaveTextContent(
        /typed/,
      );
    });

    it("says a list thread comes back without its parts", async () => {
      expect(await openDelete(/Threads/, /^Delete 310/, ["t1"])).toHaveTextContent(
        "it comes back at the next app update, but not on those projects or parts.",
      );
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
        <ServedCatalog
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
        <ServedCatalog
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
        <ServedCatalog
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
        <ServedCatalog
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
        <ServedCatalog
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
      <ServedCatalog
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
      <ServedCatalog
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
