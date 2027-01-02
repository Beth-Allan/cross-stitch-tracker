import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  createMockPrisma,
  createMockFabricBrand,
  createMockFabric,
  createMockProjectForNeeds,
  createNeedsReworkTx,
  expectReworkAfter,
  mockTransaction,
  assertSuccess,
  assertFailure,
  unvalidatedPayload,
} from "@/__tests__/mocks";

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

describe("fabric-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default to authenticated user
    mockAuth.mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } });
  });

  describe("fabric brand auth guard", () => {
    it("rejects unauthenticated calls to createFabricBrand", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createFabricBrand } = await import("./fabric-actions");

      await expect(createFabricBrand({ name: "Test" })).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to updateFabricBrand", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { updateFabricBrand } = await import("./fabric-actions");

      await expect(updateFabricBrand("fb-1", { name: "Test" })).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to deleteFabricBrand", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { deleteFabricBrand } = await import("./fabric-actions");

      await expect(deleteFabricBrand("fb-1")).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to getFabricBrands", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getFabricBrands } = await import("./fabric-actions");

      await expect(getFabricBrands()).rejects.toThrow("Unauthorized");
    });
  });

  describe("createFabricBrand", () => {
    it("creates a brand with valid data and returns success", async () => {
      const mockBrand = createMockFabricBrand({ name: "Zweigart" });
      mockPrisma.fabricBrand.create.mockResolvedValueOnce(mockBrand);
      const { createFabricBrand } = await import("./fabric-actions");

      const result = await createFabricBrand({ name: "Zweigart" });

      assertSuccess(result);
      expect(result.brand.name).toBe("Zweigart");
      expect(mockPrisma.fabricBrand.create).toHaveBeenCalledWith({
        data: { name: "Zweigart", website: null },
      });
    });

    it("creates a brand with website", async () => {
      const mockBrand = createMockFabricBrand({
        name: "Charles Craft",
        website: "https://charlescraftinc.com",
      });
      mockPrisma.fabricBrand.create.mockResolvedValueOnce(mockBrand);
      const { createFabricBrand } = await import("./fabric-actions");

      const result = await createFabricBrand({
        name: "Charles Craft",
        website: "https://charlescraftinc.com",
      });

      assertSuccess(result);
      expect(result.brand.website).toBe("https://charlescraftinc.com");
    });

    it("returns error for duplicate name (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), { code: "P2002" });
      mockPrisma.fabricBrand.create.mockRejectedValueOnce(p2002Error);
      const { createFabricBrand } = await import("./fabric-actions");

      const result = await createFabricBrand({ name: "Zweigart" });

      assertFailure(result);
      expect(result.error).toBe("A brand with that name already exists.");
    });

    it("returns validation error for empty name", async () => {
      const { createFabricBrand } = await import("./fabric-actions");

      const result = await createFabricBrand({ name: "" });

      assertFailure(result);
      expect(result.error).toBe("Brand name is required");
    });

    it("returns validation error for invalid website URL", async () => {
      const { createFabricBrand } = await import("./fabric-actions");

      const result = await createFabricBrand({ name: "Test", website: "not-a-url" });

      assertFailure(result);
      expect(result.error).toBe("Must be a valid URL");
    });
  });

  describe("updateFabricBrand", () => {
    it("updates name and website", async () => {
      const updatedBrand = createMockFabricBrand({
        id: "fb-1",
        name: "Updated Brand",
        website: "https://updated.com",
      });
      mockPrisma.fabricBrand.update.mockResolvedValueOnce(updatedBrand);
      const { updateFabricBrand } = await import("./fabric-actions");

      const result = await updateFabricBrand("fb-1", {
        name: "Updated Brand",
        website: "https://updated.com",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.fabricBrand.update).toHaveBeenCalledWith({
        where: { id: "fb-1" },
        data: { name: "Updated Brand", website: "https://updated.com" },
      });
    });

    it("returns error for duplicate name (P2002)", async () => {
      const p2002Error = Object.assign(new Error("Unique constraint"), { code: "P2002" });
      mockPrisma.fabricBrand.update.mockRejectedValueOnce(p2002Error);
      const { updateFabricBrand } = await import("./fabric-actions");

      const result = await updateFabricBrand("fb-1", { name: "Existing Brand" });

      assertFailure(result);
      expect(result.error).toBe("A brand with that name already exists.");
    });

    it("returns validation error for invalid input", async () => {
      const { updateFabricBrand } = await import("./fabric-actions");

      const result = await updateFabricBrand("fb-1", { name: "" });

      assertFailure(result);
      expect(result.error).toBe("Brand name is required");
    });
  });

  describe("deleteFabricBrand", () => {
    it("deletes the brand and returns success", async () => {
      mockPrisma.fabricBrand.delete.mockResolvedValueOnce(createMockFabricBrand({ id: "fb-1" }));
      const { deleteFabricBrand } = await import("./fabric-actions");

      const result = await deleteFabricBrand("fb-1");

      expect(result.success).toBe(true);
      expect(mockPrisma.fabricBrand.delete).toHaveBeenCalledWith({ where: { id: "fb-1" } });
    });

    it("returns error on Prisma failure", async () => {
      mockPrisma.fabricBrand.delete.mockRejectedValueOnce(new Error("DB error"));
      const { deleteFabricBrand } = await import("./fabric-actions");
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const result = await deleteFabricBrand("fb-1");

      assertFailure(result);
      expect(result.error).toBe("Failed to delete brand");
      consoleSpy.mockRestore();
    });
  });

  describe("getFabricBrands", () => {
    it("returns brands with fabric counts ordered by name", async () => {
      mockPrisma.fabricBrand.findMany.mockResolvedValueOnce([
        { ...createMockFabricBrand({ id: "fb-1", name: "Charles Craft" }), _count: { fabrics: 3 } },
        { ...createMockFabricBrand({ id: "fb-2", name: "Zweigart" }), _count: { fabrics: 7 } },
      ]);
      const { getFabricBrands } = await import("./fabric-actions");

      const result = await getFabricBrands();

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe("Charles Craft");
      expect(result[1].name).toBe("Zweigart");
      expect(mockPrisma.fabricBrand.findMany).toHaveBeenCalledWith({
        include: { _count: { select: { fabrics: true } } },
        orderBy: { name: "asc" },
      });
    });

    it("throws on DB error (handled by error boundary)", async () => {
      mockPrisma.fabricBrand.findMany.mockRejectedValueOnce(new Error("DB error"));
      const { getFabricBrands } = await import("./fabric-actions");

      await expect(getFabricBrands()).rejects.toThrow("DB error");
    });
  });

  describe("fabric auth guard", () => {
    it("rejects unauthenticated calls to createFabric", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createFabric } = await import("./fabric-actions");

      await expect(
        createFabric({
          name: "Test",
          brandId: "fb-1",
          count: 14,
          type: "Aida",
          colorFamily: "White",
          colorType: "White",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to updateFabric", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { updateFabric } = await import("./fabric-actions");

      await expect(
        updateFabric("fabric-1", {
          name: "Test",
          brandId: "fb-1",
          count: 14,
          type: "Aida",
          colorFamily: "White",
          colorType: "White",
        }),
      ).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to deleteFabric", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { deleteFabric } = await import("./fabric-actions");

      await expect(deleteFabric("fabric-1")).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to getFabric", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getFabric } = await import("./fabric-actions");

      await expect(getFabric("fabric-1")).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to getFabrics", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getFabrics } = await import("./fabric-actions");

      await expect(getFabrics()).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to getUnassignedFabrics", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getUnassignedFabrics } = await import("./fabric-actions");

      await expect(getUnassignedFabrics()).rejects.toThrow("Unauthorized");
    });
  });

  /** Both reads of a piece: who to hold, before the transaction, then who is on it once held. */
  function mockPieceRead(piece: { count?: number; linkedProjects: object[] }) {
    mockPrisma.fabric.findUnique.mockResolvedValueOnce(piece).mockResolvedValueOnce(piece);
  }

  describe("createFabric", () => {
    const validFabricData = {
      name: "White Aida 14ct",
      brandId: "fb-1",
      count: 14,
      type: "Aida" as const,
      colorFamily: "White" as const,
      colorType: "White" as const,
      shortestEdgeInches: 18,
      longestEdgeInches: 24,
      needToBuy: false,
      linkedProjectId: null,
    };

    it("creates a fabric with valid data and returns success", async () => {
      const mockFabricRecord = createMockFabric({ name: "White Aida 14ct" });
      mockPrisma.fabric.create.mockResolvedValueOnce(mockFabricRecord);
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric(validFabricData);

      assertSuccess(result);
      expect(result.fabric.name).toBe("White Aida 14ct");
      const { linkedProjectId: _, ...columns } = validFabricData;
      expect(mockPrisma.fabric.create).toHaveBeenCalledWith({ data: columns });
    });

    it("revalidates shopping path on create", async () => {
      const { revalidatePath } = await import("next/cache");
      mockPrisma.fabric.create.mockResolvedValueOnce(createMockFabric());
      const { createFabric } = await import("./fabric-actions");

      await createFabric(validFabricData);

      expect(revalidatePath).toHaveBeenCalledWith("/fabric");
      expect(revalidatePath).toHaveBeenCalledWith("/shopping");
    });

    it("revalidates the linked project's chart page when linkedProjectId is set", async () => {
      const { revalidatePath } = await import("next/cache");
      const dataWithProject = { ...validFabricData, linkedProjectId: "proj-1" };
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chartId: "chart-1",
      });
      mockPrisma.fabric.create.mockResolvedValueOnce(createMockFabric({}));
      const { createFabric } = await import("./fabric-actions");

      await createFabric(dataWithProject);

      expect(revalidatePath).toHaveBeenCalledWith("/charts/chart-1");
    });

    it("reworks the project's calculated needs when created on a project", async () => {
      const { revalidatePath } = await import("next/cache");
      mockPrisma.project.findUnique
        .mockResolvedValueOnce({ userId: "user-1", chartId: "chart-1" })
        .mockResolvedValueOnce(createMockProjectForNeeds({ fabric: { count: 18 } }));
      mockPrisma.fabric.create.mockResolvedValueOnce(createMockFabric({}));
      mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric({ ...validFabricData, linkedProjectId: "proj-1" });

      expect(result.success).toBe(true);
      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["pt-1"] } },
        data: { quantityRequired: 10 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/charts");
    });

    it("creates the fabric first, then reworks inside the same transaction", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chartId: "chart-1",
      });
      const tx = createNeedsReworkTx(createMockProjectForNeeds({ fabric: { count: 18 } }));
      const fabric = { create: vi.fn().mockResolvedValue(createMockFabric()) };
      mockTransaction(mockPrisma, { ...tx, fabric });
      const { createFabric } = await import("./fabric-actions");

      await createFabric({ ...validFabricData, linkedProjectId: "proj-1" });

      expectReworkAfter(fabric.create, tx);
    });

    it("createFabric calls revalidateTag('stats') when created on a project", async () => {
      mockPrisma.project.findUnique
        .mockResolvedValueOnce({ userId: "user-1", chartId: "chart-1" })
        .mockResolvedValueOnce(createMockProjectForNeeds({ fabric: { count: 18 } }));
      mockPrisma.fabric.create.mockResolvedValueOnce(createMockFabric({}));
      mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });
      const { revalidateTag } = await import("next/cache");
      const { createFabric } = await import("./fabric-actions");

      await createFabric({ ...validFabricData, linkedProjectId: "proj-1" });

      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("leaves every need alone when created in the stash", async () => {
      mockPrisma.fabric.create.mockResolvedValueOnce(createMockFabric());
      const { revalidateTag } = await import("next/cache");
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric(validFabricData);

      expect(result.success).toBe(true);
      expect(mockPrisma.project.findUnique).not.toHaveBeenCalled();
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });

    it("returns P2002 error for duplicate linkedProjectId", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.fabric.create.mockResolvedValueOnce(createMockFabric());
      // No unique key answers any more: the link finds no project free to take the piece
      mockPrisma.project.updateMany.mockResolvedValueOnce({ count: 0 });
      const { createFabric } = await import("./fabric-actions");

      const dataWithProject = { ...validFabricData, linkedProjectId: "proj-1" };
      const result = await createFabric(dataWithProject);

      assertFailure(result);
      expect(result.error).toBe(
        "This project already has fabric linked. Edit the existing fabric instead.",
      );
    });

    it("returns validation error for missing name", async () => {
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric({ ...validFabricData, name: "" });

      assertFailure(result);
      expect(result.error).toBe("Name is required");
    });

    it("returns validation error for invalid count", async () => {
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric({ ...validFabricData, count: 0 });

      assertFailure(result);
      expect(result.error).toBe("Count is required");
    });

    it("returns validation error for invalid type", async () => {
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric(
        unvalidatedPayload({ ...validFabricData, type: "InvalidType" }),
      );

      expect(result.success).toBe(false);
    });

    it("rejects create when linkedProjectId belongs to another user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric({ ...validFabricData, linkedProjectId: "proj-1" });

      assertFailure(result);
      expect(result.error).toBe("Project not found");
      expect(mockPrisma.fabric.create).not.toHaveBeenCalled();
    });

    it("rejects create when linkedProjectId does not exist", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce(null);
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric({ ...validFabricData, linkedProjectId: "nonexistent" });

      assertFailure(result);
      expect(result.error).toBe("Project not found");
      expect(mockPrisma.fabric.create).not.toHaveBeenCalled();
    });

    it("allows create when linkedProjectId belongs to authenticated user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.fabric.create.mockResolvedValueOnce(createMockFabric({ name: "Test" }));
      const { createFabric } = await import("./fabric-actions");

      const result = await createFabric({ ...validFabricData, linkedProjectId: "proj-1" });

      expect(result.success).toBe(true);
      expect(mockPrisma.fabric.create).toHaveBeenCalled();
    });
  });

  describe("updateFabric", () => {
    const validUpdateData = {
      name: "Updated Fabric",
      brandId: "fb-1",
      count: 16,
      type: "Linen" as const,
      colorFamily: "Cream" as const,
      colorType: "Cream" as const,
      shortestEdgeInches: 20,
      longestEdgeInches: 28,
      needToBuy: true,
      linkedProjectId: null,
    };

    it("updates all fields and returns success", async () => {
      const updatedFabric = createMockFabric({
        id: "fabric-1",
        name: "Updated Fabric",
        count: 16,
        type: "Linen",
      });
      mockPrisma.fabric.update.mockResolvedValueOnce(updatedFabric);
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", validUpdateData);

      expect(result.success).toBe(true);
      const { linkedProjectId: _, ...columns } = validUpdateData;
      expect(mockPrisma.fabric.update).toHaveBeenCalledWith({
        where: { id: "fabric-1" },
        data: columns,
      });
    });

    it("revalidates fabric detail and shopping paths", async () => {
      const { revalidatePath } = await import("next/cache");
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { updateFabric } = await import("./fabric-actions");

      await updateFabric("fabric-1", validUpdateData);

      expect(revalidatePath).toHaveBeenCalledWith("/fabric");
      expect(revalidatePath).toHaveBeenCalledWith("/fabric/fabric-1");
      expect(revalidatePath).toHaveBeenCalledWith("/shopping");
    });

    // Two saves at once would otherwise both find the piece free and leave it on two projects. The
    // real database in `fabric-links.test.ts` has one connection, so only the order of calls shows it
    it("holds both projects, then the piece, before it moves the link", async () => {
      mockFabricHeldBy("proj-old");
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chartId: "chart-new",
      });
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { updateFabric } = await import("./fabric-actions");

      await updateFabric("fabric-1", { ...validUpdateData, linkedProjectId: "proj-new" });

      expect(rowsHeld()).toEqual([
        ["Project", "proj-new"],
        ["Project", "proj-old"],
        ["Fabric", "fabric-1"],
      ]);
      expect(mockPrisma.$queryRaw.mock.invocationCallOrder[2]).toBeLessThan(
        mockPrisma.project.updateMany.mock.invocationCallOrder[0],
      );
    });

    /** Each row held, in order, as its table and id. */
    const rowsHeld = () =>
      mockPrisma.$queryRaw.mock.calls.map(([sql, id]) => [
        sql.join("?").match(/FROM "(\w+)"/)[1],
        id,
      ]);

    // Holding the late one after the piece would let two saves lock against each other
    it("starts again when a project joined since the look, and holds it before the piece", async () => {
      const late = { count: 16, linkedProjects: [ownProject("proj-a"), ownProject("proj-b")] };
      mockPrisma.fabric.findUnique
        .mockResolvedValueOnce({ linkedProjects: [{ id: "proj-b" }] })
        .mockResolvedValueOnce(late)
        .mockResolvedValueOnce(late);
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { linkedProjectId: _, ...size } = validUpdateData;
      const { updateFabric } = await import("./fabric-actions");

      assertSuccess(await updateFabric("fabric-1", size));

      expect(rowsHeld()).toEqual([
        ["Project", "proj-b"],
        ["Fabric", "fabric-1"],
        ["Project", "proj-a"],
        ["Project", "proj-b"],
        ["Fabric", "fabric-1"],
      ]);
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(2);
      expect(mockPrisma.fabric.update).toHaveBeenCalledTimes(1);
    });

    it("returns P2002 error for duplicate linkedProjectId", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      // No unique key answers any more: the link finds no project free to take the piece
      mockPrisma.project.updateMany
        .mockResolvedValueOnce({ count: 0 })
        .mockResolvedValueOnce({ count: 0 });
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", {
        ...validUpdateData,
        linkedProjectId: "proj-1",
      });

      assertFailure(result);
      expect(result.error).toBe(
        "This project already has fabric linked. Edit the existing fabric instead.",
      );
    });

    it("returns validation error for invalid input", async () => {
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", { ...validUpdateData, name: "" });

      assertFailure(result);
      expect(result.error).toBe("Name is required");
    });

    it("rejects update when fabric is linked to another user's project", async () => {
      mockPieceRead({ linkedProjects: [{ id: "proj-theirs", userId: "other-user" }] });
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", validUpdateData);

      assertFailure(result);
      expect(result.error).toBe("Fabric not found");
      expect(mockPrisma.fabric.update).not.toHaveBeenCalled();
    });

    function mockFabricHeldBy(linkedProjectId: string | null, count = 14) {
      mockPieceRead({
        count,
        linkedProjects: linkedProjectId ? [ownProject(linkedProjectId)] : [],
      });
    }

    function ownProject(id: string) {
      return { id, userId: "user-1", chartId: "chart-old" };
    }

    it("reworks the linked project's calculated needs when the count changes", async () => {
      mockFabricHeldBy("proj-1", 14);
      mockPrisma.project.findUnique
        .mockResolvedValueOnce({ userId: "user-1", chartId: "chart-old" })
        .mockResolvedValueOnce(createMockProjectForNeeds({ fabric: { count: 18 } }));
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", {
        ...validUpdateData,
        count: 18,
        linkedProjectId: "proj-1",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.project.findUnique).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { id: "proj-1" } }),
      );
      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["pt-1"] } },
        data: { quantityRequired: 10 },
      });
    });

    it("reworks the needs of the project a fabric is moved onto", async () => {
      mockFabricHeldBy(null, 18);
      mockPrisma.project.findUnique
        .mockResolvedValueOnce({ userId: "user-1", chartId: "chart-new" })
        .mockResolvedValueOnce(createMockProjectForNeeds({ fabric: { count: 18 } }));
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });
      const { revalidatePath } = await import("next/cache");
      const { updateFabric } = await import("./fabric-actions");

      await updateFabric("fabric-1", {
        ...validUpdateData,
        count: 18,
        linkedProjectId: "proj-new",
      });

      expect(mockPrisma.project.findUnique).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { id: "proj-new" } }),
      );
      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["pt-1"] } },
        data: { quantityRequired: 10 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/charts/chart-new");
    });

    it("reworks both projects when a fabric moves from one to the other", async () => {
      mockFabricHeldBy("proj-old", 18);
      const figureAt14 = createMockProjectForNeeds({
        projectThreads: [
          { ...createMockProjectForNeeds().projectThreads[0], id: "old-1", quantityRequired: 10 },
        ],
      });
      const figureAt18 = createMockProjectForNeeds({
        fabric: { count: 18 },
        projectThreads: [{ ...createMockProjectForNeeds().projectThreads[0], id: "new-1" }],
      });
      mockPrisma.project.findUnique
        .mockResolvedValueOnce({ userId: "user-1", chartId: "chart-new" })
        .mockResolvedValueOnce(figureAt14)
        .mockResolvedValueOnce(figureAt18);
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      mockPrisma.projectThread.updateMany.mockResolvedValue({ count: 1 });
      const { revalidatePath } = await import("next/cache");
      const { updateFabric } = await import("./fabric-actions");

      await updateFabric("fabric-1", {
        ...validUpdateData,
        count: 18,
        linkedProjectId: "proj-new",
      });

      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["old-1"] } },
        data: { quantityRequired: 13 },
      });
      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["new-1"] } },
        data: { quantityRequired: 10 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/charts/chart-old");
      expect(revalidatePath).toHaveBeenCalledWith("/charts/chart-new");
    });

    it("updates the fabric first, then reworks inside the same transaction", async () => {
      const piece = { count: 14, linkedProjects: [ownProject("proj-1")] };
      mockPrisma.fabric.findUnique.mockResolvedValueOnce(piece);
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chartId: "chart-old",
      });
      const tx = createNeedsReworkTx(createMockProjectForNeeds({ fabric: { count: 18 } }));
      const fabric = {
        findUnique: vi.fn().mockResolvedValue(piece),
        update: vi.fn().mockResolvedValue(createMockFabric({ id: "fabric-1" })),
      };
      mockTransaction(mockPrisma, { ...tx, fabric });
      const { updateFabric } = await import("./fabric-actions");

      await updateFabric("fabric-1", {
        ...validUpdateData,
        count: 18,
        linkedProjectId: "proj-1",
      });

      expectReworkAfter(fabric.update, tx);
    });

    it("reworks the needs of the project a fabric is taken off", async () => {
      mockFabricHeldBy("proj-old", 18);
      mockPrisma.project.findUnique.mockResolvedValueOnce(
        createMockProjectForNeeds({
          projectThreads: [
            { ...createMockProjectForNeeds().projectThreads[0], quantityRequired: 10 },
          ],
        }),
      );
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });
      const { revalidatePath } = await import("next/cache");
      const { updateFabric } = await import("./fabric-actions");

      await updateFabric("fabric-1", { ...validUpdateData, count: 18, linkedProjectId: null });

      expect(mockPrisma.project.findUnique).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { id: "proj-old" } }),
      );
      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["pt-1"] } },
        data: { quantityRequired: 13 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/charts/chart-old");
    });

    it("leaves the needs alone when neither the count nor the project changes", async () => {
      mockFabricHeldBy("proj-1", 16);
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chartId: "chart-old",
      });
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", {
        ...validUpdateData,
        count: 16,
        linkedProjectId: "proj-1",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.project.findUnique).toHaveBeenCalledTimes(1);
      expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
    });

    it("updateFabric calls revalidateTag('stats') when a project's needs can move", async () => {
      mockFabricHeldBy("proj-1", 14);
      mockPrisma.project.findUnique
        .mockResolvedValueOnce({ userId: "user-1", chartId: "chart-old" })
        .mockResolvedValueOnce(createMockProjectForNeeds({ fabric: { count: 18 } }));
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });
      const { revalidateTag } = await import("next/cache");
      const { updateFabric } = await import("./fabric-actions");

      await updateFabric("fabric-1", {
        ...validUpdateData,
        count: 18,
        linkedProjectId: "proj-1",
      });

      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("updateFabric does not invalidate stats when the project is refused", async () => {
      mockFabricHeldBy(null);
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { revalidateTag } = await import("next/cache");
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", {
        ...validUpdateData,
        linkedProjectId: "proj-1",
      });

      expect(result.success).toBe(false);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });

    it("rejects update when the incoming linkedProjectId belongs to another user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", {
        ...validUpdateData,
        linkedProjectId: "proj-1",
      });

      assertFailure(result);
      expect(result.error).toBe("Project not found");
      expect(mockPrisma.fabric.update).not.toHaveBeenCalled();
    });

    it("rejects update when the incoming linkedProjectId does not exist", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce(null);
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", {
        ...validUpdateData,
        linkedProjectId: "nonexistent",
      });

      assertFailure(result);
      expect(result.error).toBe("Project not found");
      expect(mockPrisma.fabric.update).not.toHaveBeenCalled();
    });

    it("allows update when the incoming linkedProjectId belongs to the authenticated user", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.fabric.update.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { updateFabric } = await import("./fabric-actions");

      const result = await updateFabric("fabric-1", {
        ...validUpdateData,
        linkedProjectId: "proj-1",
      });

      expect(result.success).toBe(true);
      expect(mockPrisma.fabric.update).toHaveBeenCalled();
    });
  });

  describe("deleteFabric", () => {
    function mockLinkedFabric() {
      mockPieceRead({
        linkedProjects: [{ id: "proj-1", userId: "user-1", chartId: "chart-1" }],
      });
      mockPrisma.fabric.delete.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      mockPrisma.project.findUnique.mockResolvedValueOnce(
        createMockProjectForNeeds({
          projectThreads: [
            { ...createMockProjectForNeeds().projectThreads[0], quantityRequired: 10 },
          ],
        }),
      );
      mockPrisma.projectThread.updateMany.mockResolvedValueOnce({ count: 1 });
    }

    it("reworks the needs of the project a deleted fabric was linked to", async () => {
      mockLinkedFabric();
      const { revalidatePath } = await import("next/cache");
      const { deleteFabric } = await import("./fabric-actions");

      const result = await deleteFabric("fabric-1");

      expect(result.success).toBe(true);
      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["pt-1"] } },
        data: { quantityRequired: 13 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/charts/chart-1");
    });

    it("deletes the fabric first, then reworks inside the same transaction", async () => {
      const piece = { linkedProjects: [{ id: "proj-1", userId: "user-1", chartId: "chart-1" }] };
      mockPrisma.fabric.findUnique.mockResolvedValueOnce(piece);
      const tx = createNeedsReworkTx();
      const fabric = {
        findUnique: vi.fn().mockResolvedValue(piece),
        delete: vi.fn().mockResolvedValue(createMockFabric({ id: "fabric-1" })),
      };
      mockTransaction(mockPrisma, { ...tx, fabric });
      const { deleteFabric } = await import("./fabric-actions");

      await deleteFabric("fabric-1");

      expectReworkAfter(fabric.delete, tx);
    });

    it("deleteFabric calls revalidateTag('stats') for a fabric on a project", async () => {
      mockLinkedFabric();
      const { revalidateTag } = await import("next/cache");
      const { deleteFabric } = await import("./fabric-actions");

      await deleteFabric("fabric-1");

      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("leaves every need alone when the fabric was in the stash", async () => {
      mockPieceRead({ linkedProjects: [] });
      mockPrisma.fabric.delete.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { revalidateTag } = await import("next/cache");
      const { deleteFabric } = await import("./fabric-actions");

      const result = await deleteFabric("fabric-1");

      expect(result.success).toBe(true);
      expect(mockPrisma.project.findUnique).not.toHaveBeenCalled();
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });

    it("deletes the fabric and returns success", async () => {
      mockPrisma.fabric.delete.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { deleteFabric } = await import("./fabric-actions");

      const result = await deleteFabric("fabric-1");

      expect(result.success).toBe(true);
      expect(mockPrisma.fabric.delete).toHaveBeenCalledWith({ where: { id: "fabric-1" } });
    });

    it("revalidates fabric and shopping paths", async () => {
      const { revalidatePath } = await import("next/cache");
      mockPrisma.fabric.delete.mockResolvedValueOnce(createMockFabric({ id: "fabric-1" }));
      const { deleteFabric } = await import("./fabric-actions");

      await deleteFabric("fabric-1");

      expect(revalidatePath).toHaveBeenCalledWith("/fabric");
      expect(revalidatePath).toHaveBeenCalledWith("/shopping");
    });

    it("returns error on Prisma failure", async () => {
      mockPrisma.fabric.delete.mockRejectedValueOnce(new Error("DB error"));
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const { deleteFabric } = await import("./fabric-actions");

      const result = await deleteFabric("fabric-1");

      assertFailure(result);
      expect(result.error).toBe("Failed to delete fabric");
      consoleSpy.mockRestore();
    });

    it("rejects delete when fabric is linked to another user's project", async () => {
      mockPieceRead({ linkedProjects: [{ id: "proj-theirs", userId: "other-user" }] });
      const { deleteFabric } = await import("./fabric-actions");

      const result = await deleteFabric("fabric-1");

      assertFailure(result);
      expect(result.error).toBe("Fabric not found");
      expect(mockPrisma.fabric.delete).not.toHaveBeenCalled();
    });
  });

  describe("getFabric", () => {
    it("returns fabric with brand and linked project details", async () => {
      const fabricWithRelations = {
        ...createMockFabric({ id: "fabric-1" }),
        brand: createMockFabricBrand({ id: "fb-1", name: "Zweigart" }),
        linkedProjects: [
          {
            id: "proj-1",
            userId: "user-1",
            chart: { name: "Test Chart", stitchesWide: 100, stitchesHigh: 50 },
          },
        ],
      };
      mockPrisma.fabric.findUnique.mockResolvedValueOnce(fabricWithRelations);
      const { getFabric } = await import("./fabric-actions");

      const result = await getFabric("fabric-1");

      expect(result).not.toBeNull();
      expect(result!.brand.name).toBe("Zweigart");
      expect(result!.linkedProjects).toHaveLength(1);
      expect(result!.linkedProjects[0].chart.name).toBe("Test Chart");
      expect(mockPrisma.fabric.findUnique).toHaveBeenCalledWith({
        where: { id: "fabric-1" },
        include: {
          brand: true,
          linkedProjects: {
            orderBy: [{ groupJoinedAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
            include: {
              group: { select: { id: true, name: true } },
              chart: { select: { id: true, name: true, stitchesWide: true, stitchesHigh: true } },
            },
          },
        },
      });
    });

    it("returns null when linked project belongs to another user", async () => {
      const fabricWithRelations = {
        ...createMockFabric({ id: "fabric-1" }),
        brand: createMockFabricBrand({ id: "fb-1", name: "Zweigart" }),
        linkedProjects: [
          {
            id: "proj-1",
            userId: "other-user",
            chart: { name: "Test Chart", stitchesWide: 100, stitchesHigh: 50 },
          },
        ],
      };
      mockPrisma.fabric.findUnique.mockResolvedValueOnce(fabricWithRelations);
      const { getFabric } = await import("./fabric-actions");

      const result = await getFabric("fabric-1");

      expect(result).toBeNull();
    });

    it("returns null for non-existent fabric", async () => {
      mockPrisma.fabric.findUnique.mockResolvedValueOnce(null);
      const { getFabric } = await import("./fabric-actions");

      const result = await getFabric("nonexistent");

      expect(result).toBeNull();
    });

    it("throws on DB error (handled by error boundary)", async () => {
      mockPrisma.fabric.findUnique.mockRejectedValueOnce(new Error("DB error"));
      const { getFabric } = await import("./fabric-actions");

      await expect(getFabric("fabric-1")).rejects.toThrow("DB error");
    });
  });

  describe("getFabrics", () => {
    it("returns all fabrics with brand included, ordered by name", async () => {
      mockPrisma.fabric.findMany.mockResolvedValueOnce([
        {
          ...createMockFabric({ id: "fabric-1", name: "Cream Linen 28ct" }),
          brand: createMockFabricBrand({ name: "Zweigart" }),
          linkedProjects: [],
        },
        {
          ...createMockFabric({ id: "fabric-2", name: "White Aida 14ct" }),
          brand: createMockFabricBrand({ name: "Charles Craft" }),
          linkedProjects: [{ id: "proj-1", chart: { name: "Test Chart" } }],
        },
      ]);
      const { getFabrics } = await import("./fabric-actions");

      const result = await getFabrics();

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe("Cream Linen 28ct");
      expect(mockPrisma.fabric.findMany).toHaveBeenCalledWith({
        where: { linkedProjects: { every: { userId: "user-1" } } },
        include: {
          brand: true,
          linkedProjects: {
            orderBy: [{ groupJoinedAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
            include: {
              group: { select: { id: true, name: true } },
              chart: { select: { name: true } },
            },
          },
        },
        orderBy: { name: "asc" },
      });
    });

    it("throws on DB error (handled by error boundary)", async () => {
      mockPrisma.fabric.findMany.mockRejectedValueOnce(new Error("DB error"));
      const { getFabrics } = await import("./fabric-actions");

      await expect(getFabrics()).rejects.toThrow("DB error");
    });
  });

  describe("getUnassignedFabrics", () => {
    it("returns unassigned fabrics with brand included", async () => {
      mockPrisma.fabric.findMany.mockResolvedValueOnce([
        {
          ...createMockFabric({ id: "fabric-1", name: "Unlinked Aida" }),
          brand: createMockFabricBrand({ name: "Zweigart" }),
        },
      ]);
      const { getUnassignedFabrics } = await import("./fabric-actions");

      const result = await getUnassignedFabrics();

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Unlinked Aida");
      expect(mockPrisma.fabric.findMany).toHaveBeenCalledWith({
        where: {
          OR: [{ linkedProjects: { none: {} } }],
          NOT: { linkedProjects: { some: { userId: { not: "user-1" } } } },
        },
        include: { brand: true },
        orderBy: { name: "asc" },
      });
    });

    it("includes currentProjectId fabric in results", async () => {
      mockPrisma.fabric.findMany.mockResolvedValueOnce([
        {
          ...createMockFabric({ id: "fabric-1" }),
          brand: createMockFabricBrand({ name: "Zweigart" }),
        },
      ]);
      const { getUnassignedFabrics } = await import("./fabric-actions");

      await getUnassignedFabrics("proj-1");

      expect(mockPrisma.fabric.findMany).toHaveBeenCalledWith({
        where: {
          OR: [{ linkedProjects: { none: {} } }, { linkedProjects: { some: { id: "proj-1" } } }],
          NOT: { linkedProjects: { some: { userId: { not: "user-1" } } } },
        },
        include: { brand: true },
        orderBy: { name: "asc" },
      });
    });

    it("excludes fabrics linked to other users via NOT clause", async () => {
      mockPrisma.fabric.findMany.mockResolvedValueOnce([]);
      const { getUnassignedFabrics } = await import("./fabric-actions");

      await getUnassignedFabrics();

      const call = mockPrisma.fabric.findMany.mock.calls[0][0];
      expect(call.where.NOT).toEqual({
        linkedProjects: { some: { userId: { not: "user-1" } } },
      });
    });

    it("throws on DB error (handled by error boundary)", async () => {
      mockPrisma.fabric.findMany.mockRejectedValueOnce(new Error("DB error"));
      const { getUnassignedFabrics } = await import("./fabric-actions");

      await expect(getUnassignedFabrics()).rejects.toThrow("DB error");
    });
  });
});
