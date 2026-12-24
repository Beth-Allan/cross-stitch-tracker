/**
 * `deleteFile` and `processAndStoreImage` are no endpoint, since `image-storage.ts` is not a
 * `"use server"` file, and ask who is calling all the same: one removes stored objects, the
 * other writes them.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMockPrisma } from "@/__tests__/mocks";

// Auth returns null (unauthenticated) for all tests in this file
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue(null),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

const mockSend = vi.fn();
const mockGetR2Client = vi.fn(() => ({ send: mockSend }));
vi.mock("@/lib/r2", () => ({
  getReadTarget: async () => ({ client: mockGetR2Client(), bucket: "test-bucket" }),
  getWriteTarget: () => ({ client: mockGetR2Client(), bucket: "test-bucket" }),
}));

vi.mock("sharp", () => ({ default: vi.fn() }));
vi.mock("nanoid", () => ({ nanoid: () => "test-nano-id" }));

describe("image-storage unauthenticated rejection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deleteFile throws Unauthorized when caller is not authenticated", async () => {
    const { deleteFile } = await import("./image-storage");

    await expect(deleteFile("covers/chart-1/opt-abc.webp")).rejects.toThrow("Unauthorized");

    // Nothing may reach R2 — this is the export that removes objects.
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("processAndStoreImage throws Unauthorized when caller is not authenticated", async () => {
    const { processAndStoreImage } = await import("./image-storage");

    await expect(
      processAndStoreImage("chart-1", "covers/chart-1/abc-raw.png", "covers"),
    ).rejects.toThrow("Unauthorized");

    expect(mockSend).not.toHaveBeenCalled();
    expect(mockPrisma.chart.findUnique).not.toHaveBeenCalled();
    expect(mockPrisma.chart.update).not.toHaveBeenCalled();
  });
});
