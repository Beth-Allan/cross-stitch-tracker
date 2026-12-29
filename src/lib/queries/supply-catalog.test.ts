import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMockBead,
  createMockPrisma,
  createMockSpecialtyItem,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks";
import type { SupplyCatalogQuery } from "@/lib/utils/supply-catalog-page";

const mockPrisma = createMockPrisma();
const mockRequireAuth = vi.fn();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/auth-guard", () => ({ requireAuth: () => mockRequireAuth() }));

const FIRST_PAGE: SupplyCatalogQuery = {
  tab: "threads",
  brand: "",
  family: null,
  q: "",
  sort: "code",
  dir: "asc",
  page: 1,
};

type FindArgs = { where?: { id: { in: string[] } } };

/** Answers both reads as a table would: every row, or the ones asked for, never in the order asked. */
function table<T extends { id: string }>(rows: T[]) {
  return async (args: FindArgs) => {
    const wanted = args.where?.id.in;
    return wanted ? rows.filter((r) => wanted.includes(r.id)) : rows;
  };
}

const dmc = createMockSupplyBrand({ id: "brand-dmc", name: "DMC" });
const threads = ["3761", "334", "500"].map((colorCode) => ({
  ...createMockThread({ id: `t-${colorCode}`, colorCode, brandId: dmc.id }),
  brand: dmc,
  line: createMockThreadLine({ brandId: dmc.id }),
}));

describe("getSupplyCatalogPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: "user-1" });
    mockPrisma.thread.count.mockResolvedValue(897);
    mockPrisma.bead.count.mockResolvedValue(540);
    mockPrisma.specialtyItem.count.mockResolvedValue(3);
    mockPrisma.thread.findMany.mockImplementation(table(threads));
    mockPrisma.projectPartThread.findMany.mockResolvedValue([]);
    mockPrisma.projectPartBead.findMany.mockResolvedValue([]);
    mockPrisma.projectPartSpecialty.findMany.mockResolvedValue([]);
  });

  it("refuses a signed-out reader before it reads anything", async () => {
    mockRequireAuth.mockRejectedValue(new Error("Unauthorized"));
    const { getSupplyCatalogPage } = await import("./supply-catalog");

    await expect(getSupplyCatalogPage(FIRST_PAGE)).rejects.toThrow("Unauthorized");
    expect(mockPrisma.thread.findMany).not.toHaveBeenCalled();
  });

  it("returns the page's threads in catalogue order, whatever order the database gives", async () => {
    const { getSupplyCatalogPage } = await import("./supply-catalog");

    const { list } = await getSupplyCatalogPage(FIRST_PAGE);

    expect(list).toMatchObject({ tab: "threads", page: 1, totalPages: 1 });
    expect(list.items.map((t) => t.id)).toEqual(["t-334", "t-500", "t-3761"]);
  });

  it("reads whole rows for the page shown only", async () => {
    const { getSupplyCatalogPage } = await import("./supply-catalog");

    await getSupplyCatalogPage({ ...FIRST_PAGE, q: "500" });

    expect(mockPrisma.thread.findMany).toHaveBeenCalledTimes(2);
    expect(mockPrisma.thread.findMany).toHaveBeenLastCalledWith({
      where: { id: { in: ["t-500"] } },
      include: { brand: true, line: true },
    });
  });

  it("counts every tab's whole catalogue, whatever the filters leave", async () => {
    const { getSupplyCatalogPage } = await import("./supply-catalog");

    const { counts, list } = await getSupplyCatalogPage({ ...FIRST_PAGE, q: "no such colour" });

    expect(list.items).toEqual([]);
    expect(counts).toEqual({ threads: 897, beads: 540, specialty: 3 });
  });

  it("reads the beads tab from the beads, by product code, name and line", async () => {
    const millHill = createMockSupplyBrand({ id: "brand-mh", name: "Mill Hill" });
    mockPrisma.bead.findMany.mockImplementation(
      table([
        {
          ...createMockBead({ id: "b2", productCode: "00557", colorName: "Gold", line: "Petite" }),
          brand: millHill,
        },
        {
          ...createMockBead({ id: "b1", productCode: "00557", colorName: "Gold", line: "Bugle" }),
          brand: millHill,
        },
        {
          ...createMockBead({ id: "b3", productCode: "00123", colorName: "Cream" }),
          brand: millHill,
        },
      ]),
    );
    const { getSupplyCatalogPage } = await import("./supply-catalog");

    const { list } = await getSupplyCatalogPage({ ...FIRST_PAGE, tab: "beads", q: "gold" });

    expect(list.tab).toBe("beads");
    expect(list.items.map((b) => b.id)).toEqual(["b1", "b2"]);
    expect(mockPrisma.thread.findMany).not.toHaveBeenCalled();
  });

  it.each(["beads", "specialty"] as const)(
    "carries the %s tab on to its second page",
    async (tab) => {
      const brand = createMockSupplyBrand({ id: "brand-mh", name: "Mill Hill" });
      const codes = Array.from({ length: 65 }, (_, i) => String(65 - i));
      mockPrisma.bead.findMany.mockImplementation(
        table(codes.map((c) => ({ ...createMockBead({ id: c, productCode: c }), brand }))),
      );
      mockPrisma.specialtyItem.findMany.mockImplementation(
        table(codes.map((c) => ({ ...createMockSpecialtyItem({ id: c, productCode: c }), brand }))),
      );
      const { getSupplyCatalogPage } = await import("./supply-catalog");

      const { list } = await getSupplyCatalogPage({ ...FIRST_PAGE, tab, page: 2 });

      expect(list).toMatchObject({ tab, page: 2, totalPages: 2 });
      expect(list.items.map((item) => item.id)).toEqual(["61", "62", "63", "64", "65"]);
    },
  );

  it("reads the specialty tab from the specialty items", async () => {
    const kreinik = createMockSupplyBrand({ id: "brand-kr", name: "Kreinik" });
    mockPrisma.specialtyItem.findMany.mockImplementation(
      table([
        { ...createMockSpecialtyItem({ id: "s10", productCode: "K10" }), brand: kreinik },
        { ...createMockSpecialtyItem({ id: "s2", productCode: "K2" }), brand: kreinik },
      ]),
    );
    const { getSupplyCatalogPage } = await import("./supply-catalog");

    const { list } = await getSupplyCatalogPage({ ...FIRST_PAGE, tab: "specialty" });

    expect(list.tab).toBe("specialty");
    expect(list.items.map((s) => s.id)).toEqual(["s2", "s10"]);
  });
});
