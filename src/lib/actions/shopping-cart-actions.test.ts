import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMockPrisma, assertFailure, NO_PARTS } from "@/__tests__/mocks";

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

describe("shopping-cart-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Test", email: "test@test.com" },
    });
  });

  describe("getShoppingCartData", () => {
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getShoppingCartData } = await import("./shopping-cart-actions");
      await expect(getShoppingCartData()).rejects.toThrow("Unauthorized");
    });

    it("returns projects with status NOT IN (FINISHED, FFO) that have supply entries", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "IN_PROGRESS",
          ...NO_PARTS,
          chart: {
            name: "Active Chart",
            stitchesWide: 200,
            stitchesHigh: 300,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [
            {
              stitchCount: 0,
              isNeedOverridden: false,
              parts: [],
              id: "pt-1",
              threadId: "t1",
              quantityRequired: 3,
              quantityAcquired: 1,
              thread: {
                colorCode: "310",
                colorName: "Black",
                hexColor: "#000000",
                brand: { name: "DMC" },
                line: { name: "" },
              },
            },
          ],
          projectBeads: [],
          projectSpecialty: [],
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.projects).toHaveLength(1);
      expect(result.projects[0].projectName).toBe("Active Chart");

      // Verify the prisma query excludes FINISHED and FFO
      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: "user-1",
            status: { notIn: ["FINISHED", "FFO"] },
          }),
        }),
      );
    });

    it("reads projects in an order that marking one cannot change", async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      await getShoppingCartData();

      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
      );
    });

    it("carries the kit-up-first mark only while something is left to buy", async () => {
      const line = {
        id: "pt-1",
        threadId: "t1",
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        quantityRequired: 3,
        quantityAcquired: 3,
        thread: {
          colorCode: "310",
          colorName: "Black",
          hexColor: "#000000",
          brand: { name: "DMC" },
          line: { name: "" },
        },
      };
      const project = {
        userId: "user-1",
        status: "IN_PROGRESS",
        kitUpFirst: true,
        ...NO_PARTS,
        chart: { name: "A Chart", isFormalKit: false, stitchesWide: 10, stitchesHigh: 10 },
        projectThreads: [line],
        projectBeads: [],
        projectSpecialty: [],
        fabric: { name: "Aida" },
      };
      mockPrisma.project.findMany.mockResolvedValue([
        { ...project, id: "kitted" },
        { ...project, id: "short", projectThreads: [{ ...line, quantityAcquired: 2 }] },
        { ...project, id: "no-fabric", fabric: null },
        { ...project, id: "unmarked", kitUpFirst: false, fabric: null },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const { projects } = await getShoppingCartData();

      expect(projects.map((p) => [p.projectId, p.canKitUpFirst, p.kitUpFirst])).toEqual([
        ["kitted", false, false],
        ["short", true, true],
        ["no-fabric", true, true],
        ["unmarked", true, false],
      ]);
    });

    it("reads each chart's size, and whether its fabric is in hand", async () => {
      const project = {
        userId: "user-1",
        status: "KITTING",
        projectThreads: [],
        projectBeads: [],
        projectSpecialty: [],
      };
      const chart = {
        name: "A Chart",
        isFormalKit: false,
        stitchCount: 12500,
        stitchesWide: 0,
        stitchesHigh: 0,
        coverThumbnailUrl: null,
        designer: null,
      };
      mockPrisma.project.findMany.mockResolvedValue([
        { ...project, id: "no-fabric", chartId: "c1", chart, fabric: null },
        { ...project, id: "has-fabric", chartId: "c2", chart, fabric: { name: "Aida" } },
        {
          ...project,
          id: "kit",
          chartId: "c3",
          ...NO_PARTS,
          chart: { ...chart, isFormalKit: true },
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const { projects } = await getShoppingCartData();

      expect(projects[0]).toMatchObject({
        total: { count: 12500, approximate: false, soFar: false },
      });
      expect(projects.map((p) => [p.projectId, p.hasFabric])).toEqual([
        ["no-fabric", false],
        ["has-fabric", true],
        ["kit", true],
      ]);
      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            chart: { select: expect.objectContaining({ stitchCount: true }) },
          }),
        }),
      );
    });

    it("KIT-008: a formal kit needs no fabric and no threads, and still needs its listed beads", async () => {
      const project = {
        userId: "user-1",
        status: "KITTING",
        projectThreads: [
          {
            stitchCount: 0,
            isNeedOverridden: false,
            parts: [],
            id: "pt-1",
            threadId: "t1",
            quantityRequired: 3,
            quantityAcquired: 0,
            thread: {
              colorCode: "310",
              colorName: "Black",
              hexColor: "#000000",
              brand: { name: "DMC" },
              line: { name: "" },
            },
          },
        ],
        projectBeads: [
          {
            id: "pb-1",
            beadId: "b1",
            quantityRequired: 1,
            quantityAcquired: 0,
            bead: {
              productCode: "00123",
              colorName: "Red",
              hexColor: "#FF0000",
              brand: { name: "Mill Hill" },
            },
          },
        ],
        projectSpecialty: [],
        fabric: null,
      };
      const chart = {
        stitchesWide: 100,
        stitchesHigh: 100,
        coverThumbnailUrl: null,
        designer: null,
      };
      mockPrisma.project.findMany.mockResolvedValue([
        {
          ...project,
          id: "kit",
          chartId: "c1",
          ...NO_PARTS,
          chart: { ...chart, name: "Boxed Kit", isFormalKit: true },
        },
        {
          ...project,
          id: "not-kit",
          chartId: "c2",
          ...NO_PARTS,
          chart: { ...chart, name: "Pattern Only", isFormalKit: false },
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      const args = mockPrisma.project.findMany.mock.calls[0][0];
      expect(args.include.chart.select.isFormalKit).toBe(true);

      expect(result.projects[0]).toMatchObject({
        projectId: "kit",
        threadCount: 0,
        beadCount: 1,
        fabricNeeded: false,
      });
      expect(result.projects[1]).toMatchObject({
        projectId: "not-kit",
        threadCount: 1,
        beadCount: 1,
        fabricNeeded: true,
      });
      expect(result.threads.map((t) => t.projectId)).toEqual(["not-kit"]);
      expect(result.fabrics.map((f) => f.projectId)).toEqual(["not-kit"]);
      expect(result.beads.map((b) => b.projectId)).toEqual(["kit", "not-kit"]);
    });

    it("includes correct threadCount, beadCount, specialtyCount per project", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "KITTING",
          ...NO_PARTS,
          chart: {
            name: "Multi Supply Chart",
            stitchesWide: 100,
            stitchesHigh: 100,
            coverThumbnailUrl: null,
            designer: { name: "Designer A" },
          },
          projectThreads: [
            {
              stitchCount: 0,
              isNeedOverridden: false,
              parts: [],
              id: "pt-1",
              threadId: "t1",
              quantityRequired: 2,
              quantityAcquired: 0,
              thread: {
                colorCode: "310",
                colorName: "Black",
                hexColor: "#000000",
                brand: { name: "DMC" },
                line: { name: "" },
              },
            },
            {
              stitchCount: 0,
              isNeedOverridden: false,
              parts: [],
              id: "pt-2",
              threadId: "t2",
              quantityRequired: 1,
              quantityAcquired: 0,
              thread: {
                colorCode: "321",
                colorName: "Red",
                hexColor: "#FF0000",
                brand: { name: "DMC" },
                line: { name: "" },
              },
            },
          ],
          projectBeads: [
            {
              id: "pb-1",
              beadId: "b1",
              quantityRequired: 1,
              quantityAcquired: 0,
              bead: {
                productCode: "00123",
                colorName: "Red",
                hexColor: "#FF0000",
                brand: { name: "Mill Hill" },
              },
            },
          ],
          projectSpecialty: [
            {
              id: "ps-1",
              specialtyItemId: "s1",
              quantityRequired: 1,
              quantityAcquired: 0,
              specialtyItem: {
                productCode: "K001",
                colorName: "Gold Braid",
                hexColor: "#FFD700",
                brand: { name: "Kreinik" },
              },
            },
            {
              id: "ps-2",
              specialtyItemId: "s2",
              quantityRequired: 2,
              quantityAcquired: 1,
              specialtyItem: {
                productCode: "K002",
                colorName: "Silver Braid",
                hexColor: "#C0C0C0",
                brand: { name: "Kreinik" },
              },
            },
          ],
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.projects[0].threadCount).toBe(2);
      expect(result.projects[0].beadCount).toBe(1);
      expect(result.projects[0].specialtyCount).toBe(2);
    });

    it("maps thread junction records to ShoppingSupplyNeed with correct fields", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "IN_PROGRESS",
          ...NO_PARTS,
          chart: {
            name: "Thread Chart",
            stitchesWide: 100,
            stitchesHigh: 100,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [
            {
              stitchCount: 0,
              isNeedOverridden: false,
              parts: [],
              id: "pt-1",
              threadId: "t1",
              quantityRequired: 3,
              quantityAcquired: 1,
              thread: {
                colorCode: "310",
                colorName: "Black",
                hexColor: "#000000",
                brand: { name: "DMC" },
                line: { name: "" },
              },
            },
          ],
          projectBeads: [],
          projectSpecialty: [],
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.threads).toHaveLength(1);
      expect(result.threads[0]).toEqual({
        junctionId: "pt-1",
        supplyId: "t1",
        brandName: "DMC",
        lineName: null,
        code: "310",
        colorName: "Black",
        hexColor: "#000000",
        quantityRequired: 3,
        quantityAcquired: 1,
        soFar: null,
        unit: "skeins",
        projectId: "p1",
        projectName: "Thread Chart",
      });
    });

    it("passes a thread line's unknown need through as null, never as a number", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "KITTING",
          ...NO_PARTS,
          chart: {
            name: "Unknown Chart",
            stitchesWide: 100,
            stitchesHigh: 100,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [
            {
              stitchCount: 0,
              isNeedOverridden: false,
              parts: [],
              id: "pt-u",
              threadId: "t-u",
              quantityRequired: null,
              quantityAcquired: 0,
              thread: {
                colorCode: "001",
                colorName: "Silver",
                hexColor: "#c0c0c0",
                brand: { name: "Kreinik" },
                line: { name: "" },
              },
            },
          ],
          projectBeads: [],
          projectSpecialty: [],
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.threads[0].quantityRequired).toBeNull();
    });

    it("maps bead junction records to ShoppingSupplyNeed", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "UNSTARTED",
          ...NO_PARTS,
          chart: {
            name: "Bead Chart",
            stitchesWide: 0,
            stitchesHigh: 0,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [],
          projectBeads: [
            {
              id: "pb-1",
              beadId: "b1",
              quantityRequired: 2,
              quantityAcquired: 0,
              bead: {
                productCode: "00123",
                colorName: "Red",
                hexColor: "#FF0000",
                brand: { name: "Mill Hill" },
              },
            },
          ],
          projectSpecialty: [],
          fabric: { name: "White Aida" },
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.beads).toHaveLength(1);
      expect(result.beads[0]).toEqual({
        junctionId: "pb-1",
        supplyId: "b1",
        brandName: "Mill Hill",
        lineName: null,
        code: "00123",
        colorName: "Red",
        hexColor: "#FF0000",
        quantityRequired: 2,
        quantityAcquired: 0,
        unit: "packs",
        projectId: "p1",
        projectName: "Bead Chart",
      });
    });

    it("names a several-line brand's line on a thread, and a bead's own line", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "KITTING",
          ...NO_PARTS,
          chart: {
            name: "Line Chart",
            stitchesWide: 0,
            stitchesHigh: 0,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [
            {
              stitchCount: 0,
              isNeedOverridden: false,
              parts: [],
              id: "pt-k",
              threadId: "t-k",
              quantityRequired: 1,
              quantityAcquired: 0,
              thread: {
                colorCode: "002",
                colorName: "Gold",
                hexColor: "#C9A43A",
                brand: { name: "Kreinik" },
                line: { name: "Very Fine #4 Braid" },
              },
            },
          ],
          projectBeads: [
            {
              id: "pb-g",
              beadId: "b-g",
              quantityRequired: 1,
              quantityAcquired: 0,
              bead: {
                productCode: "00557",
                colorName: "Gold",
                hexColor: "#C9A43A",
                brand: { name: "Mill Hill" },
                line: "Glass Seed",
              },
            },
          ],
          projectSpecialty: [],
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.threads[0].lineName).toBe("Very Fine #4 Braid");
      expect(result.beads[0].lineName).toBe("Glass Seed");
    });

    it("carries a thread's and a bead's discontinued mark and note, and leaves a specialty item without one", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "KITTING",
          ...NO_PARTS,
          chart: {
            name: "Lavender Chart",
            stitchesWide: 0,
            stitchesHigh: 0,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [
            {
              stitchCount: 0,
              isNeedOverridden: false,
              parts: [],
              id: "pt-3887",
              threadId: "t-3887",
              quantityRequired: 2,
              quantityAcquired: 0,
              thread: {
                colorCode: "3887",
                colorName: "Ultra Light Lavender",
                hexColor: "#C8C8F0",
                discontinued: true,
                substituteNote: "Usual swap: 3837 or 208",
                brand: { name: "DMC" },
                line: { name: "" },
              },
            },
          ],
          projectBeads: [
            {
              id: "pb-1",
              beadId: "b1",
              quantityRequired: 1,
              quantityAcquired: 0,
              bead: {
                productCode: "02044",
                colorName: "Allspice",
                hexColor: null,
                discontinued: true,
                substituteNote: "Try 02038",
                brand: { name: "Mill Hill" },
                line: null,
              },
            },
          ],
          projectSpecialty: [
            {
              id: "ps-1",
              specialtyItemId: "s1",
              quantityRequired: 1,
              quantityAcquired: 0,
              specialtyItem: {
                productCode: "001",
                colorName: "Silver",
                hexColor: null,
                brand: { name: "Kreinik" },
              },
            },
          ],
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.threads[0]).toMatchObject({
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
        quantityRequired: 2,
      });
      expect(result.beads[0]).toMatchObject({
        discontinued: true,
        substituteNote: "Try 02038",
        quantityRequired: 1,
      });
      expect(result.specialty[0]).not.toHaveProperty("discontinued");
    });

    it("maps specialty junction records to ShoppingSupplyNeed", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "KITTED",
          ...NO_PARTS,
          chart: {
            name: "Specialty Chart",
            stitchesWide: 50,
            stitchesHigh: 50,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [],
          projectBeads: [],
          projectSpecialty: [
            {
              id: "ps-1",
              specialtyItemId: "s1",
              quantityRequired: 1,
              quantityAcquired: 0,
              specialtyItem: {
                productCode: "K001",
                colorName: "Gold Braid",
                hexColor: "#FFD700",
                brand: { name: "Kreinik" },
              },
            },
          ],
          fabric: { name: "Evenweave" },
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      expect(result.specialty).toHaveLength(1);
      expect(result.specialty[0]).toEqual({
        junctionId: "ps-1",
        supplyId: "s1",
        brandName: "Kreinik",
        lineName: null,
        code: "K001",
        colorName: "Gold Braid",
        hexColor: "#FFD700",
        quantityRequired: 1,
        quantityAcquired: 0,
        unit: "packs",
        projectId: "p1",
        projectName: "Specialty Chart",
      });
    });

    it("includes projects where hasFabric=false and chart has dimensions in fabrics array", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          chartId: "c1",
          userId: "user-1",
          status: "UNSTARTED",
          ...NO_PARTS,
          chart: {
            name: "Needs Fabric",
            stitchesWide: 200,
            stitchesHigh: 300,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [],
          projectBeads: [],
          projectSpecialty: [],
          fabric: null,
        },
        {
          id: "p2",
          chartId: "c2",
          userId: "user-1",
          status: "KITTING",
          ...NO_PARTS,
          chart: {
            name: "Has Fabric",
            stitchesWide: 100,
            stitchesHigh: 100,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [],
          projectBeads: [],
          projectSpecialty: [],
          fabric: { name: "White Aida" },
        },
        {
          id: "p3",
          chartId: "c3",
          userId: "user-1",
          status: "UNSTARTED",
          ...NO_PARTS,
          chart: {
            name: "No Dimensions",
            stitchesWide: 0,
            stitchesHigh: 0,
            coverThumbnailUrl: null,
            designer: null,
          },
          projectThreads: [],
          projectBeads: [],
          projectSpecialty: [],
          fabric: null,
        },
      ]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      const result = await getShoppingCartData();

      // Only p1 needs fabric (no fabric, has dimensions)
      expect(result.fabrics).toHaveLength(1);
      expect(result.fabrics[0]).toEqual({
        projectId: "p1",
        projectName: "Needs Fabric",
        stitchesWide: 200,
        stitchesHigh: 300,
        hasFabric: false,
        fabricName: null,
      });
    });

    it("all queries filter by userId from requireAuth()", async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);

      const { getShoppingCartData } = await import("./shopping-cart-actions");
      await getShoppingCartData();

      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: "user-1",
          }),
        }),
      );
    });
  });

  describe("getShoppingList", () => {
    it("rejects unauthenticated calls, and reads nothing", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getShoppingList } = await import("./shopping-cart-actions");
      await expect(getShoppingList()).rejects.toThrow("Unauthorized");
      expect(mockPrisma.project.findMany).not.toHaveBeenCalled();
    });
  });

  describe("updateSupplyAcquired", () => {
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      await expect(updateSupplyAcquired("thread", "junction-1", 1)).rejects.toThrow("Unauthorized");
    });

    it("rejects when junction record not found", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValue(null);

      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "nonexistent", 1);

      expect(result).toEqual({ success: false, error: "Record not found" });
    });

    it("rejects when project.userId does not match authenticated user (IDOR protection)", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValue({
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        id: "junction-1",
        projectId: "project-1",
        quantityRequired: 3,
        quantityAcquired: 0,
        project: { userId: "other-user", partsExpected: null, _count: { parts: 0 } },
      });

      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "junction-1", 2);

      expect(result).toEqual({ success: false, error: "Unauthorized" });
      expect(mockPrisma.projectThread.update).not.toHaveBeenCalled();
    });

    it("rejects negative quantity (Zod validation error)", async () => {
      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "junction-1", -1);

      assertFailure(result);
      expect(result.error).toBe("Number must be greater than or equal to 0");
    });

    it("rejects non-integer quantity (Zod validation error)", async () => {
      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "junction-1", 1.5);

      assertFailure(result);
      expect(result.error).toBe("Quantity must be a whole number.");
    });

    it("updates quantityAcquired for thread type and revalidates /shopping path", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValue({
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        id: "junction-1",
        projectId: "project-1",
        quantityRequired: 3,
        quantityAcquired: 0,
        project: { userId: "user-1", partsExpected: null, _count: { parts: 0 } },
      });
      mockPrisma.projectThread.update.mockResolvedValue({});

      const { revalidatePath } = await import("next/cache");
      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "junction-1", 2);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.projectThread.update).toHaveBeenCalledWith({
        where: { id: "junction-1" },
        data: { quantityAcquired: 2 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/shopping");
    });

    it("clamps a known need's acquired quantity at what it requires", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValue({
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        id: "junction-1",
        projectId: "project-1",
        quantityRequired: 3,
        quantityAcquired: 0,
        project: { userId: "user-1", partsExpected: null, _count: { parts: 0 } },
      });
      mockPrisma.projectThread.update.mockResolvedValue({});

      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "junction-1", 5);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.projectThread.update).toHaveBeenCalledWith({
        where: { id: "junction-1" },
        data: { quantityAcquired: 3 },
      });
    });

    it("accepts any quantity of 0 or more on a thread line whose need is unknown", async () => {
      // No need to clamp to: Math.min(7, null) would silently store 0.
      mockPrisma.projectThread.findUnique.mockResolvedValue({
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        id: "junction-u",
        projectId: "project-1",
        quantityRequired: null,
        quantityAcquired: 0,
        project: { userId: "user-1", partsExpected: null, _count: { parts: 0 } },
      });
      mockPrisma.projectThread.update.mockResolvedValue({});

      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "junction-u", 7);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.projectThread.update).toHaveBeenCalledWith({
        where: { id: "junction-u" },
        data: { quantityAcquired: 7 },
      });
    });

    it("still refuses a negative quantity on a thread line whose need is unknown", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValue({
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        id: "junction-u",
        projectId: "project-1",
        quantityRequired: null,
        quantityAcquired: 2,
        project: { userId: "user-1", partsExpected: null, _count: { parts: 0 } },
      });

      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("thread", "junction-u", -1);

      assertFailure(result);
      expect(mockPrisma.projectThread.update).not.toHaveBeenCalled();
    });

    it("updates quantityAcquired for bead type", async () => {
      mockPrisma.projectBead.findUnique.mockResolvedValue({
        id: "junction-2",
        projectId: "project-1",
        quantityRequired: 5,
        quantityAcquired: 0,
        project: { userId: "user-1" },
      });
      mockPrisma.projectBead.update.mockResolvedValue({});

      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("bead", "junction-2", 3);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.projectBead.update).toHaveBeenCalledWith({
        where: { id: "junction-2" },
        data: { quantityAcquired: 3 },
      });
    });

    it("updates quantityAcquired for specialty type", async () => {
      mockPrisma.projectSpecialty.findUnique.mockResolvedValue({
        id: "junction-3",
        projectId: "project-1",
        quantityRequired: 2,
        quantityAcquired: 0,
        project: { userId: "user-1" },
      });
      mockPrisma.projectSpecialty.update.mockResolvedValue({});

      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const result = await updateSupplyAcquired("specialty", "junction-3", 1);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.projectSpecialty.update).toHaveBeenCalledWith({
        where: { id: "junction-3" },
        data: { quantityAcquired: 1 },
      });
    });
  });

  describe("cache invalidation", () => {
    it.each([
      ["thread", mockPrisma.projectThread],
      ["bead", mockPrisma.projectBead],
      ["specialty", mockPrisma.projectSpecialty],
    ] as const)(
      "updateSupplyAcquired calls revalidateTag('stats') after saving a %s",
      async (type, table) => {
        table.findUnique.mockResolvedValueOnce({
          id: "junction-1",
          quantityRequired: 3,
          quantityAcquired: 0,
          stitchCount: 0,
          isNeedOverridden: false,
          parts: [],
          project: { userId: "user-1", partsExpected: null, _count: { parts: 0 } },
        });
        table.update.mockResolvedValueOnce({});
        const { updateSupplyAcquired } = await import("./shopping-cart-actions");
        const { revalidateTag } = await import("next/cache");

        const result = await updateSupplyAcquired(type, "junction-1", 2);

        expect(result).toEqual({ success: true });
        expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
      },
    );

    it("updateSupplyAcquired does not invalidate when the project is not owned", async () => {
      mockPrisma.projectThread.findUnique.mockResolvedValueOnce({
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [],
        id: "junction-1",
        quantityRequired: 3,
        quantityAcquired: 0,
        project: { userId: "other-user", partsExpected: null, _count: { parts: 0 } },
      });
      const { updateSupplyAcquired } = await import("./shopping-cart-actions");
      const { revalidateTag } = await import("next/cache");

      const result = await updateSupplyAcquired("thread", "junction-1", 2);

      assertFailure(result);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });
  });
});
