import { describe, expect, it, vi, beforeEach } from "vitest";
import { revalidatePath } from "next/cache";
import {
  createMockPrisma,
  createMockStorageLocation,
  assertSuccess,
  assertFailure,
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
}));

describe("storage-location-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } });
  });

  describe("auth guard", () => {
    it("rejects unauthenticated calls to createStorageLocation", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { createStorageLocation } = await import("./storage-location-actions");

      await expect(createStorageLocation({ name: "Test" })).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to deleteStorageLocation", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { deleteStorageLocation } = await import("./storage-location-actions");

      await expect(deleteStorageLocation("sl-1")).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to updateStorageLocation", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { updateStorageLocation } = await import("./storage-location-actions");

      await expect(updateStorageLocation("sl-1", { name: "Test" })).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to getStorageLocationsWithStats", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getStorageLocationsWithStats } = await import("./storage-location-actions");

      await expect(getStorageLocationsWithStats()).rejects.toThrow("Unauthorized");
    });

    it("rejects unauthenticated calls to getStorageLocationDetail", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getStorageLocationDetail } = await import("./storage-location-actions");

      await expect(getStorageLocationDetail("sl-1")).rejects.toThrow("Unauthorized");
    });
  });

  describe("createStorageLocation", () => {
    it("creates with userId from auth and returns success", async () => {
      const mockLocation = createMockStorageLocation({ name: "Bin A" });
      mockPrisma.storageLocation.create.mockResolvedValueOnce(mockLocation);
      const { createStorageLocation } = await import("./storage-location-actions");

      const result = await createStorageLocation({ name: "Bin A" });

      assertSuccess(result);
      expect(result.location.name).toBe("Bin A");
      expect(mockPrisma.storageLocation.create).toHaveBeenCalledWith({
        data: { name: "Bin A", description: null, userId: "user-1" },
      });
    });

    it("returns validation error for empty name", async () => {
      const { createStorageLocation } = await import("./storage-location-actions");

      const result = await createStorageLocation({ name: "" });

      assertFailure(result);
      expect(result.error).toBe("Name is required");
    });

    it("returns a friendly error for a duplicate name (P2002)", async () => {
      mockPrisma.storageLocation.create.mockRejectedValueOnce(
        Object.assign(new Error("Unique constraint"), { code: "P2002" }),
      );
      const { createStorageLocation } = await import("./storage-location-actions");

      const result = await createStorageLocation({ name: "bin 1" });

      assertFailure(result);
      expect(result.error).toBe("A storage location with that name already exists");
      expect(vi.mocked(revalidatePath)).not.toHaveBeenCalled();
    });
  });

  describe("updateStorageLocation", () => {
    it("updates name on valid input", async () => {
      const updatedLocation = createMockStorageLocation({ id: "sl-1", name: "Updated Bin" });
      mockPrisma.storageLocation.update.mockResolvedValueOnce(updatedLocation);
      const { updateStorageLocation } = await import("./storage-location-actions");

      const result = await updateStorageLocation("sl-1", { name: "Updated Bin" });

      expect(result.success).toBe(true);
      expect(mockPrisma.storageLocation.update).toHaveBeenCalledWith({
        where: { id: "sl-1", userId: "user-1" },
        data: { name: "Updated Bin", description: null },
      });
    });

    it("returns validation error for invalid input", async () => {
      const { updateStorageLocation } = await import("./storage-location-actions");

      const result = await updateStorageLocation("sl-1", { name: "   " });

      assertFailure(result);
      expect(result.error).toBe("Name is required");
    });

    it("returns a friendly error for a duplicate name (P2002)", async () => {
      mockPrisma.storageLocation.update.mockRejectedValueOnce(
        Object.assign(new Error("Unique constraint"), { code: "P2002" }),
      );
      const { updateStorageLocation } = await import("./storage-location-actions");

      const result = await updateStorageLocation("sl-1", { name: "bin 1" });

      assertFailure(result);
      expect(result.error).toBe("A storage location with that name already exists");
      expect(vi.mocked(revalidatePath)).not.toHaveBeenCalled();
    });
  });

  describe("deleteStorageLocation", () => {
    it("unlinks associated projects then deletes", async () => {
      mockPrisma.storageLocation.findUnique.mockResolvedValueOnce({ userId: "user-1" });
      mockPrisma.$transaction.mockResolvedValueOnce([{}, {}]);
      const { deleteStorageLocation } = await import("./storage-location-actions");

      const result = await deleteStorageLocation("sl-1");

      expect(result.success).toBe(true);
      expect(mockPrisma.storageLocation.findUnique).toHaveBeenCalledWith({
        where: { id: "sl-1" },
        select: { userId: true },
      });
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.project.updateMany).toHaveBeenCalledWith({
        where: { storageLocationId: "sl-1", userId: "user-1" },
        data: { storageLocationId: null },
      });
      expect(mockPrisma.storageLocation.delete).toHaveBeenCalledWith({
        where: { id: "sl-1", userId: "user-1" },
      });
    });

    it("returns error when location belongs to another user", async () => {
      mockPrisma.storageLocation.findUnique.mockResolvedValueOnce({ userId: "other-user" });
      const { deleteStorageLocation } = await import("./storage-location-actions");

      const result = await deleteStorageLocation("sl-1");

      assertFailure(result);
      expect(result.error).toBe("Location not found");
    });
  });

  describe("getStorageLocationsWithStats", () => {
    it("returns list with project counts", async () => {
      mockPrisma.storageLocation.findMany.mockResolvedValueOnce([
        { id: "sl-1", name: "Bin A", description: null, _count: { projects: 3 } },
        { id: "sl-2", name: "Bin B", description: "Office shelf", _count: { projects: 0 } },
      ]);
      const { getStorageLocationsWithStats } = await import("./storage-location-actions");

      const result = await getStorageLocationsWithStats();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        id: "sl-1",
        name: "Bin A",
        description: null,
        projectCount: 3,
      });
      expect(result[1].projectCount).toBe(0);
      expect(mockPrisma.storageLocation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user-1" } }),
      );
    });
  });

  describe("getStorageLocationDetail", () => {
    it("returns location with project list", async () => {
      mockPrisma.storageLocation.findUnique.mockResolvedValueOnce({
        id: "sl-1",
        name: "Bin A",
        description: null,
        projects: [
          {
            id: "proj-1",
            status: "IN_PROGRESS",
            chart: { id: "c1", name: "Chart 1", coverThumbnailUrl: null },
            fabric: { name: "White Aida", count: 14, type: "Aida" },
          },
        ],
      });
      const { getStorageLocationDetail } = await import("./storage-location-actions");

      const result = await getStorageLocationDetail("sl-1");

      expect(result).not.toBeNull();
      expect(result!.name).toBe("Bin A");
      expect(result!.projects).toHaveLength(1);
      expect(mockPrisma.storageLocation.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "sl-1", userId: "user-1" } }),
      );
      expect(result!.projects[0].chart.name).toBe("Chart 1");
    });

    it("returns null for non-existent ID", async () => {
      mockPrisma.storageLocation.findUnique.mockResolvedValueOnce(null);
      const { getStorageLocationDetail } = await import("./storage-location-actions");

      const result = await getStorageLocationDetail("nonexistent");

      expect(result).toBeNull();
    });
  });
});
