import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMockBead,
  createMockSpecialtyItem,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";

vi.mock("@/lib/actions/supply-actions", () => ({
  createThread: vi.fn(),
  createBead: vi.fn(),
  createSpecialtyItem: vi.fn(),
}));

beforeEach(() => vi.clearAllMocks());

describe("createFn field mapping", () => {
  it("createFn hands back a refused create as a SupplyCreateRefused carrying the server's reason", async () => {
    const actions = await import("@/lib/actions/supply-actions");
    vi.mocked(actions.createThread).mockResolvedValue({
      success: false as const,
      error: "A thread with that code already exists for this brand",
    });
    vi.mocked(actions.createBead).mockResolvedValue({
      success: false as const,
      error: "A bead with that code already exists for this brand",
    });
    vi.mocked(actions.createSpecialtyItem).mockResolvedValue({
      success: false as const,
      error: "A specialty item with that code already exists for this brand",
    });
    const { SupplyCreateRefused } = await import("./supply-create-refused");
    const { buildCreateFn } = await import("./create-supply");
    const createFn = buildCreateFn();
    const data = {
      name: "Black",
      code: "310",
      brandId: "brand-1",
      brandName: "DMC",
      colorFamily: "BLACK" as const,
    };

    const thread = await createFn("THREAD", data).catch((e: unknown) => e);
    const bead = await createFn("BEAD", data).catch((e: unknown) => e);
    const item = await createFn("SPECIALTY", data).catch((e: unknown) => e);

    expect(thread).toBeInstanceOf(SupplyCreateRefused);
    expect((thread as Error).message).toBe("A thread with that code already exists for this brand");
    expect(bead).toBeInstanceOf(SupplyCreateRefused);
    expect((bead as Error).message).toBe("A bead with that code already exists for this brand");
    expect(item).toBeInstanceOf(SupplyCreateRefused);
    expect((item as Error).message).toBe(
      "A specialty item with that code already exists for this brand",
    );
  });

  it("createFn for THREAD hands back a thread with no published colour as null, never black", async () => {
    const { createThread: mockCreateThreadFn } = await import("@/lib/actions/supply-actions");
    vi.mocked(mockCreateThreadFn).mockResolvedValue({
      success: true as const,
      thread: {
        ...createMockThread({ id: "new-k", hexColor: null, colorFamily: null }),
        line: createMockThreadLine(),
      },
    });
    const { buildCreateFn } = await import("./create-supply");

    const result = await buildCreateFn()("THREAD", {
      name: "Gold",
      code: "002",
      brandId: "brand-1",
      brandName: "DMC",
      colorFamily: "YELLOW",
    });

    expect(result.hexColor).toBeNull();
  });

  it("createFn for THREAD passes colorName, colorCode, hexColor, colorFamily, and brandId to createThread", async () => {
    const { createThread: mockCreateThreadFn } = await import("@/lib/actions/supply-actions");
    const mockCreateThread = vi.mocked(mockCreateThreadFn);
    mockCreateThread.mockResolvedValue({
      success: true as const,
      thread: {
        id: "new-t-1",
        colorCode: "999",
        colorName: "Dark Purple",
        hexColor: "#800080",
        colorFamily: "PURPLE",
        brandId: "brand-1",
        lineId: "line-1",
        discontinued: false,
        substituteNote: null,
        fromCatalogue: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        line: {
          id: "line-1",
          name: "",
          skeinLengthMm: 8000,
          strandStructure: "SIX_STRAND",
          cutLengthInches: 24,
        },
      },
    });

    const { buildCreateFn } = await import("./create-supply");

    const createFn = buildCreateFn();
    await createFn("THREAD", {
      name: "Dark Purple",
      code: "999",
      brandId: "brand-1",
      brandName: "DMC",
      hexColor: "#800080",
      colorFamily: "PURPLE",
    });

    expect(mockCreateThread).toHaveBeenCalledWith(
      expect.objectContaining({
        colorName: "Dark Purple",
        colorCode: "999",
        brandId: "brand-1",
        hexColor: "#800080",
        colorFamily: "PURPLE",
      }),
    );
    // Must NOT have a 'name' field (wrong field name)
    const callArg = mockCreateThread.mock.calls[0][0] as Record<string, unknown>;
    expect(callArg).not.toHaveProperty("name");
  });

  it("createFn for THREAD carries the new thread's line, so its need is worked out from it", async () => {
    const { createThread: mockCreateThreadFn } = await import("@/lib/actions/supply-actions");
    vi.mocked(mockCreateThreadFn).mockResolvedValue({
      success: true as const,
      thread: {
        id: "new-t-2",
        colorCode: "CUSTOM",
        colorName: "Very Dark Lavender",
        hexColor: "#6B5B95",
        colorFamily: "PURPLE",
        brandId: "brand-custom",
        lineId: "line-custom",
        discontinued: false,
        substituteNote: null,
        fromCatalogue: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        line: {
          id: "line-custom",
          name: "",
          skeinLengthMm: null,
          strandStructure: null,
          cutLengthInches: null,
        },
      },
    });

    const { buildCreateFn } = await import("./create-supply");
    const created = await buildCreateFn()("THREAD", {
      name: "Very Dark Lavender",
      brandId: "default",
      brandName: "Custom (Thread)",
      colorFamily: "PURPLE",
    });

    expect(created.line).toEqual({
      skeinLengthMm: null,
      strandStructure: null,
      cutLengthInches: null,
    });
  });

  it("createFn for THREAD files the colour on the line chosen, and its row names the brand", async () => {
    const { createThread: mockCreateThreadFn } = await import("@/lib/actions/supply-actions");
    const mockCreateThread = vi.mocked(mockCreateThreadFn);
    mockCreateThread.mockResolvedValue({
      success: true as const,
      thread: {
        ...createMockThread({ id: "new-k", brandId: "brand-kt", lineId: "line-r" }),
        line: createMockThreadLine({ id: "line-r", name: '1/16" Ribbon' }),
      },
    });
    const { buildCreateFn } = await import("./create-supply");

    const created = await buildCreateFn()("THREAD", {
      name: "Star Yellow",
      code: "091",
      brandId: "brand-kt",
      brandName: "Kreinik",
      lineId: "line-r",
      colorFamily: "YELLOW",
    });

    expect(mockCreateThread).toHaveBeenCalledWith(
      expect.objectContaining({ brandId: "brand-kt", lineId: "line-r" }),
    );
    expect(created).toMatchObject({ brandName: "Kreinik", lineName: '1/16" Ribbon' });
  });

  it("createFn names the brand on a quick-added bead's and specialty item's row", async () => {
    const actions = await import("@/lib/actions/supply-actions");
    vi.mocked(actions.createBead).mockResolvedValue({
      success: true as const,
      bead: { ...createMockBead({ id: "new-b" }), line: null },
    });
    vi.mocked(actions.createSpecialtyItem).mockResolvedValue({
      success: true as const,
      specialtyItem: createMockSpecialtyItem({ id: "new-s" }),
    });
    const { buildCreateFn } = await import("./create-supply");

    const bead = await buildCreateFn()("BEAD", {
      name: "Gold",
      brandId: "default",
      brandName: "Custom (Bead)",
      colorFamily: "YELLOW",
    });
    const item = await buildCreateFn()("SPECIALTY", {
      name: "Charm",
      brandId: "default",
      brandName: "Custom (Specialty)",
    });

    expect(bead.brandName).toBe("Custom (Bead)");
    expect(item.brandName).toBe("Custom (Specialty)");
  });

  it("createFn for BEAD passes colorName, productCode, hexColor, colorFamily, and brandId to createBead", async () => {
    const { createBead: mockCreateBeadFn } = await import("@/lib/actions/supply-actions");
    const mockCreateBead = vi.mocked(mockCreateBeadFn);
    mockCreateBead.mockResolvedValue({
      success: true as const,
      bead: {
        id: "new-b-1",
        productCode: "00001",
        fromCatalogue: false,
        colorName: "Red Glass",
        hexColor: DEFAULT_SUPPLY_HEX,
        colorFamily: "RED",
        brandId: "brand-2",
        line: null,
        discontinued: false,
        substituteNote: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    const { buildCreateFn } = await import("./create-supply");

    const createFn = buildCreateFn();
    await createFn("BEAD", {
      name: "Red Glass",
      code: "00001",
      brandId: "brand-2",
      brandName: "DMC",
      colorFamily: "RED",
    });

    expect(mockCreateBead).toHaveBeenCalledWith(
      expect.objectContaining({
        colorName: "Red Glass",
        productCode: "00001",
        brandId: "brand-2",
        hexColor: DEFAULT_SUPPLY_HEX,
        colorFamily: "RED",
      }),
    );
    const callArg = mockCreateBead.mock.calls[0][0] as Record<string, unknown>;
    expect(callArg).not.toHaveProperty("name");
  });

  it("createFn for SPECIALTY passes colorName, productCode, hexColor, and brandId to createSpecialtyItem", async () => {
    const { createSpecialtyItem: mockCreateSpecialtyFn } =
      await import("@/lib/actions/supply-actions");
    const mockCreateSpecialty = vi.mocked(mockCreateSpecialtyFn);
    mockCreateSpecialty.mockResolvedValue({
      success: true as const,
      specialtyItem: {
        id: "new-s-1",
        productCode: "KR-001",
        colorName: "Gold Braid",
        description: "Metallic braid",
        hexColor: DEFAULT_SUPPLY_HEX,
        brandId: "brand-3",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    const { buildCreateFn } = await import("./create-supply");

    const createFn = buildCreateFn();
    await createFn("SPECIALTY", {
      name: "Gold Braid",
      code: "KR-001",
      brandId: "brand-3",
      brandName: "DMC",
    });

    expect(mockCreateSpecialty).toHaveBeenCalledWith(
      expect.objectContaining({
        colorName: "Gold Braid",
        productCode: "KR-001",
        brandId: "brand-3",
        hexColor: DEFAULT_SUPPLY_HEX,
      }),
    );
    const callArg = mockCreateSpecialty.mock.calls[0][0] as Record<string, unknown>;
    expect(callArg).not.toHaveProperty("name");
  });
});
