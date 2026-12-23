import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { createMockSupplyBrandWithLines } from "@/__tests__/mocks";
import type { SupplyCatalog } from "@/components/features/supplies/supply-catalog";

const mockGetSupplyCatalogPage = vi.fn();
const mockGetSupplyBrands = vi.fn();

vi.mock("@/lib/queries/supply-catalog", () => ({
  getSupplyCatalogPage: (...args: unknown[]) => mockGetSupplyCatalogPage(...args),
}));
vi.mock("@/lib/actions/supply-actions", () => ({
  getSupplyBrands: () => mockGetSupplyBrands(),
}));
vi.mock("@/components/features/supplies/supply-catalog", () => ({ SupplyCatalog: () => null }));

type CatalogProps = Parameters<typeof SupplyCatalog>[0];

async function loadPage(searchParams: Record<string, string>): Promise<CatalogProps> {
  // A fresh module per load: nuqs keeps one request's parsed address in the cache it exports
  vi.resetModules();
  const { default: SuppliesPage } = await import("./page");
  const tree = (await SuppliesPage({
    searchParams: Promise.resolve(searchParams),
  })) as ReactElement<{ children: ReactElement<CatalogProps>[] }>;
  const catalog = tree.props.children.find((child) => "list" in child.props);
  if (!catalog) throw new Error("The page did not render the catalogue");
  return catalog.props;
}

describe("SuppliesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSupplyBrands.mockResolvedValue([
      createMockSupplyBrandWithLines({ id: "brand-dmc", supplyType: "THREAD" }),
      createMockSupplyBrandWithLines({ id: "brand-mh", supplyType: "BEAD" }),
    ]);
    mockGetSupplyCatalogPage.mockResolvedValue({
      list: { tab: "threads", items: [], page: 2, totalPages: 3 },
      counts: { threads: 130, beads: 0, specialty: 0 },
    });
  });

  it("asks for the tab, filters, order and page the address names", async () => {
    await loadPage({
      tab: "threads",
      brand: "brand-dmc",
      family: "RED",
      q: "31",
      sort: "name",
      dir: "desc",
      page: "2",
    });

    expect(mockGetSupplyCatalogPage).toHaveBeenCalledExactlyOnceWith({
      tab: "threads",
      brand: "brand-dmc",
      family: "RED",
      q: "31",
      sort: "name",
      dir: "desc",
      page: 2,
    });
  });

  it("asks for the first page of threads in code order when the address names nothing it knows", async () => {
    await loadPage({ tab: "fabric", family: "MAUVE", sort: "hexColor", page: "banana" });

    expect(mockGetSupplyCatalogPage).toHaveBeenCalledExactlyOnceWith({
      tab: "threads",
      brand: "",
      family: null,
      q: "",
      sort: "code",
      dir: "asc",
      page: 1,
    });
  });

  it.each([
    ["deleted since", "brand-gone"],
    ["of another tab", "brand-mh"],
  ])("ignores a brand %s, which the brand filter could not show as chosen", async (_, brand) => {
    await loadPage({ brand });

    expect(mockGetSupplyCatalogPage).toHaveBeenCalledWith(expect.objectContaining({ brand: "" }));
  });

  it("hands the catalogue the page, the counts and a view named in the address", async () => {
    const props = await loadPage({ view: "table" });

    expect(props.list).toMatchObject({ page: 2, totalPages: 3 });
    expect(props.counts).toEqual({ threads: 130, beads: 0, specialty: 0 });
    expect(props.initialView).toBe("table");
  });
});
