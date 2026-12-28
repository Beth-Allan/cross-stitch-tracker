import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  createMockBead,
  createMockPrisma,
  createMockSpecialtyItem,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks";

const mockAuth = vi.fn();
vi.mock("@/lib/auth", () => ({ auth: mockAuth }));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

describe("GET /api/supplies/search-list", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
  });

  it("answers with every thread, bead and specialty item, as the search shows them", async () => {
    mockPrisma.thread.findMany.mockResolvedValueOnce([
      {
        ...createMockThread({ id: "t-1", colorCode: "310", colorName: "Black" }),
        brand: createMockSupplyBrand({ name: "DMC" }),
        line: createMockThreadLine(),
      },
    ]);
    mockPrisma.bead.findMany.mockResolvedValueOnce([
      {
        ...createMockBead({ id: "b-1", productCode: "00123", colorName: "Cream" }),
        brand: createMockSupplyBrand({ name: "Mill Hill" }),
      },
    ]);
    mockPrisma.specialtyItem.findMany.mockResolvedValueOnce([
      {
        ...createMockSpecialtyItem({ id: "s-1", productCode: "K001", colorName: "Charm" }),
        brand: createMockSupplyBrand({ name: "Nordic Needle" }),
      },
    ]);
    const { GET } = await import("./route");

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      expect.objectContaining({ id: "t-1", type: "THREAD", code: "310", brandName: "DMC" }),
      expect.objectContaining({ id: "b-1", type: "BEAD", code: "00123", brandName: "Mill Hill" }),
      expect.objectContaining({ id: "s-1", type: "SPECIALTY", code: "K001", name: "Charm" }),
    ]);
  });

  it("refuses with 401 when signed out, and reads nothing", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET } = await import("./route");

    const response = await GET();

    expect(response.status).toBe(401);
    expect(mockPrisma.thread.findMany).not.toHaveBeenCalled();
  });
});
