import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  DMC_LINE,
  createMockPrisma,
  createMockThread,
  createMockBead,
  createMockSpecialtyItem,
  createMockSupplyBrand,
  createMockThreadLine,
  createMockProjectThread,
  createMockProjectBead,
  createMockProjectSpecialty,
  assertSuccess,
  assertFailure,
  unvalidatedPayload,
} from "@/__tests__/mocks";

/** A count of its own, or one typed for a part */
const HAS_STITCHES = {
  OR: [{ stitchCount: { gt: 0 } }, { parts: { some: { stitchCount: { not: null } } } }],
};

// Mock auth - default to authenticated
const mockAuth = vi.fn();
vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

/** A brand's line as the line lookup selects it: DMC's one 8 m six-strand line. */
const ONE_LINE = {
  id: "line-1",
  skeinLengthMm: 8000,
  strandStructure: "SIX_STRAND" as const,
  cutLengthInches: 24,
  brand: { name: "DMC" },
};
const KREINIK_LINES = [
  {
    id: "line-bf",
    skeinLengthMm: 50000,
    strandStructure: "USED_WHOLE" as const,
    cutLengthInches: 15,
  },
  {
    id: "line-4",
    skeinLengthMm: 11000,
    strandStructure: "USED_WHOLE" as const,
    cutLengthInches: 15,
  },
].map((line) => ({ ...line, brand: { name: "Kreinik" } }));
const SEVERAL_LINES_REFUSAL =
  "Kreinik has several thread lines. Choose the line this thread belongs to.";
const OTHER_BRANDS_LINE_REFUSAL =
  "The line chosen isn't one of this brand's lines. Choose one of its own.";
const NOT_A_THREAD_BRAND_REFUSAL = "Mill Hill isn't a thread brand. Choose a thread brand.";
/** Kreinik's Very Fine #4 Braid as the chosen-line lookup selects it. */
const KREINIK_BRAID_4 = {
  id: "line-4",
  name: "Very Fine #4 Braid",
  skeinLengthMm: 11000,
  strandStructure: "USED_WHOLE" as const,
  cutLengthInches: 15,
};

describe("supply-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Test", email: "test@test.com" },
    });
    mockPrisma.threadLine.findMany.mockResolvedValue([ONE_LINE]);
  });

  describe("auth guard", () => {
    it("rejects unauthenticated calls to createThread", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createThread } = await import("./supply-actions");
      await expect(
        createThread({
          brandId: "b1",
          colorCode: "310",
          colorName: "Black",
          hexColor: "#000000",
          colorFamily: "BLACK",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to updateThread", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { updateThread } = await import("./supply-actions");
      await expect(
        updateThread("t1", {
          brandId: "b1",
          colorCode: "310",
          colorName: "Black",
          hexColor: "#000000",
          colorFamily: "BLACK",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to deleteThread", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { deleteThread } = await import("./supply-actions");
      await expect(deleteThread("t1")).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to getThreads", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getThreads } = await import("./supply-actions");
      await expect(getThreads()).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to createBead", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createBead } = await import("./supply-actions");
      await expect(
        createBead({
          brandId: "b1",
          productCode: "00123",
          colorName: "Red",
          hexColor: "#FF0000",
          colorFamily: "RED",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to createSpecialtyItem", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createSpecialtyItem } = await import("./supply-actions");
      await expect(
        createSpecialtyItem({
          brandId: "b1",
          productCode: "K001",
          colorName: "Gold",
          hexColor: "#FFD700",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to createSupplyBrand", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createSupplyBrand } = await import("./supply-actions");
      await expect(createSupplyBrand({ name: "DMC", supplyType: "THREAD" })).rejects.toThrow(
        "Unauthorized",
      );
    });

    it("rejects unauthenticated calls to addThreadToProject", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { addThreadToProject } = await import("./supply-actions");
      await expect(addThreadToProject({ projectId: "p1", threadId: "t1" })).rejects.toThrow(
        "Unauthorized",
      );
    });

    it("rejects unauthenticated calls to getProjectSupplies", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getProjectSupplies } = await import("./supply-actions");
      await expect(getProjectSupplies("p1")).rejects.toThrow("Unauthorized");
    });

    type SupplyActions = typeof import("./supply-actions");
    const bead = {
      brandId: "b1",
      productCode: "00123",
      colorName: "Red",
      hexColor: "#FF0000",
      colorFamily: "RED",
    } as const;
    const specialty = {
      brandId: "b1",
      productCode: "K001",
      colorName: "Gold",
      hexColor: "#FFD700",
    };

    it.each<[string, (actions: SupplyActions) => Promise<unknown>]>([
      ["updateBead", (a) => a.updateBead("bead-1", bead)],
      ["deleteBead", (a) => a.deleteBead("bead-1")],
      ["getBeads", (a) => a.getBeads()],
      ["updateSpecialtyItem", (a) => a.updateSpecialtyItem("item-1", specialty)],
      ["deleteSpecialtyItem", (a) => a.deleteSpecialtyItem("item-1")],
      ["getSpecialtyItems", (a) => a.getSpecialtyItems()],
      [
        "updateSupplyBrand",
        (a) => a.updateSupplyBrand("b1", { name: "Mill Hill", supplyType: "BEAD" }),
      ],
      ["deleteSupplyBrand", (a) => a.deleteSupplyBrand("b1")],
      ["getSupplyBrands", (a) => a.getSupplyBrands()],
      ["addBeadToProject", (a) => a.addBeadToProject({ projectId: "p1", beadId: "bead-1" })],
      [
        "addSpecialtyToProject",
        (a) => a.addSpecialtyToProject({ projectId: "p1", specialtyItemId: "item-1" }),
      ],
      [
        "updateProjectSupplyQuantity",
        (a) => a.updateProjectSupplyQuantity("pb1", "bead", { quantityRequired: 2 }),
      ],
      ["removeProjectThread", (a) => a.removeProjectThread("pt1")],
      ["removeProjectBead", (a) => a.removeProjectBead("pb1")],
      ["removeProjectSpecialty", (a) => a.removeProjectSpecialty("ps1")],
    ])("rejects unauthenticated calls to %s", async (_, call) => {
      mockAuth.mockResolvedValueOnce(null);
      await expect(call(await import("./supply-actions"))).rejects.toThrow("Unauthorized");
    });
  });

  describe("createThread", () => {
    it("creates a thread with valid data and returns success", async () => {
      const mockThread = createMockThread({ colorCode: "310", colorName: "Black" });
      mockPrisma.thread.create.mockResolvedValueOnce(mockThread);
      const { createThread } = await import("./supply-actions");

      const result = await createThread({
        brandId: "brand-1",
        colorCode: "310",
        colorName: "Black",
        hexColor: "#000000",
        colorFamily: "BLACK",
      });

      assertSuccess(result);
      expect(result.thread.colorCode).toBe("310");
      expect(mockPrisma.thread.create).toHaveBeenCalledWith({
        data: {
          brandId: "brand-1",
          lineId: "line-1",
          colorCode: "310",
          colorName: "Black",
          hexColor: "#000000",
          colorFamily: "BLACK",
        },
      });
    });

    it("returns error for duplicate brandId+colorCode (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.thread.create.mockRejectedValueOnce(p2002Error);
      const { createThread } = await import("./supply-actions");

      const result = await createThread({
        brandId: "brand-1",
        colorCode: "310",
        colorName: "Black",
        hexColor: "#000000",
        colorFamily: "BLACK",
      });

      assertFailure(result);
      expect(result.error).toBe("A thread with that code already exists for this brand");
    });

    it("createThread refuses a second code-less thread (stored as CUSTOM) as having no code", async () => {
      mockPrisma.thread.create.mockRejectedValueOnce(
        Object.assign(new Error("Unique constraint"), { code: "P2002" }),
      );
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "DMC" });
      const { createThread } = await import("./supply-actions");

      const result = await createThread({
        brandId: "brand-1",
        colorCode: "CUSTOM",
        colorName: "Soft Moss",
        hexColor: "#6B8E23",
        colorFamily: "GREEN",
      });

      assertFailure(result);
      expect(result.error).toBe(
        "DMC already has a colour with no code. Give this one a code (any short label) so the two can be told apart.",
      );
    });

    it("returns validation error for invalid hex color", async () => {
      const { createThread } = await import("./supply-actions");

      const result = await createThread({
        brandId: "brand-1",
        colorCode: "310",
        colorName: "Black",
        hexColor: "not-a-hex",
        colorFamily: "BLACK",
      });

      assertFailure(result);
      expect(result.error).toContain("hex color");
    });
  });

  describe("updateThread", () => {
    it("validates input and updates the record", async () => {
      const updatedThread = createMockThread({
        id: "t1",
        colorName: "Updated Black",
      });
      mockPrisma.thread.update.mockResolvedValueOnce(updatedThread);
      const { updateThread } = await import("./supply-actions");

      const result = await updateThread("t1", {
        brandId: "brand-1",
        colorCode: "310",
        colorName: "Updated Black",
        hexColor: "#000000",
        colorFamily: "BLACK",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.thread.update).toHaveBeenCalledWith({
        where: { id: "t1" },
        data: {
          brandId: "brand-1",
          colorCode: "310",
          colorName: "Updated Black",
          hexColor: "#000000",
          colorFamily: "BLACK",
        },
      });
    });

    it("returns error for duplicate (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.thread.update.mockRejectedValueOnce(p2002Error);
      const { updateThread } = await import("./supply-actions");

      const result = await updateThread("t1", {
        brandId: "brand-1",
        colorCode: "310",
        colorName: "Black",
        hexColor: "#000000",
        colorFamily: "BLACK",
      });

      assertFailure(result);
      expect(result.error).toBe("A thread with that code already exists for this brand");
    });

    describe("a colour from its maker's list", () => {
      const saved = { brandId: "brand-1", colorCode: "310", fromCatalogue: true };
      const resent = {
        brandId: "brand-1",
        colorCode: "310",
        colorName: "Black",
        hexColor: "#000000",
        colorFamily: "BLACK" as const,
      };

      it.each([
        ["code", { colorCode: "311" }],
        ["brand", { brandId: "brand-2" }],
      ])("refuses a change of its %s and saves nothing", async (_label, change) => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce(saved);
        const { updateThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await updateThread("t1", { ...resent, ...change });

        expect(result).toEqual({
          success: false,
          error:
            "This colour's code and brand come from its maker's list, so they can't be changed here",
        });
        expect(mockPrisma.thread.update).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("saves when its code and brand come back as saved", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce(saved);
        mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", { ...resent, colorName: "Black (dark)" });

        assertSuccess(result);
        expect(mockPrisma.thread.update).toHaveBeenCalled();
      });

      it("still lets a colour Beth entered herself change its code", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({ ...saved, fromCatalogue: false });
        mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", { ...resent, colorCode: "311" });

        assertSuccess(result);
        expect(mockPrisma.thread.update).toHaveBeenCalledWith({
          where: { id: "t1" },
          data: expect.objectContaining({ colorCode: "311" }),
        });
      });
    });
  });

  describe("deleteThread", () => {
    it("calls prisma.thread.delete and returns success", async () => {
      mockPrisma.thread.delete.mockResolvedValueOnce({});
      const { deleteThread } = await import("./supply-actions");

      const result = await deleteThread("t1");

      expect(result.success).toBe(true);
      expect(mockPrisma.thread.delete).toHaveBeenCalledWith({
        where: { id: "t1" },
      });
    });
  });

  describe("getThreads", () => {
    it("returns threads sorted by colorCode numerically", async () => {
      const brand = createMockSupplyBrand();
      // Mock returns alphabetical DB order: 3761 before 500
      const threads = [
        { ...createMockThread({ id: "t1", colorCode: "3761" }), brand },
        { ...createMockThread({ id: "t2", colorCode: "334" }), brand },
        { ...createMockThread({ id: "t3", colorCode: "500" }), brand },
      ];
      mockPrisma.thread.findMany.mockResolvedValueOnce(threads);
      const { getThreads } = await import("./supply-actions");

      const result = await getThreads();

      expect(result).toHaveLength(3);
      expect(result[0].colorCode).toBe("334");
      expect(result[1].colorCode).toBe("500");
      expect(result[2].colorCode).toBe("3761");
    });

    it("orders one code in several lines by brand, then line name, whatever order the database gives", async () => {
      const kreinik = createMockSupplyBrand({ id: "brand-k", name: "Kreinik" });
      const dmc = createMockSupplyBrand({ id: "brand-d", name: "DMC" });
      const row = (id: string, brand: typeof kreinik, lineName: string) => ({
        ...createMockThread({ id, brandId: brand.id, colorCode: "002" }),
        brand,
        line: createMockThreadLine({ id: `line-${id}`, brandId: brand.id, name: lineName }),
      });
      const shuffled = [
        row("t4", kreinik, "Very Fine #4 Braid"),
        row("t2", kreinik, "Blending Filament"),
        row("t1", dmc, ""),
        row("t3", kreinik, "Fine #8 Braid"),
      ];
      mockPrisma.thread.findMany.mockResolvedValueOnce(shuffled);
      const { getThreads } = await import("./supply-actions");

      const result = await getThreads();

      expect(result.map((t) => [t.brand.name, t.line.name])).toEqual([
        ["DMC", ""],
        ["Kreinik", "Blending Filament"],
        ["Kreinik", "Fine #8 Braid"],
        ["Kreinik", "Very Fine #4 Braid"],
      ]);
    });

    it("filters by brandId when provided", async () => {
      mockPrisma.thread.findMany.mockResolvedValueOnce([]);
      const { getThreads } = await import("./supply-actions");

      await getThreads("brand-1");

      expect(mockPrisma.thread.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ brandId: "brand-1" }),
        }),
      );
    });

    it("filters by colorFamily when provided", async () => {
      mockPrisma.thread.findMany.mockResolvedValueOnce([]);
      const { getThreads } = await import("./supply-actions");

      await getThreads(undefined, "RED");

      expect(mockPrisma.thread.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ colorFamily: "RED" }),
        }),
      );
    });
  });

  describe("createBead", () => {
    it("creates a bead with valid data and returns success", async () => {
      const mockBead = createMockBead({ productCode: "00123" });
      mockPrisma.bead.create.mockResolvedValueOnce(mockBead);
      const { createBead } = await import("./supply-actions");

      const result = await createBead({
        brandId: "brand-1",
        productCode: "00123",
        colorName: "Red",
        hexColor: "#FF0000",
        colorFamily: "RED",
      });

      assertSuccess(result);
      expect(result.bead.productCode).toBe("00123");
    });

    it("returns error for duplicate (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.bead.create.mockRejectedValueOnce(p2002Error);
      const { createBead } = await import("./supply-actions");

      const result = await createBead({
        brandId: "brand-1",
        productCode: "00123",
        colorName: "Red",
        hexColor: "#FF0000",
        colorFamily: "RED",
      });

      assertFailure(result);
      expect(result.error).toBe("A bead with that code already exists for this brand");
    });

    it("createBead refuses a second code-less bead (stored as CUSTOM) as having no code", async () => {
      mockPrisma.bead.create.mockRejectedValueOnce(
        Object.assign(new Error("Unique constraint"), { code: "P2002" }),
      );
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "Mill Hill" });
      const { createBead } = await import("./supply-actions");

      const result = await createBead({
        brandId: "brand-1",
        productCode: "CUSTOM",
        colorName: "Seed Bead",
        hexColor: "#FF0000",
        colorFamily: "RED",
      });

      assertFailure(result);
      expect(result.error).toBe(
        "Mill Hill already has a colour with no code. Give this one a code (any short label) so the two can be told apart.",
      );
    });

    it("writes the discontinued mark and the note a new bead is given", async () => {
      mockPrisma.bead.create.mockResolvedValueOnce(createMockBead({ discontinued: true }));
      const { createBead } = await import("./supply-actions");

      const result = await createBead({
        brandId: "brand-1",
        productCode: "02044",
        colorName: "Allspice",
        hexColor: null,
        colorFamily: null,
        discontinued: true,
        substituteNote: "Try 00330 Copper",
      });

      assertSuccess(result);
      expect(mockPrisma.bead.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ discontinued: true, substituteNote: "Try 00330 Copper" }),
      });
    });
  });

  describe("updateBead", () => {
    it("validates input and updates the record", async () => {
      const updatedBead = createMockBead({ id: "b1", colorName: "Updated Red" });
      mockPrisma.bead.update.mockResolvedValueOnce(updatedBead);
      const { updateBead } = await import("./supply-actions");

      const result = await updateBead("b1", {
        brandId: "brand-1",
        productCode: "00123",
        colorName: "Updated Red",
        hexColor: "#FF0000",
        colorFamily: "RED",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.bead.update).toHaveBeenCalledWith({
        where: { id: "b1" },
        data: expect.objectContaining({ colorName: "Updated Red" }),
      });
    });

    describe("a bead from its maker's list", () => {
      const saved = { brandId: "brand-1", productCode: "00123", fromCatalogue: true };
      const resent = {
        brandId: "brand-1",
        productCode: "00123",
        colorName: "Red",
        hexColor: "#FF0000",
        colorFamily: "RED" as const,
      };

      it.each([
        ["code", { productCode: "00124" }],
        ["brand", { brandId: "brand-2" }],
      ])("refuses a change of its %s and saves nothing", async (_label, change) => {
        mockPrisma.bead.findUnique.mockResolvedValueOnce(saved);
        const { updateBead } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await updateBead("b1", { ...resent, ...change });

        expect(result).toEqual({
          success: false,
          error:
            "This colour's code and brand come from its maker's list, so they can't be changed here",
        });
        expect(mockPrisma.bead.update).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("saves when its code and brand come back as saved", async () => {
        mockPrisma.bead.findUnique.mockResolvedValueOnce(saved);
        mockPrisma.bead.update.mockResolvedValueOnce(createMockBead({ id: "b1" }));
        const { updateBead } = await import("./supply-actions");

        const result = await updateBead("b1", { ...resent, colorName: "Deep Red" });

        assertSuccess(result);
        expect(mockPrisma.bead.update).toHaveBeenCalled();
      });

      it("still lets a bead Beth entered herself change its code", async () => {
        mockPrisma.bead.findUnique.mockResolvedValueOnce({ ...saved, fromCatalogue: false });
        mockPrisma.bead.update.mockResolvedValueOnce(createMockBead({ id: "b1" }));
        const { updateBead } = await import("./supply-actions");

        const result = await updateBead("b1", { ...resent, productCode: "00124" });

        assertSuccess(result);
        expect(mockPrisma.bead.update).toHaveBeenCalledWith({
          where: { id: "b1" },
          data: expect.objectContaining({ productCode: "00124" }),
        });
      });
    });

    describe("the discontinued mark", () => {
      const beadInput = {
        brandId: "brand-1",
        productCode: "02044",
        colorName: "Allspice",
        hexColor: null,
        colorFamily: null,
      };
      const savedAs = (mark: { discontinued: boolean; substituteNote: string | null }) => {
        mockPrisma.bead.findUnique.mockResolvedValueOnce({
          brandId: "brand-1",
          productCode: "02044",
          fromCatalogue: true,
          ...mark,
        });
        mockPrisma.bead.update.mockResolvedValueOnce(createMockBead({ id: "b1", ...mark }));
      };

      it("ticks the mark and saves the note", async () => {
        savedAs({ discontinued: false, substituteNote: null });
        const { updateBead } = await import("./supply-actions");

        const result = await updateBead("b1", {
          ...beadInput,
          discontinued: true,
          substituteNote: "Try 00330 Copper",
        });

        assertSuccess(result);
        expect(mockPrisma.bead.update).toHaveBeenCalledWith({
          where: { id: "b1" },
          data: expect.objectContaining({ discontinued: true, substituteNote: "Try 00330 Copper" }),
        });
      });

      it("unticks the mark and keeps the note it was sent", async () => {
        savedAs({ discontinued: true, substituteNote: "Try 00330 Copper" });
        const { updateBead } = await import("./supply-actions");

        const result = await updateBead("b1", {
          ...beadInput,
          discontinued: false,
          substituteNote: "Try 00330 Copper",
        });

        assertSuccess(result);
        expect(mockPrisma.bead.update).toHaveBeenCalledWith({
          where: { id: "b1" },
          data: expect.objectContaining({
            discontinued: false,
            substituteNote: "Try 00330 Copper",
          }),
        });
      });

      it("leaves the mark and the note as saved when an edit sends neither", async () => {
        savedAs({ discontinued: true, substituteNote: "Try 00330 Copper" });
        const { updateBead } = await import("./supply-actions");

        const result = await updateBead("b1", beadInput);

        assertSuccess(result);
        const { data } = mockPrisma.bead.update.mock.calls[0][0];
        expect(data).not.toHaveProperty("discontinued");
        expect(data).not.toHaveProperty("substituteNote");
      });

      it.each([
        [
          "the mark is ticked",
          { discontinued: false, substituteNote: null },
          { discontinued: true, substituteNote: null },
        ],
        [
          "the mark is unticked",
          { discontinued: true, substituteNote: null },
          { discontinued: false, substituteNote: null },
        ],
        [
          "the note changes",
          { discontinued: true, substituteNote: "Try 00330 Copper" },
          { discontinued: true, substituteNote: "Try 02053 Ginger" },
        ],
      ])(
        "updateBead refreshes the project pages and the shopping list when %s",
        async (_label, saved, sent) => {
          savedAs(saved);
          const { updateBead } = await import("./supply-actions");
          const { revalidatePath } = await import("next/cache");

          const result = await updateBead("b1", { ...beadInput, ...sent });

          assertSuccess(result);
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/shopping");
        },
      );

      it("updateBead refreshes only the catalogue when the mark and the note are sent unchanged", async () => {
        savedAs({ discontinued: true, substituteNote: "Try 00330 Copper" });
        const { updateBead } = await import("./supply-actions");
        const { revalidatePath } = await import("next/cache");

        const result = await updateBead("b1", {
          ...beadInput,
          discontinued: true,
          substituteNote: "Try 00330 Copper",
        });

        assertSuccess(result);
        expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/supplies");
        expect(vi.mocked(revalidatePath)).not.toHaveBeenCalledWith("/charts");
        expect(vi.mocked(revalidatePath)).not.toHaveBeenCalledWith("/shopping");
      });
    });
  });

  describe("deleteBead", () => {
    it("calls prisma.bead.delete and returns success", async () => {
      mockPrisma.bead.delete.mockResolvedValueOnce({});
      const { deleteBead } = await import("./supply-actions");

      const result = await deleteBead("b1");

      expect(result.success).toBe(true);
      expect(mockPrisma.bead.delete).toHaveBeenCalledWith({
        where: { id: "b1" },
      });
    });
  });

  describe("getBeads", () => {
    it("returns array of beads with brand included", async () => {
      const brand = createMockSupplyBrand({ supplyType: "BEAD" });
      mockPrisma.bead.findMany.mockResolvedValueOnce([{ ...createMockBead(), brand }]);
      const { getBeads } = await import("./supply-actions");

      const result = await getBeads();

      expect(result).toHaveLength(1);
      expect(mockPrisma.bead.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { brand: true },
          orderBy: { productCode: "asc" },
        }),
      );
    });
  });

  describe("createSpecialtyItem", () => {
    it("creates a specialty item with valid data and returns success", async () => {
      const mockItem = createMockSpecialtyItem({ productCode: "K001" });
      mockPrisma.specialtyItem.create.mockResolvedValueOnce(mockItem);
      const { createSpecialtyItem } = await import("./supply-actions");

      const result = await createSpecialtyItem({
        brandId: "brand-1",
        productCode: "K001",
        colorName: "Gold Braid",
        hexColor: "#FFD700",
      });

      assertSuccess(result);
      expect(result.specialtyItem.productCode).toBe("K001");
    });

    it("returns error for duplicate (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.specialtyItem.create.mockRejectedValueOnce(p2002Error);
      const { createSpecialtyItem } = await import("./supply-actions");

      const result = await createSpecialtyItem({
        brandId: "brand-1",
        productCode: "K001",
        colorName: "Gold Braid",
        hexColor: "#FFD700",
      });

      assertFailure(result);
      expect(result.error).toBe("A specialty item with that code already exists for this brand");
    });

    it("createSpecialtyItem refuses a second code-less item (stored as CUSTOM) as having no code", async () => {
      mockPrisma.specialtyItem.create.mockRejectedValueOnce(
        Object.assign(new Error("Unique constraint"), { code: "P2002" }),
      );
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "Kreinik" });
      const { createSpecialtyItem } = await import("./supply-actions");

      const result = await createSpecialtyItem({
        brandId: "brand-1",
        productCode: "CUSTOM",
        colorName: "Ribbon",
        hexColor: "#FFD700",
      });

      assertFailure(result);
      expect(result.error).toBe(
        "Kreinik already has a colour with no code. Give this one a code (any short label) so the two can be told apart.",
      );
    });
  });

  describe("updateSpecialtyItem", () => {
    it("validates input and updates the record", async () => {
      const updatedItem = createMockSpecialtyItem({
        id: "s1",
        colorName: "Silver Braid",
      });
      mockPrisma.specialtyItem.update.mockResolvedValueOnce(updatedItem);
      const { updateSpecialtyItem } = await import("./supply-actions");

      const result = await updateSpecialtyItem("s1", {
        brandId: "brand-1",
        productCode: "K001",
        colorName: "Silver Braid",
        hexColor: "#C0C0C0",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.specialtyItem.update).toHaveBeenCalledWith({
        where: { id: "s1" },
        data: expect.objectContaining({ colorName: "Silver Braid" }),
      });
    });
  });

  describe("deleteSpecialtyItem", () => {
    it("calls prisma.specialtyItem.delete and returns success", async () => {
      mockPrisma.specialtyItem.delete.mockResolvedValueOnce({});
      const { deleteSpecialtyItem } = await import("./supply-actions");

      const result = await deleteSpecialtyItem("s1");

      expect(result.success).toBe(true);
      expect(mockPrisma.specialtyItem.delete).toHaveBeenCalledWith({
        where: { id: "s1" },
      });
    });
  });

  describe("getSpecialtyItems", () => {
    it("returns array of specialty items with brand included", async () => {
      const brand = createMockSupplyBrand({ supplyType: "SPECIALTY" });
      mockPrisma.specialtyItem.findMany.mockResolvedValueOnce([
        { ...createMockSpecialtyItem(), brand },
      ]);
      const { getSpecialtyItems } = await import("./supply-actions");

      const result = await getSpecialtyItems();

      expect(result).toHaveLength(1);
      expect(mockPrisma.specialtyItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { brand: true },
          orderBy: { productCode: "asc" },
        }),
      );
    });
  });

  describe("createSupplyBrand", () => {
    it("creates a brand with valid data and returns success", async () => {
      const mockBrand = createMockSupplyBrand({ name: "DMC" });
      mockPrisma.supplyBrand.create.mockResolvedValueOnce(mockBrand);
      const { createSupplyBrand } = await import("./supply-actions");

      const result = await createSupplyBrand({
        name: "DMC",
        supplyType: "THREAD",
      });

      assertSuccess(result);
      expect(result.brand.name).toBe("DMC");
    });

    it("returns error for duplicate name (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.supplyBrand.create.mockRejectedValueOnce(p2002Error);
      const { createSupplyBrand } = await import("./supply-actions");

      const result = await createSupplyBrand({
        name: "DMC",
        supplyType: "THREAD",
      });

      assertFailure(result);
      expect(result.error).toBe("A brand with that name already exists");
    });

    it("returns validation error for empty name", async () => {
      const { createSupplyBrand } = await import("./supply-actions");

      const result = await createSupplyBrand({
        name: "",
        supplyType: "THREAD",
      });

      assertFailure(result);
      expect(result.error).toBe("Brand name is required");
    });
  });

  describe("updateSupplyBrand", () => {
    it("validates input and updates the record", async () => {
      const updatedBrand = createMockSupplyBrand({
        id: "sb1",
        name: "Updated DMC",
      });
      mockPrisma.supplyBrand.update.mockResolvedValueOnce(updatedBrand);
      const { updateSupplyBrand } = await import("./supply-actions");

      const result = await updateSupplyBrand("sb1", {
        name: "Updated DMC",
        supplyType: "THREAD",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.supplyBrand.update).toHaveBeenCalledWith({
        where: { id: "sb1" },
        data: { name: "Updated DMC", website: null, supplyType: "THREAD" },
      });
    });

    it("returns error for duplicate name (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.supplyBrand.update.mockRejectedValueOnce(p2002Error);
      const { updateSupplyBrand } = await import("./supply-actions");

      const result = await updateSupplyBrand("sb1", {
        name: "Existing Brand",
        supplyType: "THREAD",
      });

      assertFailure(result);
      expect(result.error).toBe("A brand with that name already exists");
    });
  });

  describe("a brand's lines (the brand form)", () => {
    /** A line as the brand form sends it: every box blank unless a test fills it. */
    const formLine = (overrides: Record<string, unknown> = {}) => ({
      name: "",
      skeinLength: "",
      skeinLengthUnit: "m" as const,
      strandStructure: "" as const,
      cutLengthInches: "",
      ...overrides,
    });
    /** Kreinik's one saved line, as the update reads it: blank name, nothing known. */
    const SAVED_BLANK = {
      id: "line-1",
      name: "",
      skeinLengthMm: null,
      strandStructure: null,
      cutLengthInches: null,
    };
    const kreinik = (lines: ReturnType<typeof formLine>[]) => ({
      name: "Kreinik",
      supplyType: "THREAD" as const,
      lines,
    });

    beforeEach(() => {
      mockPrisma.supplyBrand.update.mockResolvedValue(createMockSupplyBrand({ id: "sb1" }));
      mockPrisma.projectThread.findMany.mockResolvedValue([]);
    });

    it("creates a new brand with the lines the form sends, in place of the blank one", async () => {
      mockPrisma.supplyBrand.create.mockResolvedValueOnce(createMockSupplyBrand({ id: "sb1" }));
      const { createSupplyBrand } = await import("./supply-actions");

      const result = await createSupplyBrand(
        kreinik([
          formLine({
            name: "Ribbon",
            skeinLength: "10",
            strandStructure: "USED_WHOLE",
            cutLengthInches: "15",
          }),
        ]),
      );

      assertSuccess(result);
      expect(mockPrisma.supplyBrand.create).toHaveBeenCalledWith({
        data: {
          name: "Kreinik",
          website: null,
          supplyType: "THREAD",
          threadLines: {
            create: [
              {
                name: "Ribbon",
                skeinLengthMm: 10000,
                strandStructure: "USED_WHOLE",
                cutLengthInches: 15,
              },
            ],
          },
        },
      });
    });

    it("saves a line's new name, length, structure and cut, then reworks that line's needs", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      const result = await updateSupplyBrand(
        "sb1",
        kreinik([
          formLine({
            id: "line-1",
            name: "Ribbon",
            skeinLength: "11",
            skeinLengthUnit: "yd",
            strandStructure: "USED_WHOLE",
            cutLengthInches: "15",
          }),
        ]),
      );

      assertSuccess(result);
      expect(mockPrisma.threadLine.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { brandId: "sb1" } }),
      );
      expect(mockPrisma.threadLine.update).toHaveBeenCalledWith({
        where: { id: "line-1" },
        data: {
          name: "Ribbon",
          skeinLengthMm: 10058,
          strandStructure: "USED_WHOLE",
          cutLengthInches: 15,
        },
      });
      expect(mockPrisma.projectThread.findMany.mock.calls[0][0].where).toEqual({
        isNeedOverridden: false,
        ...HAS_STITCHES,
        thread: { lineId: { in: ["line-1"] } },
      });
    });

    it("renames a line without reworking anything, since a name moves no figure", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      await updateSupplyBrand("sb1", kreinik([formLine({ id: "line-1", name: "Ribbon" })]));

      expect(mockPrisma.threadLine.update).toHaveBeenCalledWith({
        where: { id: "line-1" },
        data: { name: "Ribbon", skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
      });
      expect(mockPrisma.projectThread.findMany).not.toHaveBeenCalled();
    });

    it("writes nothing for a line sent back unchanged", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      await updateSupplyBrand("sb1", kreinik([formLine({ id: "line-1" })]));

      expect(mockPrisma.threadLine.update).not.toHaveBeenCalled();
      expect(mockPrisma.projectThread.findMany).not.toHaveBeenCalled();
    });

    it("adds a line the brand did not have", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      const result = await updateSupplyBrand(
        "sb1",
        kreinik([formLine({ id: "line-1" }), formLine({ name: "Ribbon", skeinLength: "10" })]),
      );

      assertSuccess(result);
      expect(mockPrisma.threadLine.create).toHaveBeenCalledWith({
        data: {
          brandId: "sb1",
          name: "Ribbon",
          skeinLengthMm: 10000,
          strandStructure: null,
          cutLengthInches: null,
        },
      });
    });

    it("refuses a line that is not one of this brand's, and saves nothing", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      const result = await updateSupplyBrand(
        "sb1",
        kreinik([formLine({ id: "line-of-another-brand", name: "Ribbon" })]),
      );

      assertFailure(result);
      expect(result.error).toBe(
        "One of these lines isn't this brand's any more. Close the form, reopen it and try again.",
      );
      expect(mockPrisma.supplyBrand.update).not.toHaveBeenCalled();
      expect(mockPrisma.threadLine.update).not.toHaveBeenCalled();
    });

    it("refuses a new line named like a saved one the form left out, case aside", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([{ ...SAVED_BLANK, name: "Ribbon" }]);
      const { updateSupplyBrand } = await import("./supply-actions");

      const result = await updateSupplyBrand("sb1", kreinik([formLine({ name: "RIBBON" })]));

      assertFailure(result);
      expect(result.error).toBe('Two lines can\'t both be called "RIBBON".');
      expect(mockPrisma.threadLine.create).not.toHaveBeenCalled();
    });

    it("reworks a line's needs when only its cut changed", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      await updateSupplyBrand("sb1", kreinik([formLine({ id: "line-1", cutLengthInches: "15" })]));

      expect(mockPrisma.projectThread.findMany).toHaveBeenCalledTimes(1);
    });

    it("reworks a line's needs when only its strand structure changed", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      await updateSupplyBrand(
        "sb1",
        kreinik([formLine({ id: "line-1", strandStructure: "USED_WHOLE" })]),
      );

      expect(mockPrisma.projectThread.findMany).toHaveBeenCalledTimes(1);
    });

    it("says which line a refused box belongs to", async () => {
      const { updateSupplyBrand } = await import("./supply-actions");

      const named = await updateSupplyBrand(
        "sb1",
        kreinik([
          formLine({ name: "Blending Filament" }),
          formLine({ name: "Ribbon", skeinLength: "ten" }),
        ]),
      );
      const unnamed = await updateSupplyBrand(
        "sb1",
        kreinik([formLine({ cutLengthInches: "2.5" })]),
      );

      assertFailure(named);
      expect(named.error).toBe(
        'On the "Ribbon" line: Enter the length as a number above zero, or leave it blank.',
      );
      assertFailure(unnamed);
      expect(unnamed.error).toBe(
        "On the line with no name: Enter the cut in whole inches, or leave it blank.",
      );
    });

    it("says so when two lines trade names in one save, rather than blaming the brand's name", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([
        { ...SAVED_BLANK, id: "line-a", name: "A" },
        { ...SAVED_BLANK, id: "line-b", name: "B" },
      ]);
      mockPrisma.threadLine.update.mockRejectedValueOnce(
        Object.assign(new Error("Unique constraint"), { code: "P2002" }),
      );
      const { updateSupplyBrand } = await import("./supply-actions");

      const result = await updateSupplyBrand(
        "sb1",
        kreinik([formLine({ id: "line-a", name: "B" }), formLine({ id: "line-b", name: "A" })]),
      );

      assertFailure(result);
      expect(result.error).toBe(
        "Two lines can't trade names in one save. Give one a new name first, save, then finish.",
      );
    });

    it("gives a save that reworks needs longer than the default five seconds", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");

      await updateSupplyBrand("sb1", kreinik([formLine({ id: "line-1", skeinLength: "10" })]));

      // A change to DMC's floss line reworks every calculated DMC need in every project
      expect(mockPrisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
        timeout: 30_000,
      });
    });

    it("keeps the lines as saved when the form sends none", async () => {
      const { updateSupplyBrand } = await import("./supply-actions");

      await updateSupplyBrand("sb1", { name: "DMC", supplyType: "THREAD" });

      expect(mockPrisma.threadLine.findMany).not.toHaveBeenCalled();
      expect(mockPrisma.threadLine.update).not.toHaveBeenCalled();
      expect(mockPrisma.threadLine.create).not.toHaveBeenCalled();
    });

    it("refreshes project pages and the shopping list when a line was written", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");
      const { revalidatePath } = await import("next/cache");

      await updateSupplyBrand("sb1", kreinik([formLine({ id: "line-1", name: "Ribbon" })]));

      expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");
      expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/shopping");
    });

    it("updateSupplyBrand calls revalidateTag('stats') after saving a line's length", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateSupplyBrand(
        "sb1",
        kreinik([formLine({ id: "line-1", skeinLength: "10" })]),
      );

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("updateSupplyBrand does not invalidate stats when a line write is refused", async () => {
      mockPrisma.threadLine.findMany.mockResolvedValueOnce([SAVED_BLANK]);
      const { updateSupplyBrand } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateSupplyBrand(
        "sb1",
        kreinik([formLine({ id: "line-gone", skeinLength: "10" })]),
      );

      assertFailure(result);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });
  });

  describe("deleteSupplyBrand", () => {
    it("calls prisma.supplyBrand.delete and returns success", async () => {
      mockPrisma.supplyBrand.delete.mockResolvedValueOnce({});
      const { deleteSupplyBrand } = await import("./supply-actions");

      const result = await deleteSupplyBrand("sb1");

      expect(result.success).toBe(true);
      expect(mockPrisma.supplyBrand.delete).toHaveBeenCalledWith({
        where: { id: "sb1" },
      });
    });

    it("says plainly that a brand still holding supplies cannot be deleted, and deletes nothing", async () => {
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({
        _count: { threads: 3, beads: 0, specialtyItems: 1 },
      });
      const { deleteSupplyBrand } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await deleteSupplyBrand("sb1");

      expect(result).toEqual({
        success: false,
        error: "This brand still has 4 supply items, so it can't be deleted. Delete them first.",
      });
      expect(mockPrisma.supplyBrand.delete).not.toHaveBeenCalled();
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });

    it("deletes a brand with no supplies left", async () => {
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({
        _count: { threads: 0, beads: 0, specialtyItems: 0 },
      });
      mockPrisma.supplyBrand.delete.mockResolvedValueOnce({});
      const { deleteSupplyBrand } = await import("./supply-actions");

      const result = await deleteSupplyBrand("sb1");

      assertSuccess(result);
      expect(mockPrisma.supplyBrand.delete).toHaveBeenCalledWith({ where: { id: "sb1" } });
    });
  });

  describe("getSupplyBrands", () => {
    it("returns brands with _count for threads, beads, specialtyItems", async () => {
      mockPrisma.supplyBrand.findMany.mockResolvedValueOnce([
        {
          ...createMockSupplyBrand({ id: "sb1", name: "DMC" }),
          _count: { threads: 500, beads: 0, specialtyItems: 0 },
        },
      ]);
      const { getSupplyBrands } = await import("./supply-actions");

      const result = await getSupplyBrands();

      expect(result).toHaveLength(1);
      expect(mockPrisma.supplyBrand.findMany).toHaveBeenCalledWith({
        include: {
          _count: { select: { threads: true, beads: true, specialtyItems: true } },
          // Each brand's lines, oldest first, for the brand form
          threadLines: {
            select: {
              id: true,
              name: true,
              skeinLengthMm: true,
              strandStructure: true,
              cutLengthInches: true,
            },
            orderBy: [{ createdAt: "asc" }, { name: "asc" }],
          },
        },
        orderBy: { name: "asc" },
      });
    });
  });

  describe("addThreadToProject", () => {
    it("creates junction record with default quantity 1", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockJunction = createMockProjectThread({
        projectId: "p1",
        threadId: "t1",
      });
      mockPrisma.projectThread.create.mockResolvedValueOnce(mockJunction);
      const { addThreadToProject } = await import("./supply-actions");

      const result = await addThreadToProject({
        projectId: "p1",
        threadId: "t1",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.projectThread.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          projectId: "p1",
          threadId: "t1",
          quantityRequired: 1,
          quantityAcquired: 0,
        }),
      });
    });

    it("saves the mark on a need typed into the add row", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.projectThread.create.mockResolvedValueOnce(createMockProjectThread());
      const { addThreadToProject } = await import("./supply-actions");

      await addThreadToProject({
        projectId: "p1",
        threadId: "t1",
        stitchCount: 20000,
        quantityRequired: 15,
        isNeedOverridden: true,
      });

      expect(mockPrisma.projectThread.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ quantityRequired: 15, isNeedOverridden: true }),
      });
    });

    it("rejects when project belongs to different user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { addThreadToProject } = await import("./supply-actions");

      const result = await addThreadToProject({
        projectId: "p1",
        threadId: "t1",
      });

      expect(result).toEqual({ success: false, error: "Project not found" });
      expect(mockPrisma.projectThread.create).not.toHaveBeenCalled();
    });

    it("rejects when project does not exist", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce(null);
      const { addThreadToProject } = await import("./supply-actions");

      const result = await addThreadToProject({
        projectId: "nonexistent",
        threadId: "t1",
      });

      expect(result).toEqual({ success: false, error: "Project not found" });
      expect(mockPrisma.projectThread.create).not.toHaveBeenCalled();
    });

    it("returns error for duplicate project+thread (P2002)", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.projectThread.create.mockRejectedValueOnce(p2002Error);
      const { addThreadToProject } = await import("./supply-actions");

      const result = await addThreadToProject({
        projectId: "p1",
        threadId: "t1",
      });

      assertFailure(result);
      expect(result.error).toBe("This thread is already linked to this project");
    });
  });

  describe("addBeadToProject", () => {
    it("creates junction record", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockJunction = createMockProjectBead({
        projectId: "p1",
        beadId: "b1",
      });
      mockPrisma.projectBead.create.mockResolvedValueOnce(mockJunction);
      const { addBeadToProject } = await import("./supply-actions");

      const result = await addBeadToProject({
        projectId: "p1",
        beadId: "b1",
      });

      expect(result.success).toBe(true);
    });

    it("rejects when project belongs to different user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { addBeadToProject } = await import("./supply-actions");

      const result = await addBeadToProject({
        projectId: "p1",
        beadId: "b1",
      });

      expect(result).toEqual({ success: false, error: "Project not found" });
      expect(mockPrisma.projectBead.create).not.toHaveBeenCalled();
    });

    it("returns error for duplicate (P2002)", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.projectBead.create.mockRejectedValueOnce(p2002Error);
      const { addBeadToProject } = await import("./supply-actions");

      const result = await addBeadToProject({
        projectId: "p1",
        beadId: "b1",
      });

      assertFailure(result);
      expect(result.error).toBe("This bead is already linked to this project");
    });
  });

  describe("addSpecialtyToProject", () => {
    it("creates junction record", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockJunction = createMockProjectSpecialty({
        projectId: "p1",
        specialtyItemId: "s1",
      });
      mockPrisma.projectSpecialty.create.mockResolvedValueOnce(mockJunction);
      const { addSpecialtyToProject } = await import("./supply-actions");

      const result = await addSpecialtyToProject({
        projectId: "p1",
        specialtyItemId: "s1",
      });

      expect(result.success).toBe(true);
    });

    it("rejects when project belongs to different user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { addSpecialtyToProject } = await import("./supply-actions");

      const result = await addSpecialtyToProject({
        projectId: "p1",
        specialtyItemId: "s1",
      });

      expect(result).toEqual({ success: false, error: "Project not found" });
      expect(mockPrisma.projectSpecialty.create).not.toHaveBeenCalled();
    });

    it("returns error for duplicate (P2002)", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const p2002Error = Object.assign(new Error("Unique constraint"), {
        code: "P2002",
      });
      mockPrisma.projectSpecialty.create.mockRejectedValueOnce(p2002Error);
      const { addSpecialtyToProject } = await import("./supply-actions");

      const result = await addSpecialtyToProject({
        projectId: "p1",
        specialtyItemId: "s1",
      });

      assertFailure(result);
      expect(result.error).toBe("This item is already linked to this project");
    });
  });

  describe("updateProjectSupplyQuantity", () => {
    it("updates thread junction record quantities", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      const updated = createMockProjectThread({
        id: "pt1",
        quantityRequired: 3,
        quantityAcquired: 2,
      });
      mockPrisma.projectThread.update.mockResolvedValueOnce(updated);
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("pt1", "thread", {
        quantityRequired: 3,
        quantityAcquired: 2,
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.projectThread.update).toHaveBeenCalledWith({
        where: { id: "pt1" },
        data: { quantityRequired: 3, quantityAcquired: 2 },
      });
    });

    it("writes all four of a thread line's fields", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      mockPrisma.projectThread.update.mockResolvedValueOnce(createMockProjectThread({ id: "pt1" }));
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("pt1", "thread", {
        quantityRequired: 3,
        quantityAcquired: 2,
        stitchCount: 1200,
        isNeedOverridden: true,
      });

      assertSuccess(result);
      expect(mockPrisma.projectThread.update).toHaveBeenCalledWith({
        where: { id: "pt1" },
        data: {
          quantityRequired: 3,
          quantityAcquired: 2,
          stitchCount: 1200,
          isNeedOverridden: true,
        },
      });
    });

    // The need may become the parts' to give, and another tab could be saving their stitches. The
    // embedded database has one connection, so only the order of calls can show the wait
    it.each([
      ["clears its stitch count", { stitchCount: 0, quantityRequired: 1 }],
      ["goes back to calculated", { isNeedOverridden: false, quantityRequired: 4 }],
    ])("holds the project before writing a thread that %s", async (_, change) => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
        projectId: "proj-1",
        project: { userId: "user-1" },
      });
      mockPrisma.projectThread.update.mockResolvedValueOnce(createMockProjectThread({ id: "pt1" }));
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      assertSuccess(await updateProjectSupplyQuantity("pt1", "thread", change));

      const [held] = mockPrisma.$queryRaw.mock.invocationCallOrder;
      const [written] = mockPrisma.projectThread.update.mock.invocationCallOrder;
      expect(held).toBeLessThan(written);
    });

    it("clears the typed mark on a thread when told to, in the same write as the need", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      mockPrisma.projectThread.update.mockResolvedValueOnce(createMockProjectThread({ id: "pt1" }));
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("pt1", "thread", {
        quantityRequired: 23,
        isNeedOverridden: false,
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.projectThread.update).toHaveBeenCalledWith({
        where: { id: "pt1" },
        data: { quantityRequired: 23, isNeedOverridden: false },
      });
    });

    it("updates bead junction record quantities", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      const updated = createMockProjectBead({ id: "pb1", quantityRequired: 5 });
      mockPrisma.projectBead.update.mockResolvedValueOnce(updated);
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("pb1", "bead", {
        quantityRequired: 5,
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.projectBead.update).toHaveBeenCalledWith({
        where: { id: "pb1" },
        data: { quantityRequired: 5 },
      });
    });

    it("updates specialty junction record quantities", async () => {
      mockPrisma.projectSpecialty.findUnique.mockResolvedValueOnce({
        project: { userId: "user-1" },
      });
      const updated = createMockProjectSpecialty({
        id: "ps1",
        quantityAcquired: 1,
      });
      mockPrisma.projectSpecialty.update.mockResolvedValueOnce(updated);
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("ps1", "specialty", {
        quantityAcquired: 1,
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.projectSpecialty.update).toHaveBeenCalledWith({
        where: { id: "ps1" },
        data: { quantityAcquired: 1 },
      });
    });

    it("rejects thread update when record belongs to different user", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
        project: { userId: "other-user" },
      });
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("pt1", "thread", {
        quantityRequired: 5,
      });

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectThread.update).not.toHaveBeenCalled();
    });

    it("rejects bead update when record belongs to different user", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValueOnce({
        project: { userId: "other-user" },
      });
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("pb1", "bead", {
        quantityRequired: 5,
      });

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectBead.update).not.toHaveBeenCalled();
    });

    it("rejects specialty update when record belongs to different user", async () => {
      mockPrisma.projectSpecialty.findUnique.mockResolvedValueOnce({
        project: { userId: "other-user" },
      });
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("ps1", "specialty", {
        quantityRequired: 5,
      });

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectSpecialty.update).not.toHaveBeenCalled();
    });

    it("saves a bead's need and have together", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      mockPrisma.projectBead.update.mockResolvedValueOnce(createMockProjectBead({ id: "pb1" }));
      const { updateProjectSupplyQuantity } = await import("./supply-actions");

      const result = await updateProjectSupplyQuantity("pb1", "bead", {
        quantityRequired: 3,
        quantityAcquired: 2,
      });

      assertSuccess(result);
      expect(mockPrisma.projectBead.update).toHaveBeenCalledWith({
        where: { id: "pb1" },
        data: { quantityRequired: 3, quantityAcquired: 2 },
      });
    });

    it.each([
      ["bead", "a stitch count", { stitchCount: 50 }],
      ["bead", "a typed mark", { quantityRequired: 3, isNeedOverridden: true }],
      ["specialty", "a stitch count", { stitchCount: 50 }],
      ["specialty", "a typed mark", { quantityRequired: 3, isNeedOverridden: true }],
    ] as const)("refuses %s line %s, which only a thread line can hold", async (type, _, input) => {
      const { updateProjectSupplyQuantity } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateProjectSupplyQuantity("line-1", type, input);

      expect(result).toEqual({
        success: false,
        error: "Only a thread line has a stitch count or a typed need.",
      });
      expect(mockPrisma.projectBead.update).not.toHaveBeenCalled();
      expect(mockPrisma.projectSpecialty.update).not.toHaveBeenCalled();
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });
  });

  describe("removeProjectThread", () => {
    it("deletes junction record and returns success", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      mockPrisma.projectThread.delete.mockResolvedValueOnce({});
      const { removeProjectThread } = await import("./supply-actions");

      const result = await removeProjectThread("pt1");

      expect(result.success).toBe(true);
      expect(mockPrisma.projectThread.delete).toHaveBeenCalledWith({
        where: { id: "pt1" },
      });
    });

    it("rejects when record belongs to different user", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
        project: { userId: "other-user" },
      });
      const { removeProjectThread } = await import("./supply-actions");

      const result = await removeProjectThread("pt1");

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectThread.delete).not.toHaveBeenCalled();
    });

    it("rejects when record does not exist", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce(null);
      const { removeProjectThread } = await import("./supply-actions");

      const result = await removeProjectThread("nonexistent");

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectThread.delete).not.toHaveBeenCalled();
    });
  });

  describe("removeProjectBead", () => {
    it("deletes junction record and returns success", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      mockPrisma.projectBead.delete.mockResolvedValueOnce({});
      const { removeProjectBead } = await import("./supply-actions");

      const result = await removeProjectBead("pb1");

      expect(result.success).toBe(true);
      expect(mockPrisma.projectBead.delete).toHaveBeenCalledWith({
        where: { id: "pb1" },
      });
    });

    it("rejects when record belongs to different user", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValueOnce({
        project: { userId: "other-user" },
      });
      const { removeProjectBead } = await import("./supply-actions");

      const result = await removeProjectBead("pb1");

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectBead.delete).not.toHaveBeenCalled();
    });

    it("rejects when record does not exist", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValueOnce(null);
      const { removeProjectBead } = await import("./supply-actions");

      const result = await removeProjectBead("nonexistent");

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectBead.delete).not.toHaveBeenCalled();
    });
  });

  describe("removeProjectSpecialty", () => {
    it("deletes junction record and returns success", async () => {
      mockPrisma.projectSpecialty.findUnique.mockResolvedValueOnce({
        project: { userId: "user-1" },
      });
      mockPrisma.projectSpecialty.delete.mockResolvedValueOnce({});
      const { removeProjectSpecialty } = await import("./supply-actions");

      const result = await removeProjectSpecialty("ps1");

      expect(result.success).toBe(true);
      expect(mockPrisma.projectSpecialty.delete).toHaveBeenCalledWith({
        where: { id: "ps1" },
      });
    });

    it("rejects when record belongs to different user", async () => {
      mockPrisma.projectSpecialty.findUnique.mockResolvedValueOnce({
        project: { userId: "other-user" },
      });
      const { removeProjectSpecialty } = await import("./supply-actions");

      const result = await removeProjectSpecialty("ps1");

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectSpecialty.delete).not.toHaveBeenCalled();
    });

    it("rejects when record does not exist", async () => {
      mockPrisma.projectSpecialty.findUnique.mockResolvedValueOnce(null);
      const { removeProjectSpecialty } = await import("./supply-actions");

      const result = await removeProjectSpecialty("nonexistent");

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(mockPrisma.projectSpecialty.delete).not.toHaveBeenCalled();
    });
  });

  describe("getProjectSupplies", () => {
    it("returns threads, beads, specialty grouped with brand details", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chart: { name: "My Pattern" },
      });
      const brand = createMockSupplyBrand();
      mockPrisma.projectThread.findMany.mockResolvedValueOnce([
        {
          ...createMockProjectThread(),
          thread: { ...createMockThread(), brand },
        },
      ]);
      mockPrisma.projectBead.findMany.mockResolvedValueOnce([
        {
          ...createMockProjectBead(),
          bead: { ...createMockBead(), brand },
        },
      ]);
      mockPrisma.projectSpecialty.findMany.mockResolvedValueOnce([
        {
          ...createMockProjectSpecialty(),
          specialtyItem: { ...createMockSpecialtyItem(), brand },
        },
      ]);

      const { getProjectSupplies } = await import("./supply-actions");

      const result = await getProjectSupplies("proj-1");

      expect(result.threads).toHaveLength(1);
      expect(result.beads).toHaveLength(1);
      expect(result.specialty).toHaveLength(1);
    });

    it("returns threads ordered by createdAt ascending (insertion order)", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chart: { name: "My Pattern" },
      });
      const brand = createMockSupplyBrand();
      // Threads returned in insertion order (createdAt ascending) from DB
      const thread1 = {
        ...createMockProjectThread({ id: "pt-1", createdAt: new Date("2026-01-01") }),
        thread: { ...createMockThread({ id: "t1", colorCode: "3761" }), brand },
      };
      const thread2 = {
        ...createMockProjectThread({ id: "pt-2", createdAt: new Date("2026-01-02") }),
        thread: { ...createMockThread({ id: "t2", colorCode: "334" }), brand },
      };
      const thread3 = {
        ...createMockProjectThread({ id: "pt-3", createdAt: new Date("2026-01-03") }),
        thread: { ...createMockThread({ id: "t3", colorCode: "500" }), brand },
      };
      mockPrisma.projectThread.findMany.mockResolvedValueOnce([thread1, thread2, thread3]);
      mockPrisma.projectBead.findMany.mockResolvedValueOnce([]);
      mockPrisma.projectSpecialty.findMany.mockResolvedValueOnce([]);

      const { getProjectSupplies } = await import("./supply-actions");

      const result = await getProjectSupplies("proj-1");

      expect(result.threads).toHaveLength(3);
      // Preserved insertion order (not re-sorted by colorCode)
      expect(result.threads[0].id).toBe("pt-1");
      expect(result.threads[1].id).toBe("pt-2");
      expect(result.threads[2].id).toBe("pt-3");

      // Verify DB query uses createdAt ascending ordering
      expect(mockPrisma.projectThread.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        }),
      );
    });

    it("settles supplies saved in the same moment by id, in every section", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chart: { name: "My Pattern" },
      });
      mockPrisma.projectThread.findMany.mockResolvedValueOnce([]);
      mockPrisma.projectBead.findMany.mockResolvedValueOnce([]);
      mockPrisma.projectSpecialty.findMany.mockResolvedValueOnce([]);

      const { getProjectSupplies } = await import("./supply-actions");
      await getProjectSupplies("proj-1");

      for (const table of [
        mockPrisma.projectThread,
        mockPrisma.projectBead,
        mockPrisma.projectSpecialty,
      ]) {
        expect(table.findMany).toHaveBeenCalledWith(
          expect.objectContaining({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
        );
      }
    });

    it("returns empty arrays when project not owned by user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { getProjectSupplies } = await import("./supply-actions");

      const result = await getProjectSupplies("proj-1");

      expect(result.threads).toHaveLength(0);
      expect(result.beads).toHaveLength(0);
      expect(result.specialty).toHaveLength(0);
      // Should NOT query junction tables when ownership fails
      expect(mockPrisma.projectThread.findMany).not.toHaveBeenCalled();
    });

    it("returns empty arrays when project does not exist", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce(null);
      const { getProjectSupplies } = await import("./supply-actions");

      const result = await getProjectSupplies("nonexistent");

      expect(result.threads).toHaveLength(0);
      expect(result.beads).toHaveLength(0);
      expect(result.specialty).toHaveLength(0);
    });
  });

  describe("createAndAddThread", () => {
    it("requires auth", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createAndAddThread } = await import("./supply-actions");
      await expect(
        createAndAddThread({
          projectId: "p1",
          name: "Custom Red",
          brandId: "brand-1",
          colorFamily: "RED",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("validates name with trim and min(1)", async () => {
      const { createAndAddThread } = await import("./supply-actions");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "   ",
        brandId: "brand-1",
        colorFamily: "RED",
      });

      assertFailure(result);
      expect(result.error).toBe("Name is required");
    });

    it("checks project ownership before creating", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { createAndAddThread } = await import("./supply-actions");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Custom Red",
        brandId: "brand-1",
        colorFamily: "RED",
      });

      assertFailure(result);
      expect(result.error).toBe("Project not found");
    });

    it("creates thread and links to project in a transaction", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockThread = createMockThread({ id: "new-thread" });
      const mockLink = createMockProjectThread({ id: "new-pt", threadId: "new-thread" });
      const linkCreate = vi.fn().mockResolvedValue(mockLink);
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) => {
        return cb({
          supplyBrand: { findFirst: vi.fn().mockResolvedValue(null) },
          threadLine: { findMany: vi.fn().mockResolvedValue([ONE_LINE]) },
          thread: { create: vi.fn().mockResolvedValue(mockThread) },
          projectThread: { create: linkCreate },
        });
      });

      const { createAndAddThread } = await import("./supply-actions");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Custom Red",
        brandId: "brand-1",
        colorCode: "CUS1",
        hexColor: "#FF0000",
        colorFamily: "RED",
      });

      assertSuccess(result);
      expect(linkCreate).toHaveBeenCalledTimes(1);
      expect(linkCreate).toHaveBeenCalledWith({
        data: {
          projectId: "p1",
          threadId: "new-thread",
          stitchCount: 0,
          quantityRequired: 1,
          quantityAcquired: 0,
        },
      });
    });

    it("returns success with the created record", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockThread = createMockThread({ id: "new-thread", colorName: "Custom Red" });
      const mockLink = createMockProjectThread({ id: "new-pt", threadId: "new-thread" });
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) => {
        return cb({
          supplyBrand: { findFirst: vi.fn().mockResolvedValue(null) },
          threadLine: { findMany: vi.fn().mockResolvedValue([ONE_LINE]) },
          thread: { create: vi.fn().mockResolvedValue(mockThread) },
          projectThread: { create: vi.fn().mockResolvedValue(mockLink) },
        });
      });

      const { createAndAddThread } = await import("./supply-actions");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Custom Red",
        brandId: "brand-1",
        colorFamily: "RED",
      });

      assertSuccess(result);
      expect(result.record).toBeDefined();
    });
  });

  describe("createAndAddBead", () => {
    it("requires auth", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createAndAddBead } = await import("./supply-actions");
      await expect(
        createAndAddBead({
          projectId: "p1",
          name: "Custom Bead",
          brandId: "brand-1",
          colorFamily: "BLUE",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("validates name with trim and min(1)", async () => {
      const { createAndAddBead } = await import("./supply-actions");

      const result = await createAndAddBead({
        projectId: "p1",
        name: "   ",
        brandId: "brand-1",
        colorFamily: "BLUE",
      });

      assertFailure(result);
      expect(result.error).toBe("Name is required");
    });

    it("checks project ownership before creating", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { createAndAddBead } = await import("./supply-actions");

      const result = await createAndAddBead({
        projectId: "p1",
        name: "Custom Bead",
        brandId: "brand-1",
        colorFamily: "BLUE",
      });

      assertFailure(result);
      expect(result.error).toBe("Project not found");
    });

    it("creates bead and links to project in a transaction", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockBead = createMockBead({ id: "new-bead" });
      const mockLink = createMockProjectBead({ id: "new-pb", beadId: "new-bead" });
      const linkCreate = vi.fn().mockResolvedValue(mockLink);
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) => {
        return cb({
          bead: { create: vi.fn().mockResolvedValue(mockBead) },
          projectBead: { create: linkCreate },
        });
      });

      const { createAndAddBead } = await import("./supply-actions");

      const result = await createAndAddBead({
        projectId: "p1",
        name: "Custom Bead",
        brandId: "brand-1",
        code: "CB01",
        colorFamily: "BLUE",
      });

      assertSuccess(result);
      expect(linkCreate).toHaveBeenCalledTimes(1);
      expect(linkCreate).toHaveBeenCalledWith({
        data: { projectId: "p1", beadId: "new-bead", quantityRequired: 1, quantityAcquired: 0 },
      });
    });

    it("returns success with the created record", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockBead = createMockBead({ id: "new-bead", colorName: "Custom Bead" });
      const mockLink = createMockProjectBead({ id: "new-pb", beadId: "new-bead" });
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) => {
        return cb({
          bead: { create: vi.fn().mockResolvedValue(mockBead) },
          projectBead: { create: vi.fn().mockResolvedValue(mockLink) },
        });
      });

      const { createAndAddBead } = await import("./supply-actions");

      const result = await createAndAddBead({
        projectId: "p1",
        name: "Custom Bead",
        brandId: "brand-1",
        colorFamily: "BLUE",
      });

      assertSuccess(result);
      expect(result.record).toBeDefined();
    });
  });

  describe("quick-add asks for a color family (Beth's ruling, 2026-08-17)", () => {
    it("createAndAddThread files the thread under the chosen family", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const threadCreate = vi.fn().mockResolvedValue(createMockThread({ id: "new-thread" }));
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) =>
        cb({
          supplyBrand: { findFirst: vi.fn().mockResolvedValue(null) },
          threadLine: { findMany: vi.fn().mockResolvedValue([ONE_LINE]) },
          thread: { create: threadCreate },
          projectThread: { create: vi.fn().mockResolvedValue(createMockProjectThread()) },
        }),
      );

      const { createAndAddThread } = await import("./supply-actions");
      const result = await createAndAddThread({
        projectId: "p1",
        name: "Christmas Red",
        brandId: "brand-1",
        colorFamily: "RED",
      });

      assertSuccess(result);
      expect(threadCreate).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ colorFamily: "RED" }) }),
      );
    });

    it("createAndAddBead files the bead under the chosen family, not NEUTRAL", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const beadCreate = vi.fn().mockResolvedValue(createMockBead({ id: "new-bead" }));
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) =>
        cb({
          bead: { create: beadCreate },
          projectBead: { create: vi.fn().mockResolvedValue(createMockProjectBead()) },
        }),
      );

      const { createAndAddBead } = await import("./supply-actions");
      const result = await createAndAddBead({
        projectId: "p1",
        name: "Sea Glass",
        brandId: "brand-1",
        colorFamily: "BLUE",
      });

      assertSuccess(result);
      expect(beadCreate).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ colorFamily: "BLUE" }) }),
      );
    });

    it("createAndAddThread rejects a payload with no color family", async () => {
      const { createAndAddThread } = await import("./supply-actions");
      const result = await createAndAddThread(
        unvalidatedPayload({
          projectId: "p1",
          name: "Christmas Red",
          brandId: "brand-1",
        }),
      );

      // Named error, not the ownership arm -- validation is what refused
      assertFailure(result);
      expect(result.error).toBe("Color family is required");
      expect(mockPrisma.project.findUnique).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it("createAndAddBead rejects a payload with no color family", async () => {
      const { createAndAddBead } = await import("./supply-actions");
      const result = await createAndAddBead(
        unvalidatedPayload({
          projectId: "p1",
          name: "Sea Glass",
          brandId: "brand-1",
        }),
      );

      assertFailure(result);
      expect(result.error).toBe("Color family is required");
      expect(mockPrisma.project.findUnique).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe("createAndAddSpecialty", () => {
    it("requires auth", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createAndAddSpecialty } = await import("./supply-actions");
      await expect(
        createAndAddSpecialty({ projectId: "p1", name: "Custom Item", brandId: "brand-1" }),
      ).rejects.toThrow("Unauthorized");
    });

    it("validates name with trim and min(1)", async () => {
      const { createAndAddSpecialty } = await import("./supply-actions");

      const result = await createAndAddSpecialty({
        projectId: "p1",
        name: "   ",
        brandId: "brand-1",
      });

      assertFailure(result);
      expect(result.error).toBe("Name is required");
    });

    it("checks project ownership before creating", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { createAndAddSpecialty } = await import("./supply-actions");

      const result = await createAndAddSpecialty({
        projectId: "p1",
        name: "Custom Item",
        brandId: "brand-1",
      });

      assertFailure(result);
      expect(result.error).toBe("Project not found");
    });

    it("creates specialty item and links to project in a transaction", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockItem = createMockSpecialtyItem({ id: "new-item" });
      const mockLink = createMockProjectSpecialty({ id: "new-ps", specialtyItemId: "new-item" });
      const linkCreate = vi.fn().mockResolvedValue(mockLink);
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) => {
        return cb({
          specialtyItem: { create: vi.fn().mockResolvedValue(mockItem) },
          projectSpecialty: { create: linkCreate },
        });
      });

      const { createAndAddSpecialty } = await import("./supply-actions");

      const result = await createAndAddSpecialty({
        projectId: "p1",
        name: "Custom Item",
        brandId: "brand-1",
        code: "CI01",
      });

      assertSuccess(result);
      expect(linkCreate).toHaveBeenCalledTimes(1);
      expect(linkCreate).toHaveBeenCalledWith({
        data: {
          projectId: "p1",
          specialtyItemId: "new-item",
          quantityRequired: 1,
          quantityAcquired: 0,
        },
      });
    });

    it("returns success with the created record", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      const mockItem = createMockSpecialtyItem({ id: "new-item", colorName: "Custom Item" });
      const mockLink = createMockProjectSpecialty({ id: "new-ps", specialtyItemId: "new-item" });
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) => {
        return cb({
          specialtyItem: { create: vi.fn().mockResolvedValue(mockItem) },
          projectSpecialty: { create: vi.fn().mockResolvedValue(mockLink) },
        });
      });

      const { createAndAddSpecialty } = await import("./supply-actions");

      const result = await createAndAddSpecialty({
        projectId: "p1",
        name: "Custom Item",
        brandId: "brand-1",
      });

      assertSuccess(result);
      expect(result.record).toBeDefined();
    });
  });

  describe("a quick-add refused for a code already taken", () => {
    const P2002 = () => Object.assign(new Error("Unique constraint"), { code: "P2002" });
    const NO_CODE_REFUSAL =
      "Danish Thread Co. already has a colour with no code. Give this one a code (any short label) so the two can be told apart.";

    beforeEach(() => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
    });

    it("createAndAddThread refuses a second code-less thread in a brand, naming the brand", async () => {
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "Danish Thread Co." });
      mockPrisma.$transaction.mockRejectedValueOnce(P2002());
      const { createAndAddThread } = await import("./supply-actions");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Soft Moss",
        brandId: "brand-dtc",
        colorFamily: "GREEN",
      });

      assertFailure(result);
      expect(result.error).toBe(NO_CODE_REFUSAL);
      expect(mockPrisma.supplyBrand.findUnique).toHaveBeenCalledWith({
        where: { id: "brand-dtc" },
        select: { name: true },
      });
    });

    it("createAndAddBead refuses a second code-less bead in a brand, naming the brand", async () => {
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "Danish Thread Co." });
      mockPrisma.$transaction.mockRejectedValueOnce(P2002());
      const { createAndAddBead } = await import("./supply-actions");

      const result = await createAndAddBead({
        projectId: "p1",
        name: "Seed Bead",
        brandId: "brand-dtc",
        colorFamily: "GREEN",
      });

      assertFailure(result);
      expect(result.error).toBe(NO_CODE_REFUSAL);
    });

    it("createAndAddSpecialty refuses a second code-less item in a brand, naming the brand", async () => {
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "Danish Thread Co." });
      mockPrisma.$transaction.mockRejectedValueOnce(P2002());
      const { createAndAddSpecialty } = await import("./supply-actions");

      const result = await createAndAddSpecialty({
        projectId: "p1",
        name: "Ribbon",
        brandId: "brand-dtc",
      });

      assertFailure(result);
      expect(result.error).toBe(NO_CODE_REFUSAL);
    });

    it("createAndAddThread with a typed code already taken says the code is taken", async () => {
      mockPrisma.$transaction.mockRejectedValueOnce(P2002());
      const { createAndAddThread } = await import("./supply-actions");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Black",
        colorCode: "310",
        brandId: "brand-1",
        colorFamily: "BLACK",
      });

      assertFailure(result);
      expect(result.error).toBe("A thread with that code already exists for this brand");
    });

    it("createAndAddBead with a typed code already taken says the code is taken", async () => {
      mockPrisma.$transaction.mockRejectedValueOnce(P2002());
      const { createAndAddBead } = await import("./supply-actions");

      const result = await createAndAddBead({
        projectId: "p1",
        name: "Gold",
        code: "00557",
        brandId: "brand-1",
        colorFamily: "YELLOW",
      });

      assertFailure(result);
      expect(result.error).toBe("A bead with that code already exists for this brand");
    });

    it("createAndAddSpecialty with a typed code already taken says the code is taken", async () => {
      mockPrisma.$transaction.mockRejectedValueOnce(P2002());
      const { createAndAddSpecialty } = await import("./supply-actions");

      const result = await createAndAddSpecialty({
        projectId: "p1",
        name: "Gold Braid",
        code: "002",
        brandId: "brand-1",
      });

      assertFailure(result);
      expect(result.error).toBe("A specialty item with that code already exists for this brand");
    });

    it("createAndAddThread on the default brand names the Custom (Thread) brand it resolved", async () => {
      mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) =>
        cb({
          supplyBrand: {
            upsert: vi.fn().mockResolvedValue({ id: "brand-custom" }),
            findFirst: vi.fn().mockResolvedValue(null),
          },
          threadLine: { findMany: vi.fn().mockResolvedValue([ONE_LINE]) },
          thread: { create: vi.fn().mockRejectedValue(P2002()) },
          projectThread: { create: vi.fn() },
        }),
      );
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "Custom (Thread)" });
      const { createAndAddThread } = await import("./supply-actions");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Soft Moss",
        brandId: "default",
        colorFamily: "GREEN",
      });

      assertFailure(result);
      expect(result.error).toBe(
        "Custom (Thread) already has a colour with no code. Give this one a code (any short label) so the two can be told apart.",
      );
      expect(mockPrisma.supplyBrand.findUnique).toHaveBeenCalledWith({
        where: { id: "brand-custom" },
        select: { name: true },
      });
    });
  });

  describe("resolveDefaultBrandId (via public API)", () => {
    it("createThread with brandId='default' upserts Custom (Thread) brand", async () => {
      mockPrisma.supplyBrand.upsert.mockResolvedValueOnce({
        id: "brand-custom",
        name: "Custom (Thread)",
        supplyType: "THREAD",
      });
      mockPrisma.thread.create.mockResolvedValueOnce(createMockThread({ brandId: "brand-custom" }));
      const { createThread } = await import("./supply-actions");

      await createThread({
        brandId: "default",
        colorCode: "123",
        colorName: "Test Thread",
        hexColor: "#FF0000",
        colorFamily: "RED",
      });

      expect(mockPrisma.supplyBrand.upsert).toHaveBeenCalledWith({
        where: { name: "Custom (Thread)" },
        create: { name: "Custom (Thread)", supplyType: "THREAD" },
        update: {},
      });
      expect(mockPrisma.thread.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ brandId: "brand-custom" }),
      });
    });

    it("createThread with specific brandId skips upsert", async () => {
      mockPrisma.thread.create.mockResolvedValueOnce(
        createMockThread({ brandId: "brand-specific" }),
      );
      const { createThread } = await import("./supply-actions");

      await createThread({
        brandId: "brand-specific",
        colorCode: "456",
        colorName: "Specific Thread",
        hexColor: "#00FF00",
        colorFamily: "GREEN",
      });

      expect(mockPrisma.supplyBrand.upsert).not.toHaveBeenCalled();
      expect(mockPrisma.thread.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ brandId: "brand-specific" }),
      });
    });

    it("createBead with brandId='default' upserts Custom (Bead) brand", async () => {
      mockPrisma.supplyBrand.upsert.mockResolvedValueOnce({
        id: "brand-bead",
        name: "Custom (Bead)",
        supplyType: "BEAD",
      });
      mockPrisma.bead.create.mockResolvedValueOnce(createMockBead({ brandId: "brand-bead" }));
      const { createBead } = await import("./supply-actions");

      await createBead({
        brandId: "default",
        productCode: "789",
        colorName: "Test Bead",
        hexColor: "#0000FF",
        colorFamily: "BLUE",
      });

      expect(mockPrisma.supplyBrand.upsert).toHaveBeenCalledWith({
        where: { name: "Custom (Bead)" },
        create: { name: "Custom (Bead)", supplyType: "BEAD" },
        update: {},
      });
    });
  });

  describe("thread lines", () => {
    const threadInput = {
      brandId: "brand-1",
      colorCode: "002",
      colorName: "Gold",
      hexColor: "#FFD700",
      colorFamily: "YELLOW" as const,
    };

    describe("createThread", () => {
      it("writes the discontinued mark and the note a new thread is given", async () => {
        mockPrisma.threadLine.findMany.mockResolvedValueOnce([
          { ...DMC_LINE, brand: { name: "DMC" } },
        ]);
        mockPrisma.thread.create.mockResolvedValueOnce(createMockThread({ discontinued: true }));
        const { createThread } = await import("./supply-actions");

        const result = await createThread({
          ...threadInput,
          discontinued: true,
          substituteNote: "Usual swap: 3813",
        });

        assertSuccess(result);
        expect(mockPrisma.thread.create).toHaveBeenCalledWith({
          data: expect.objectContaining({ discontinued: true, substituteNote: "Usual swap: 3813" }),
        });
      });

      it("creates the brand's one blank line, length unknown, when it has none, and files the thread on it", async () => {
        mockPrisma.threadLine.findMany.mockResolvedValueOnce([]);
        mockPrisma.threadLine.upsert.mockResolvedValueOnce({
          id: "line-new",
          skeinLengthMm: null,
          strandStructure: null,
          cutLengthInches: null,
        });
        mockPrisma.thread.create.mockResolvedValueOnce(createMockThread({ lineId: "line-new" }));
        const { createThread } = await import("./supply-actions");

        const result = await createThread(threadInput);

        assertSuccess(result);
        expect(mockPrisma.threadLine.upsert).toHaveBeenCalledWith(
          expect.objectContaining({
            create: {
              brandId: "brand-1",
              name: "",
              skeinLengthMm: null,
              strandStructure: null,
              cutLengthInches: null,
            },
          }),
        );
        expect(mockPrisma.thread.create).toHaveBeenCalledWith({
          data: expect.objectContaining({ brandId: "brand-1", lineId: "line-new" }),
        });
        expect(result.thread.line).toEqual(
          expect.objectContaining({
            skeinLengthMm: null,
            strandStructure: null,
            cutLengthInches: null,
          }),
        );
      });

      it("creates the blank line by upsert on its brand and blank name, so two at once cannot collide", async () => {
        mockPrisma.threadLine.findMany.mockResolvedValueOnce([]);
        mockPrisma.threadLine.upsert.mockResolvedValueOnce({
          id: "line-new",
          skeinLengthMm: null,
          strandStructure: null,
          cutLengthInches: null,
        });
        mockPrisma.thread.create.mockResolvedValueOnce(createMockThread({ lineId: "line-new" }));
        const { createThread } = await import("./supply-actions");

        const result = await createThread(threadInput);

        assertSuccess(result);
        expect(mockPrisma.threadLine.upsert).toHaveBeenCalledWith({
          where: { brandId_name: { brandId: "brand-1", name: "" } },
          create: {
            brandId: "brand-1",
            name: "",
            skeinLengthMm: null,
            strandStructure: null,
            cutLengthInches: null,
          },
          update: {},
          select: {
            id: true,
            name: true,
            skeinLengthMm: true,
            strandStructure: true,
            cutLengthInches: true,
          },
        });
        expect(mockPrisma.threadLine.create).not.toHaveBeenCalled();
        expect(mockPrisma.thread.create).toHaveBeenCalledWith({
          data: expect.objectContaining({ lineId: "line-new" }),
        });
      });

      it("files the thread on the brand's only line, creating none", async () => {
        mockPrisma.thread.create.mockResolvedValueOnce(createMockThread());
        const { createThread } = await import("./supply-actions");

        const result = await createThread(threadInput);

        assertSuccess(result);
        expect(mockPrisma.threadLine.findMany).toHaveBeenCalledWith(
          expect.objectContaining({ where: { brandId: "brand-1" } }),
        );
        expect(mockPrisma.threadLine.upsert).not.toHaveBeenCalled();
        expect(mockPrisma.thread.create).toHaveBeenCalledWith({
          data: expect.objectContaining({ lineId: "line-1" }),
        });
        expect(result.thread.line).toEqual(
          expect.objectContaining({
            skeinLengthMm: 8000,
            strandStructure: "SIX_STRAND",
            cutLengthInches: 24,
          }),
        );
      });

      it("refuses a brand with several lines, naming it, and creates nothing", async () => {
        mockPrisma.threadLine.findMany.mockResolvedValueOnce(KREINIK_LINES);
        const { createThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await createThread(threadInput);

        expect(result).toEqual({ success: false, error: SEVERAL_LINES_REFUSAL });
        expect(mockPrisma.thread.create).not.toHaveBeenCalled();
        expect(mockPrisma.threadLine.upsert).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("files the thread on the line chosen, in a brand with several", async () => {
        mockPrisma.threadLine.findFirst.mockResolvedValueOnce(KREINIK_BRAID_4);
        mockPrisma.thread.create.mockResolvedValueOnce(createMockThread({ lineId: "line-4" }));
        const { createThread } = await import("./supply-actions");

        const result = await createThread({
          ...threadInput,
          brandId: "brand-kreinik",
          lineId: "line-4",
        });

        assertSuccess(result);
        expect(mockPrisma.threadLine.findFirst).toHaveBeenCalledWith(
          expect.objectContaining({ where: { id: "line-4", brandId: "brand-kreinik" } }),
        );
        expect(mockPrisma.thread.create).toHaveBeenCalledWith({
          data: expect.objectContaining({ brandId: "brand-kreinik", lineId: "line-4" }),
        });
        expect(result.thread.line).toEqual(KREINIK_BRAID_4);
      });

      it("refuses a line that is not one of the brand's own, and creates nothing", async () => {
        mockPrisma.threadLine.findFirst.mockResolvedValueOnce(null);
        const { createThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await createThread({
          ...threadInput,
          brandId: "brand-kreinik",
          lineId: "line-of-dmc",
        });

        expect(result).toEqual({ success: false, error: OTHER_BRANDS_LINE_REFUSAL });
        expect(mockPrisma.thread.create).not.toHaveBeenCalled();
        expect(mockPrisma.threadLine.upsert).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("createThread refuses a brand of another type, naming it, and creates nothing", async () => {
        mockPrisma.supplyBrand.findFirst.mockResolvedValueOnce({ name: "Mill Hill" });
        const { createThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await createThread({ ...threadInput, brandId: "brand-millhill" });

        expect(result).toEqual({ success: false, error: NOT_A_THREAD_BRAND_REFUSAL });
        expect(mockPrisma.supplyBrand.findFirst).toHaveBeenCalledWith({
          where: { id: "brand-millhill", supplyType: { not: "THREAD" } },
          select: { name: true },
        });
        expect(mockPrisma.thread.create).not.toHaveBeenCalled();
        expect(mockPrisma.threadLine.upsert).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("treats a blank line as none chosen, so a brand with several still refuses", async () => {
        mockPrisma.threadLine.findMany.mockResolvedValueOnce(KREINIK_LINES);
        const { createThread } = await import("./supply-actions");

        const result = await createThread({ ...threadInput, brandId: "brand-kreinik", lineId: "" });

        expect(result).toEqual({ success: false, error: SEVERAL_LINES_REFUSAL });
        expect(mockPrisma.threadLine.findFirst).not.toHaveBeenCalled();
        expect(mockPrisma.thread.create).not.toHaveBeenCalled();
      });
    });

    describe("createAndAddThread", () => {
      it("createAndAddThread refuses a brand of another type, and creates nothing", async () => {
        mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
        mockPrisma.supplyBrand.findFirst.mockResolvedValueOnce({ name: "Mill Hill" });
        const { createAndAddThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await createAndAddThread({
          projectId: "p1",
          name: "Gold",
          brandId: "brand-millhill",
          colorFamily: "YELLOW",
        });

        expect(result).toEqual({ success: false, error: NOT_A_THREAD_BRAND_REFUSAL });
        expect(mockPrisma.thread.create).not.toHaveBeenCalled();
        expect(mockPrisma.projectThread.create).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("lands a quick-added thread on Custom (Thread)'s one line, creating it if missing", async () => {
        mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
        mockPrisma.supplyBrand.upsert.mockResolvedValueOnce({
          id: "brand-custom",
          name: "Custom (Thread)",
          supplyType: "THREAD",
        });
        mockPrisma.threadLine.findMany.mockResolvedValueOnce([]);
        mockPrisma.threadLine.upsert.mockResolvedValueOnce({
          id: "line-custom",
          skeinLengthMm: null,
          strandStructure: null,
          cutLengthInches: null,
        });
        mockPrisma.thread.create.mockResolvedValueOnce(
          createMockThread({ id: "t-new", brandId: "brand-custom", lineId: "line-custom" }),
        );
        mockPrisma.projectThread.create.mockResolvedValueOnce(createMockProjectThread());
        const { createAndAddThread } = await import("./supply-actions");

        const result = await createAndAddThread({
          projectId: "p1",
          name: "Very Dark Lavender",
          brandId: "default",
          colorFamily: "PURPLE",
        });

        assertSuccess(result);
        expect(mockPrisma.threadLine.findMany).toHaveBeenCalledWith(
          expect.objectContaining({ where: { brandId: "brand-custom" } }),
        );
        expect(mockPrisma.thread.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ brandId: "brand-custom", lineId: "line-custom" }),
          }),
        );
        expect(result.record.thread.line).toEqual(
          expect.objectContaining({
            skeinLengthMm: null,
            strandStructure: null,
            cutLengthInches: null,
          }),
        );
      });

      it("refuses a brand with several lines and links nothing to the project", async () => {
        mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
        mockPrisma.threadLine.findMany.mockResolvedValueOnce(KREINIK_LINES);
        const { createAndAddThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await createAndAddThread({
          projectId: "p1",
          name: "Gold",
          brandId: "brand-kreinik",
          colorFamily: "YELLOW",
        });

        expect(result).toEqual({ success: false, error: SEVERAL_LINES_REFUSAL });
        expect(mockPrisma.thread.create).not.toHaveBeenCalled();
        expect(mockPrisma.projectThread.create).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("files a quick-added thread on the brand and line chosen, and links it to the project", async () => {
        mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
        mockPrisma.threadLine.findFirst.mockResolvedValueOnce(KREINIK_BRAID_4);
        mockPrisma.thread.create.mockResolvedValueOnce(
          createMockThread({ id: "t-new", brandId: "brand-kreinik", lineId: "line-4" }),
        );
        mockPrisma.projectThread.create.mockResolvedValueOnce(createMockProjectThread());
        const { createAndAddThread } = await import("./supply-actions");

        const result = await createAndAddThread({
          projectId: "p1",
          name: "Gold",
          brandId: "brand-kreinik",
          lineId: "line-4",
          colorFamily: "YELLOW",
        });

        assertSuccess(result);
        expect(mockPrisma.supplyBrand.upsert).not.toHaveBeenCalled();
        expect(mockPrisma.threadLine.findFirst).toHaveBeenCalledWith(
          expect.objectContaining({ where: { id: "line-4", brandId: "brand-kreinik" } }),
        );
        expect(mockPrisma.thread.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ brandId: "brand-kreinik", lineId: "line-4" }),
          }),
        );
        expect(mockPrisma.projectThread.create).toHaveBeenCalledWith({
          data: expect.objectContaining({ projectId: "p1", threadId: "t-new" }),
        });
        expect(result.record.thread.line).toEqual(KREINIK_BRAID_4);
      });

      it("refuses a quick-added thread on another brand's line and links nothing", async () => {
        mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
        mockPrisma.threadLine.findFirst.mockResolvedValueOnce(null);
        const { createAndAddThread } = await import("./supply-actions");

        const result = await createAndAddThread({
          projectId: "p1",
          name: "Gold",
          brandId: "brand-kreinik",
          lineId: "line-of-dmc",
          colorFamily: "YELLOW",
        });

        expect(result).toEqual({ success: false, error: OTHER_BRANDS_LINE_REFUSAL });
        expect(mockPrisma.thread.create).not.toHaveBeenCalled();
        expect(mockPrisma.projectThread.create).not.toHaveBeenCalled();
      });
    });

    describe("updateThread", () => {
      it("moves the thread to a line of its new brand when the brand changes", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({
          brandId: "brand-old",
          line: DMC_LINE,
        });
        mockPrisma.threadLine.findMany.mockResolvedValueOnce([
          { ...ONE_LINE, id: "line-anchor", brand: { name: "Anchor" } },
        ]);
        mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", { ...threadInput, brandId: "brand-anchor" });

        assertSuccess(result);
        expect(mockPrisma.threadLine.findMany).toHaveBeenCalledWith(
          expect.objectContaining({ where: { brandId: "brand-anchor" } }),
        );
        expect(mockPrisma.thread.update).toHaveBeenCalledWith({
          where: { id: "t1" },
          data: expect.objectContaining({ brandId: "brand-anchor", lineId: "line-anchor" }),
        });
      });

      it("keeps the thread's line when its brand is unchanged", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({ brandId: "brand-1" });
        mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", threadInput);

        assertSuccess(result);
        expect(mockPrisma.threadLine.findMany).not.toHaveBeenCalled();
        expect(mockPrisma.thread.update).toHaveBeenCalledWith({
          where: { id: "t1" },
          data: expect.not.objectContaining({ lineId: expect.anything() }),
        });
      });

      it("refuses a move to a brand with several lines and leaves the thread as it was", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({ brandId: "brand-1" });
        mockPrisma.threadLine.findMany.mockResolvedValueOnce(KREINIK_LINES);
        const { updateThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await updateThread("t1", { ...threadInput, brandId: "brand-kreinik" });

        expect(result).toEqual({ success: false, error: SEVERAL_LINES_REFUSAL });
        expect(mockPrisma.thread.update).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("updateThread refuses a move to a brand of another type and leaves the thread as it was", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({ brandId: "brand-1" });
        mockPrisma.supplyBrand.findFirst.mockResolvedValueOnce({ name: "Mill Hill" });
        const { updateThread } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await updateThread("t1", { ...threadInput, brandId: "brand-millhill" });

        expect(result).toEqual({ success: false, error: NOT_A_THREAD_BRAND_REFUSAL });
        expect(mockPrisma.thread.update).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("moves a thread to the line chosen when its new brand has several", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({
          brandId: "brand-1",
          line: { id: "line-1", ...DMC_LINE },
        });
        mockPrisma.threadLine.findFirst.mockResolvedValueOnce(KREINIK_BRAID_4);
        mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", {
          ...threadInput,
          brandId: "brand-kreinik",
          lineId: "line-4",
        });

        assertSuccess(result);
        expect(mockPrisma.thread.update).toHaveBeenCalledWith({
          where: { id: "t1" },
          data: expect.objectContaining({ brandId: "brand-kreinik", lineId: "line-4" }),
        });
      });

      it("moves a thread between two lines of its own brand", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({
          brandId: "brand-kreinik",
          line: KREINIK_LINES[0],
        });
        mockPrisma.threadLine.findFirst.mockResolvedValueOnce(KREINIK_BRAID_4);
        mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", {
          ...threadInput,
          brandId: "brand-kreinik",
          lineId: "line-4",
        });

        assertSuccess(result);
        expect(mockPrisma.threadLine.findFirst).toHaveBeenCalledWith(
          expect.objectContaining({ where: { id: "line-4", brandId: "brand-kreinik" } }),
        );
        expect(mockPrisma.thread.update).toHaveBeenCalledWith({
          where: { id: "t1" },
          data: expect.objectContaining({ lineId: "line-4" }),
        });
      });

      it("keeps the thread's line, looking nothing up, when the line sent is the one it is on", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({
          brandId: "brand-kreinik",
          line: KREINIK_LINES[1],
        });
        mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", {
          ...threadInput,
          brandId: "brand-kreinik",
          lineId: "line-4",
        });

        assertSuccess(result);
        expect(mockPrisma.threadLine.findFirst).not.toHaveBeenCalled();
        expect(mockPrisma.thread.update).toHaveBeenCalledWith({
          where: { id: "t1" },
          data: expect.not.objectContaining({ lineId: expect.anything() }),
        });
        expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
      });

      it("refuses a move to another brand's line and leaves the thread as it was", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({
          brandId: "brand-kreinik",
          line: KREINIK_LINES[0],
        });
        mockPrisma.threadLine.findFirst.mockResolvedValueOnce(null);
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", {
          ...threadInput,
          brandId: "brand-kreinik",
          lineId: "line-of-dmc",
        });

        expect(result).toEqual({ success: false, error: OTHER_BRANDS_LINE_REFUSAL });
        expect(mockPrisma.thread.update).not.toHaveBeenCalled();
      });

      it("refuses a move to another line for a colour from its maker's list", async () => {
        mockPrisma.thread.findUnique.mockResolvedValueOnce({
          brandId: "brand-kreinik",
          colorCode: "002",
          fromCatalogue: true,
          line: KREINIK_LINES[0],
        });
        const { updateThread } = await import("./supply-actions");

        const result = await updateThread("t1", {
          ...threadInput,
          brandId: "brand-kreinik",
          lineId: "line-4",
        });

        expect(result).toEqual({
          success: false,
          error: "This colour's line comes from its maker's list, so it can't be changed here",
        });
        expect(mockPrisma.thread.update).not.toHaveBeenCalled();
      });

      describe("the needs saved against the thread", () => {
        const movingTo = (line: {
          skeinLengthMm: number | null;
          strandStructure: string | null;
          cutLengthInches: number | null;
        }) => {
          mockPrisma.thread.findUnique.mockResolvedValueOnce({
            brandId: "brand-dmc",
            line: DMC_LINE,
          });
          mockPrisma.threadLine.findMany.mockResolvedValueOnce([
            { id: "line-new", ...line, brand: { name: "New" } },
          ]);
          mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
        };

        it.each([
          [
            "a different skein length",
            { skeinLengthMm: 4572, strandStructure: "SIX_STRAND", cutLengthInches: 24 },
          ],
          [
            "a different strand structure",
            { skeinLengthMm: 8000, strandStructure: "USED_WHOLE", cutLengthInches: 24 },
          ],
          [
            "a different cut",
            { skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 15 },
          ],
          [
            "no known length, structure or cut",
            { skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
          ],
        ])(
          "makes only its calculated needs unknown when it moves to a line with %s",
          async (_label, line) => {
            movingTo(line);
            const { updateThread } = await import("./supply-actions");

            const result = await updateThread("t1", { ...threadInput, brandId: "brand-new" });

            assertSuccess(result);
            expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
              where: { threadId: "t1", isNeedOverridden: false, ...HAS_STITCHES },
              data: { quantityRequired: null },
            });
          },
        );

        it("leaves its needs alone when it moves to a line of the same length, structure and cut", async () => {
          movingTo({ skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 24 });
          const { updateThread } = await import("./supply-actions");

          const result = await updateThread("t1", { ...threadInput, brandId: "brand-anchor" });

          assertSuccess(result);
          expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
        });

        it("refreshes the project pages and the shopping list when the move makes needs unknown", async () => {
          movingTo({ skeinLengthMm: null, strandStructure: null, cutLengthInches: null });
          const { updateThread } = await import("./supply-actions");
          const { revalidatePath } = await import("next/cache");

          const result = await updateThread("t1", { ...threadInput, brandId: "brand-new" });

          assertSuccess(result);
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/shopping");
        });

        it("refreshes only the catalogue when the move leaves every need as it was", async () => {
          movingTo({ skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 24 });
          const { updateThread } = await import("./supply-actions");
          const { revalidatePath } = await import("next/cache");

          const result = await updateThread("t1", { ...threadInput, brandId: "brand-anchor" });

          assertSuccess(result);
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/supplies");
          expect(vi.mocked(revalidatePath)).not.toHaveBeenCalledWith("/charts");
          expect(vi.mocked(revalidatePath)).not.toHaveBeenCalledWith("/shopping");
        });

        it("makes only its calculated needs unknown when it moves to another line of its own brand", async () => {
          mockPrisma.thread.findUnique.mockResolvedValueOnce({
            brandId: "brand-kreinik",
            line: KREINIK_LINES[0],
          });
          mockPrisma.threadLine.findFirst.mockResolvedValueOnce(KREINIK_BRAID_4);
          mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
          const { updateThread } = await import("./supply-actions");
          const { revalidatePath } = await import("next/cache");

          const result = await updateThread("t1", {
            ...threadInput,
            brandId: "brand-kreinik",
            lineId: "line-4",
          });

          assertSuccess(result);
          expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
            where: { threadId: "t1", isNeedOverridden: false, ...HAS_STITCHES },
            data: { quantityRequired: null },
          });
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");
        });

        it("refreshes the project pages when it moves to another line of its brand with the same figures", async () => {
          const twin = { ...KREINIK_BRAID_4, id: "line-4b", name: "Very Fine #4 Braid (spool)" };
          mockPrisma.thread.findUnique.mockResolvedValueOnce({
            brandId: "brand-kreinik",
            line: KREINIK_LINES[1],
          });
          mockPrisma.threadLine.findFirst.mockResolvedValueOnce(twin);
          mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
          const { updateThread } = await import("./supply-actions");
          const { revalidatePath } = await import("next/cache");

          const result = await updateThread("t1", {
            ...threadInput,
            brandId: "brand-kreinik",
            lineId: "line-4b",
          });

          assertSuccess(result);
          expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/shopping");
        });

        it("leaves its needs alone when its line is left out and its brand is unchanged", async () => {
          mockPrisma.thread.findUnique.mockResolvedValueOnce({
            brandId: "brand-kreinik",
            line: KREINIK_LINES[0],
          });
          mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
          const { updateThread } = await import("./supply-actions");

          const result = await updateThread("t1", { ...threadInput, brandId: "brand-kreinik" });

          assertSuccess(result);
          expect(mockPrisma.threadLine.findFirst).not.toHaveBeenCalled();
          expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
        });

        it("leaves its needs alone when its brand is unchanged", async () => {
          mockPrisma.thread.findUnique.mockResolvedValueOnce({
            brandId: "brand-1",
            line: DMC_LINE,
          });
          mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
          const { updateThread } = await import("./supply-actions");

          const result = await updateThread("t1", threadInput);

          assertSuccess(result);
          expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
        });
      });

      describe("the discontinued mark", () => {
        const savedAs = (mark: { discontinued: boolean; substituteNote: string | null }) => {
          mockPrisma.thread.findUnique.mockResolvedValueOnce({
            brandId: "brand-1",
            line: DMC_LINE,
            ...mark,
          });
          mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1", ...mark }));
        };

        it("ticks the mark and saves the note", async () => {
          savedAs({ discontinued: false, substituteNote: null });
          const { updateThread } = await import("./supply-actions");

          const result = await updateThread("t1", {
            ...threadInput,
            discontinued: true,
            substituteNote: "Usual swap: 3837 or 208",
          });

          assertSuccess(result);
          expect(mockPrisma.thread.update).toHaveBeenCalledWith({
            where: { id: "t1" },
            data: expect.objectContaining({
              discontinued: true,
              substituteNote: "Usual swap: 3837 or 208",
            }),
          });
        });

        it("unticks the mark and keeps the note it was sent", async () => {
          savedAs({ discontinued: true, substituteNote: "Usual swap: 732" });
          const { updateThread } = await import("./supply-actions");

          const result = await updateThread("t1", {
            ...threadInput,
            discontinued: false,
            substituteNote: "Usual swap: 732",
          });

          assertSuccess(result);
          expect(mockPrisma.thread.update).toHaveBeenCalledWith({
            where: { id: "t1" },
            data: expect.objectContaining({
              discontinued: false,
              substituteNote: "Usual swap: 732",
            }),
          });
        });

        it("leaves the mark and the note as saved when an edit sends neither", async () => {
          savedAs({ discontinued: true, substituteNote: "Usual swap: 732" });
          const { updateThread } = await import("./supply-actions");

          const result = await updateThread("t1", threadInput);

          assertSuccess(result);
          const { data } = mockPrisma.thread.update.mock.calls[0][0];
          expect(data).not.toHaveProperty("discontinued");
          expect(data).not.toHaveProperty("substituteNote");
        });

        it.each([
          [
            "the mark is ticked",
            { discontinued: false, substituteNote: null },
            { discontinued: true, substituteNote: null },
          ],
          [
            "the mark is unticked",
            { discontinued: true, substituteNote: null },
            { discontinued: false, substituteNote: null },
          ],
          [
            "the note changes",
            { discontinued: true, substituteNote: "Usual swap: 776" },
            { discontinued: true, substituteNote: "Usual swap: 3326" },
          ],
        ])(
          "refreshes the project pages and the shopping list when %s",
          async (_label, saved, sent) => {
            savedAs(saved);
            const { updateThread } = await import("./supply-actions");
            const { revalidatePath } = await import("next/cache");

            const result = await updateThread("t1", { ...threadInput, ...sent });

            assertSuccess(result);
            expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");
            expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/shopping");
          },
        );

        it("refreshes only the catalogue when the mark and the note are sent unchanged", async () => {
          savedAs({ discontinued: true, substituteNote: "Usual swap: 732" });
          const { updateThread } = await import("./supply-actions");
          const { revalidatePath } = await import("next/cache");

          const result = await updateThread("t1", {
            ...threadInput,
            discontinued: true,
            substituteNote: "Usual swap: 732",
          });

          assertSuccess(result);
          expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/supplies");
          expect(vi.mocked(revalidatePath)).not.toHaveBeenCalledWith("/charts");
          expect(vi.mocked(revalidatePath)).not.toHaveBeenCalledWith("/shopping");
        });

        it("leaves a no-colour thread no-colour when it is ticked", async () => {
          savedAs({ discontinued: false, substituteNote: null });
          const { updateThread } = await import("./supply-actions");

          const result = await updateThread("t1", {
            ...threadInput,
            hexColor: "",
            colorFamily: "",
            discontinued: true,
            substituteNote: "",
          });

          assertSuccess(result);
          expect(mockPrisma.thread.update).toHaveBeenCalledWith({
            where: { id: "t1" },
            data: expect.objectContaining({
              hexColor: null,
              colorFamily: null,
              discontinued: true,
              substituteNote: null,
            }),
          });
        });
      });
    });

    describe("createSupplyBrand", () => {
      it("gives a new thread brand its one blank line, length unknown, in the same write", async () => {
        mockPrisma.supplyBrand.create.mockResolvedValueOnce(
          createMockSupplyBrand({ name: "Weeks Dye Works" }),
        );
        const { createSupplyBrand } = await import("./supply-actions");

        const result = await createSupplyBrand({ name: "Weeks Dye Works", supplyType: "THREAD" });

        assertSuccess(result);
        expect(mockPrisma.supplyBrand.create).toHaveBeenCalledWith({
          data: expect.objectContaining({
            name: "Weeks Dye Works",
            supplyType: "THREAD",
            threadLines: {
              create: { skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
            },
          }),
        });
      });

      it("gives a bead brand no thread line", async () => {
        mockPrisma.supplyBrand.create.mockResolvedValueOnce(
          createMockSupplyBrand({ name: "Mill Hill", supplyType: "BEAD" }),
        );
        const { createSupplyBrand } = await import("./supply-actions");

        await createSupplyBrand({ name: "Mill Hill", supplyType: "BEAD" });

        expect(mockPrisma.supplyBrand.create).toHaveBeenCalledWith({
          data: expect.not.objectContaining({ threadLines: expect.anything() }),
        });
      });
    });

    describe("an unknown need", () => {
      it("addThreadToProject saves a thread's need as unknown (null)", async () => {
        mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
        mockPrisma.projectThread.create.mockResolvedValueOnce(
          createMockProjectThread({ quantityRequired: null }),
        );
        const { addThreadToProject } = await import("./supply-actions");

        const result = await addThreadToProject({
          projectId: "p1",
          threadId: "t1",
          stitchCount: 5000,
          quantityRequired: null,
        });

        assertSuccess(result);
        expect(mockPrisma.projectThread.create).toHaveBeenCalledWith({
          data: expect.objectContaining({ stitchCount: 5000, quantityRequired: null }),
        });
      });

      it("updateProjectSupplyQuantity accepts an unknown need for a thread", async () => {
        mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
          project: { userId: "user-1" },
          thread: {
            line: { skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
          },
        });
        mockPrisma.projectThread.update.mockResolvedValueOnce(createMockProjectThread());
        const { updateProjectSupplyQuantity } = await import("./supply-actions");

        const result = await updateProjectSupplyQuantity("pt1", "thread", {
          stitchCount: 5000,
          quantityRequired: null,
        });

        assertSuccess(result);
        expect(mockPrisma.projectThread.update).toHaveBeenCalledWith({
          where: { id: "pt1" },
          data: { stitchCount: 5000, quantityRequired: null },
        });
      });

      it.each([
        ["no length", { skeinLengthMm: null, strandStructure: "SIX_STRAND", cutLengthInches: 24 }],
        [
          "no strand structure",
          { skeinLengthMm: 8000, strandStructure: null, cutLengthInches: 24 },
        ],
        ["no cut", { skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: null }],
      ])(
        "updateProjectSupplyQuantity accepts an unknown need for a thread whose line has %s",
        async (_label, line) => {
          mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
            project: { userId: "user-1" },
            thread: { line },
          });
          mockPrisma.projectThread.update.mockResolvedValueOnce(createMockProjectThread());
          const { updateProjectSupplyQuantity } = await import("./supply-actions");

          const result = await updateProjectSupplyQuantity("pt1", "thread", {
            stitchCount: 5000,
            quantityRequired: null,
          });

          assertSuccess(result);
          expect(mockPrisma.projectThread.update).toHaveBeenCalled();
        },
      );

      it("updateProjectSupplyQuantity refuses an unknown need for a thread whose line has a length, strands and a cut", async () => {
        mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
          project: { userId: "user-1" },
          thread: { line: DMC_LINE },
        });
        const { updateProjectSupplyQuantity } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await updateProjectSupplyQuantity("pt1", "thread", {
          stitchCount: 5000,
          quantityRequired: null,
        });

        expect(result).toEqual({
          success: false,
          error:
            "This thread's line now has a length, strands and a cut, so its need can be worked out. Reload the page, then enter the stitch count again.",
        });
        expect(mockPrisma.projectThread.update).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });

      it("updateProjectSupplyQuantity reads the thread's line in the same lookup as the ownership check", async () => {
        mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
          project: { userId: "user-1" },
          thread: { line: DMC_LINE },
        });
        mockPrisma.projectThread.update.mockResolvedValueOnce(createMockProjectThread());
        const { updateProjectSupplyQuantity } = await import("./supply-actions");

        const result = await updateProjectSupplyQuantity("pt1", "thread", { quantityRequired: 4 });

        assertSuccess(result);
        expect(mockPrisma.projectThread.findUnique).toHaveBeenCalledTimes(1);
        expect(mockPrisma.projectThread.findUnique).toHaveBeenCalledWith({
          where: { id: "pt1" },
          select: {
            projectId: true,
            project: { select: { userId: true, groupId: true } },
            thread: {
              select: {
                line: {
                  select: { skeinLengthMm: true, strandStructure: true, cutLengthInches: true },
                },
              },
            },
          },
        });
      });

      it("updateProjectSupplyQuantity refuses an unknown need for a bead or specialty item", async () => {
        const { updateProjectSupplyQuantity } = await import("./supply-actions");
        const { revalidateTag } = await import("next/cache");

        const bead = await updateProjectSupplyQuantity("pb1", "bead", { quantityRequired: null });
        const specialty = await updateProjectSupplyQuantity("ps1", "specialty", {
          quantityRequired: null,
        });

        expect(bead).toEqual({
          success: false,
          error: "Only a thread's need can be unknown — enter how many you need.",
        });
        expect(specialty).toEqual(bead);
        expect(mockPrisma.projectBead.update).not.toHaveBeenCalled();
        expect(mockPrisma.projectSpecialty.update).not.toHaveBeenCalled();
        expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      });
    });
  });

  describe("cache invalidation", () => {
    const thread = { colorCode: "310", colorName: "Black", hexColor: "#000000" };
    const bead = { productCode: "00123", colorName: "Red", hexColor: "#FF0000" };
    const specialty = { productCode: "K001", colorName: "Gold Braid", hexColor: "#FFD700" };

    it("createThread calls revalidateTag('stats') after successful creation", async () => {
      mockPrisma.thread.create.mockResolvedValueOnce(createMockThread());
      const { createThread } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createThread({ brandId: "brand-1", ...thread, colorFamily: "BLACK" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("updateThread calls revalidateTag('stats') after successful update", async () => {
      mockPrisma.thread.update.mockResolvedValueOnce(createMockThread({ id: "t1" }));
      const { updateThread } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateThread("t1", {
        brandId: "brand-1",
        ...thread,
        colorFamily: "BLACK",
      });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("deleteThread calls revalidateTag('stats') after successful deletion", async () => {
      mockPrisma.thread.delete.mockResolvedValueOnce({});
      const { deleteThread } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await deleteThread("t1");

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("createBead calls revalidateTag('stats') after successful creation", async () => {
      mockPrisma.bead.create.mockResolvedValueOnce(createMockBead());
      const { createBead } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createBead({ brandId: "brand-1", ...bead, colorFamily: "RED" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("updateBead calls revalidateTag('stats') after successful update", async () => {
      mockPrisma.bead.update.mockResolvedValueOnce(createMockBead({ id: "b1" }));
      const { updateBead } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateBead("b1", { brandId: "brand-1", ...bead, colorFamily: "RED" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("deleteBead calls revalidateTag('stats') after successful deletion", async () => {
      mockPrisma.bead.delete.mockResolvedValueOnce({});
      const { deleteBead } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await deleteBead("b1");

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("createSpecialtyItem calls revalidateTag('stats') after successful creation", async () => {
      mockPrisma.specialtyItem.create.mockResolvedValueOnce(createMockSpecialtyItem());
      const { createSpecialtyItem } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createSpecialtyItem({ brandId: "brand-1", ...specialty });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("updateSpecialtyItem calls revalidateTag('stats') after successful update", async () => {
      mockPrisma.specialtyItem.update.mockResolvedValueOnce(createMockSpecialtyItem({ id: "s1" }));
      const { updateSpecialtyItem } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateSpecialtyItem("s1", { brandId: "brand-1", ...specialty });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("deleteSpecialtyItem calls revalidateTag('stats') after successful deletion", async () => {
      mockPrisma.specialtyItem.delete.mockResolvedValueOnce({});
      const { deleteSpecialtyItem } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await deleteSpecialtyItem("s1");

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("createSupplyBrand calls revalidateTag('stats') after successful creation", async () => {
      mockPrisma.supplyBrand.create.mockResolvedValueOnce(createMockSupplyBrand());
      const { createSupplyBrand } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createSupplyBrand({ name: "DMC", supplyType: "THREAD" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("updateSupplyBrand calls revalidateTag('stats') after successful update", async () => {
      mockPrisma.supplyBrand.update.mockResolvedValueOnce(createMockSupplyBrand({ id: "sb1" }));
      const { updateSupplyBrand } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateSupplyBrand("sb1", { name: "DMC", supplyType: "THREAD" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("deleteSupplyBrand calls revalidateTag('stats') after successful deletion", async () => {
      mockPrisma.supplyBrand.delete.mockResolvedValueOnce({});
      const { deleteSupplyBrand } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await deleteSupplyBrand("sb1");

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("addThreadToProject calls revalidateTag('stats') after successful link", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.projectThread.create.mockResolvedValueOnce(
        createMockProjectThread({ projectId: "p1", threadId: "t1" }),
      );
      const { addThreadToProject } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await addThreadToProject({ projectId: "p1", threadId: "t1" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("addBeadToProject calls revalidateTag('stats') after successful link", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.projectBead.create.mockResolvedValueOnce(
        createMockProjectBead({ projectId: "p1", beadId: "b1" }),
      );
      const { addBeadToProject } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await addBeadToProject({ projectId: "p1", beadId: "b1" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("addSpecialtyToProject calls revalidateTag('stats') after successful link", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.projectSpecialty.create.mockResolvedValueOnce(
        createMockProjectSpecialty({ projectId: "p1", specialtyItemId: "s1" }),
      );
      const { addSpecialtyToProject } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await addSpecialtyToProject({ projectId: "p1", specialtyItemId: "s1" });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("updateProjectSupplyQuantity calls revalidateTag('stats') after successful update", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
        project: { userId: "user-1" },
      });
      mockPrisma.projectThread.update.mockResolvedValueOnce(createMockProjectThread({ id: "pt1" }));
      const { updateProjectSupplyQuantity } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateProjectSupplyQuantity("pt1", "thread", { quantityAcquired: 2 });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("removeProjectThread calls revalidateTag('stats') after successful removal", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
        project: { userId: "user-1" },
      });
      mockPrisma.projectThread.delete.mockResolvedValueOnce({});
      const { removeProjectThread } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await removeProjectThread("pt1");

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("removeProjectBead calls revalidateTag('stats') after successful removal", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValueOnce({ project: { userId: "user-1" } });
      mockPrisma.projectBead.delete.mockResolvedValueOnce({});
      const { removeProjectBead } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await removeProjectBead("pb1");

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("removeProjectSpecialty calls revalidateTag('stats') after successful removal", async () => {
      mockPrisma.projectSpecialty.findUnique.mockResolvedValueOnce({
        project: { userId: "user-1" },
      });
      mockPrisma.projectSpecialty.delete.mockResolvedValueOnce({});
      const { removeProjectSpecialty } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await removeProjectSpecialty("ps1");

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("createAndAddThread calls revalidateTag('stats') after successful creation", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.$transaction.mockImplementationOnce(
        async (fn: (tx: unknown) => Promise<unknown>) => {
          mockPrisma.thread.create.mockResolvedValueOnce(createMockThread({ id: "t1" }));
          mockPrisma.projectThread.create.mockResolvedValueOnce(
            createMockProjectThread({ id: "pt1" }),
          );
          return fn(mockPrisma);
        },
      );
      const { createAndAddThread } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Custom Blue",
        brandId: "brand-1",
        colorFamily: "BLUE",
      });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("createAndAddBead calls revalidateTag('stats') after successful creation", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.$transaction.mockImplementationOnce(
        async (fn: (tx: unknown) => Promise<unknown>) => {
          mockPrisma.bead.create.mockResolvedValueOnce(createMockBead({ id: "b1" }));
          mockPrisma.projectBead.create.mockResolvedValueOnce(createMockProjectBead({ id: "pb1" }));
          return fn(mockPrisma);
        },
      );
      const { createAndAddBead } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createAndAddBead({
        projectId: "p1",
        name: "Custom Bead",
        brandId: "brand-1",
        colorFamily: "GREEN",
      });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("createAndAddSpecialty calls revalidateTag('stats') after successful creation", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.$transaction.mockImplementationOnce(
        async (fn: (tx: unknown) => Promise<unknown>) => {
          mockPrisma.specialtyItem.create.mockResolvedValueOnce(
            createMockSpecialtyItem({ id: "s1" }),
          );
          mockPrisma.projectSpecialty.create.mockResolvedValueOnce(
            createMockProjectSpecialty({ id: "ps1" }),
          );
          return fn(mockPrisma);
        },
      );
      const { createAndAddSpecialty } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createAndAddSpecialty({
        projectId: "p1",
        name: "Custom Braid",
        brandId: "brand-1",
      });

      assertSuccess(result);
      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("createAndAddThread does not invalidate when a second code-less thread is refused", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.supplyBrand.findUnique.mockResolvedValueOnce({ name: "DMC" });
      mockPrisma.$transaction.mockRejectedValueOnce(
        Object.assign(new Error("Unique constraint"), { code: "P2002" }),
      );
      const { createAndAddThread } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await createAndAddThread({
        projectId: "p1",
        name: "Custom Blue",
        brandId: "brand-1",
        colorFamily: "BLUE",
      });

      assertFailure(result);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });

    it("addThreadToProject does not invalidate when the project is not owned", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "someone-else" });
      const { addThreadToProject } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await addThreadToProject({ projectId: "p1", threadId: "t1" });

      assertFailure(result);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });

    it("removeProjectThread does not invalidate when the supply is not owned", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
        project: { userId: "someone-else" },
      });
      const { removeProjectThread } = await import("./supply-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await removeProjectThread("pt1");

      assertFailure(result);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });
  });
});
