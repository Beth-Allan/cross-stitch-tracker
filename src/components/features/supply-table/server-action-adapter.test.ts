import { describe, it, expect, beforeEach, vi } from "vitest";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";
import { ServerActionAdapter } from "./server-action-adapter";
import { threadNeed } from "./thread-need";
import type { SupplySearchResult } from "./types";
import type { SkeinLine } from "@/types/supply";
import {
  createMockBead,
  createMockSupplyBrandWithLines,
  createMockThreadLine,
} from "@/__tests__/mocks";
import { renderHook, act } from "@/__tests__/test-utils";
import { useSupplyTable } from "./use-supply-table";
import { DEFAULT_CALC_PARAMS } from "./types";
import { SupplyCreateRefused } from "./supply-create-refused";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("@/lib/actions/supply-actions", () => ({
  addThreadToProject: vi.fn(),
  addBeadToProject: vi.fn(),
  addSpecialtyToProject: vi.fn(),
  updateProjectSupplyQuantity: vi.fn(),
  removeProjectThread: vi.fn(),
  removeProjectBead: vi.fn(),
  removeProjectSpecialty: vi.fn(),
  getThreads: vi.fn(),
  getBeads: vi.fn(),
  getSpecialtyItems: vi.fn(),
  createAndAddThread: vi.fn(),
  createAndAddBead: vi.fn(),
  createAndAddSpecialty: vi.fn(),
  getSupplyBrands: vi.fn(),
}));

import {
  addThreadToProject,
  addBeadToProject,
  addSpecialtyToProject,
  updateProjectSupplyQuantity,
  removeProjectThread,
  removeProjectBead,
  removeProjectSpecialty,
  getThreads,
  getBeads,
  getSpecialtyItems,
  createAndAddThread,
  createAndAddBead,
  createAndAddSpecialty,
  getSupplyBrands,
} from "@/lib/actions/supply-actions";

const mockAddThread = vi.mocked(addThreadToProject);
const mockAddBead = vi.mocked(addBeadToProject);
const mockAddSpecialty = vi.mocked(addSpecialtyToProject);
const mockUpdateQuantity = vi.mocked(updateProjectSupplyQuantity);
const mockRemoveThread = vi.mocked(removeProjectThread);
const mockRemoveBead = vi.mocked(removeProjectBead);
const mockRemoveSpecialty = vi.mocked(removeProjectSpecialty);
const mockGetThreads = vi.mocked(getThreads);
const mockGetBeads = vi.mocked(getBeads);
const mockGetSpecialtyItems = vi.mocked(getSpecialtyItems);
const mockCreateAndAddThread = vi.mocked(createAndAddThread);
const mockCreateAndAddBead = vi.mocked(createAndAddBead);
const mockCreateAndAddSpecialty = vi.mocked(createAndAddSpecialty);
const mockGetSupplyBrands = vi.mocked(getSupplyBrands);

const DMC_LINE: SkeinLine = {
  skeinLengthMm: 8000,
  strandStructure: "SIX_STRAND",
  cutLengthInches: 24,
};
const UNKNOWN_LINE: SkeinLine = {
  skeinLengthMm: null,
  strandStructure: null,
  cutLengthInches: null,
};
const USED_WHOLE_10M_LINE: SkeinLine = {
  skeinLengthMm: 10000,
  strandStructure: "USED_WHOLE",
  cutLengthInches: 15,
};

describe("ServerActionAdapter", () => {
  const projectId = "proj-1";
  let refreshFn: ReturnType<typeof vi.fn>;
  let adapter: ServerActionAdapter;

  beforeEach(() => {
    vi.clearAllMocks();
    refreshFn = vi.fn();
    adapter = new ServerActionAdapter(projectId, refreshFn);
  });

  describe("constructor", () => {
    it("accepts projectId and refreshFn", () => {
      expect(adapter).toBeInstanceOf(ServerActionAdapter);
    });
  });

  describe("addThread", () => {
    it("calls addThreadToProject with correct arguments", async () => {
      mockAddThread.mockResolvedValue({ success: true, record: { id: "pt-1" } } as never);

      await adapter.addThread("thread-1", 500, 2);

      expect(mockAddThread).toHaveBeenCalledWith({
        projectId: "proj-1",
        threadId: "thread-1",
        stitchCount: 500,
        quantityRequired: 2,
        quantityAcquired: 0,
        isNeedOverridden: false,
      });
    });

    it("saves the mark on a need typed into the add row", async () => {
      mockAddThread.mockResolvedValue({ success: true, record: { id: "pt-1" } } as never);

      await adapter.addThread("thread-1", 500, 15, true);

      expect(mockAddThread).toHaveBeenCalledWith(
        expect.objectContaining({ quantityRequired: 15, isNeedOverridden: true }),
      );
    });

    it("returns { success: true, id: record.id } on success", async () => {
      mockAddThread.mockResolvedValue({ success: true, record: { id: "pt-1" } } as never);

      const result = await adapter.addThread("thread-1", 500, 2);

      expect(result).toEqual({ success: true, id: "pt-1" });
    });

    it("calls refreshFn on success", async () => {
      mockAddThread.mockResolvedValue({ success: true, record: { id: "pt-1" } } as never);

      await adapter.addThread("thread-1", 500, 2);

      expect(refreshFn).toHaveBeenCalledTimes(1);
    });

    it("returns { success: false, error } on failure", async () => {
      mockAddThread.mockResolvedValue({ success: false, error: "Duplicate" });

      const result = await adapter.addThread("thread-1", 500, 2);

      expect(result).toEqual({ success: false, error: "Duplicate" });
    });

    it("does NOT call refreshFn on failure", async () => {
      mockAddThread.mockResolvedValue({ success: false, error: "Duplicate" });

      await adapter.addThread("thread-1", 500, 2);

      expect(refreshFn).not.toHaveBeenCalled();
    });

    it("sends an unknown need as quantityRequired null", async () => {
      mockAddThread.mockResolvedValue({ success: true, record: { id: "pt-1" } } as never);

      await adapter.addThread("thread-1", 5000, null);

      expect(mockAddThread).toHaveBeenCalledWith({
        projectId: "proj-1",
        threadId: "thread-1",
        stitchCount: 5000,
        quantityRequired: null,
        quantityAcquired: 0,
        isNeedOverridden: false,
      });
    });
  });

  describe("addBead", () => {
    it("calls addBeadToProject with correct arguments", async () => {
      mockAddBead.mockResolvedValue({ success: true, record: { id: "pb-1" } } as never);

      await adapter.addBead("bead-1", 3);

      expect(mockAddBead).toHaveBeenCalledWith({
        projectId: "proj-1",
        beadId: "bead-1",
        quantityRequired: 3,
        quantityAcquired: 0,
      });
    });

    it("returns { success: true, id: record.id } on success", async () => {
      mockAddBead.mockResolvedValue({ success: true, record: { id: "pb-1" } } as never);

      const result = await adapter.addBead("bead-1", 3);

      expect(result).toEqual({ success: true, id: "pb-1" });
    });

    it("calls refreshFn on success", async () => {
      mockAddBead.mockResolvedValue({ success: true, record: { id: "pb-1" } } as never);

      await adapter.addBead("bead-1", 3);

      expect(refreshFn).toHaveBeenCalledTimes(1);
    });
  });

  describe("addSpecialty", () => {
    it("calls addSpecialtyToProject with correct arguments", async () => {
      mockAddSpecialty.mockResolvedValue({ success: true, record: { id: "ps-1" } } as never);

      await adapter.addSpecialty("item-1", 1);

      expect(mockAddSpecialty).toHaveBeenCalledWith({
        projectId: "proj-1",
        specialtyItemId: "item-1",
        quantityRequired: 1,
        quantityAcquired: 0,
      });
    });

    it("returns { success: true, id: record.id } on success", async () => {
      mockAddSpecialty.mockResolvedValue({ success: true, record: { id: "ps-1" } } as never);

      const result = await adapter.addSpecialty("item-1", 1);

      expect(result).toEqual({ success: true, id: "ps-1" });
    });

    it("calls refreshFn on success", async () => {
      mockAddSpecialty.mockResolvedValue({ success: true, record: { id: "ps-1" } } as never);

      await adapter.addSpecialty("item-1", 1);

      expect(refreshFn).toHaveBeenCalledTimes(1);
    });
  });

  describe("updateQuantity", () => {
    it("maps THREAD to lowercase 'thread'", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 1000);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", { stitchCount: 1000 });
    });

    it("maps BEAD to lowercase 'bead'", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("BEAD", "jb-1", "have", 5);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("jb-1", "bead", { quantityAcquired: 5 });
    });

    it("maps SPECIALTY to lowercase 'specialty'", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("SPECIALTY", "js-1", "need", 2);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("js-1", "specialty", {
        quantityRequired: 2,
      });
    });

    it("sends a bead's need with no typed mark, which only a thread line can hold", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("BEAD", "jb-1", "need", 4);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("jb-1", "bead", { quantityRequired: 4 });
    });

    it("maps field 'stitchCount' to { stitchCount: value }", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 750);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", { stitchCount: 750 });
    });

    it("maps field 'need' to { quantityRequired: value, isNeedOverridden: true }", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("THREAD", "jt-1", "need", 4);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
        quantityRequired: 4,
        isNeedOverridden: true,
      });
    });

    it("maps field 'have' to { quantityAcquired: value }", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("THREAD", "jt-1", "have", 3);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", { quantityAcquired: 3 });
    });

    it("calls refreshFn on success", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 500);

      expect(refreshFn).toHaveBeenCalledTimes(1);
    });

    it("does NOT call refreshFn on failure", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: false, error: "Not found" });

      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 500);

      expect(refreshFn).not.toHaveBeenCalled();
    });
  });

  describe("updateQuantity recalculation", () => {
    it("sends both stitchCount AND recalculated quantityRequired when updating stitchCount on a non-overridden thread row", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      // Set up rows so the adapter knows about isNeedOverridden
      adapter.setRows([
        {
          id: "jt-1",
          supplyId: "supply-1",
          type: "THREAD",
          code: "310",
          name: "Black",
          brandName: "DMC",
          lineName: null,
          hexColor: "#000000",
          stitchCount: 500,
          need: 2,
          have: 0,
          isNeedOverridden: false,
          line: DMC_LINE,
        },
      ]);

      adapter.setCalcParams({ fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 });

      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 1000);

      // calculateSkeins({ stitchCount: 1000, strandCount: 2, fabricCount: 14, overCount: 1, wastePercent: 20 })
      // = ceil(1000 * 2 * 1.2 / (14 * 273)) = ceil(2400 / 3822) = ceil(0.628) = 1
      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
        stitchCount: 1000,
        quantityRequired: 1,
      });
    });

    it("sends quantityRequired 1, never 0, when a thread's stitch count is set to 0", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });
      adapter.setRows([
        {
          id: "jt-1",
          supplyId: "supply-1",
          type: "THREAD",
          code: "310",
          name: "Black",
          brandName: "DMC",
          lineName: null,
          hexColor: "#000000",
          stitchCount: 500,
          need: 2,
          have: 0,
          isNeedOverridden: false,
          line: DMC_LINE,
        },
      ]);
      adapter.setCalcParams({ fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 });

      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 0);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
        stitchCount: 0,
        quantityRequired: 1,
      });
    });

    it("does NOT recalculate when updating stitchCount on an overridden thread row", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      adapter.setRows([
        {
          id: "jt-1",
          supplyId: "supply-1",
          type: "THREAD",
          code: "310",
          name: "Black",
          brandName: "DMC",
          lineName: null,
          hexColor: "#000000",
          stitchCount: 500,
          need: 10,
          have: 0,
          isNeedOverridden: true,
          line: DMC_LINE,
        },
      ]);

      adapter.setCalcParams({ fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 });

      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 1000);

      // Should send just stitchCount, no quantityRequired
      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
        stitchCount: 1000,
      });
    });

    describe("the row's own line", () => {
      function threadRow(line: SkeinLine | null) {
        return {
          id: "jt-1",
          supplyId: "supply-1",
          type: "THREAD" as const,
          code: "002",
          name: "Gold",
          brandName: "Kreinik",
          lineName: null,
          hexColor: "#FFD700",
          stitchCount: 0,
          need: 1,
          have: 0,
          isNeedOverridden: false,
          line,
        };
      }

      beforeEach(() => {
        mockUpdateQuantity.mockResolvedValue({ success: true });
        adapter.setCalcParams({ fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 });
      });

      it("sends quantityRequired null, never 1, when a stitch count lands on a line whose length is unknown", async () => {
        adapter.setRows([threadRow(UNKNOWN_LINE)]);

        await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 5000);

        expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
          stitchCount: 5000,
          quantityRequired: null,
        });
      });

      it("works the need out from a DMC line's 8 m six-strand skein", async () => {
        adapter.setRows([threadRow(DMC_LINE)]);

        await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 5000);

        // ceil(5000 * 2 * 1.2 / (14 * 273)) = ceil(3.14) = 4
        expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
          stitchCount: 5000,
          quantityRequired: 4,
        });
      });

      it("ignores the strand count on a line used whole: 5000 stitches on a 10 m spool need 9", async () => {
        adapter.setRows([threadRow(USED_WHOLE_10M_LINE)]);

        await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 5000);

        // ceil(5000 * 6 * 1.2 / (14 * 315)) = ceil(8.16) = 9 -- two strands would have said 3
        expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
          stitchCount: 5000,
          quantityRequired: 9,
        });
      });

      it("keeps quantityRequired 1 for a stitch count of 0, even on a line whose length is unknown", async () => {
        adapter.setRows([threadRow(UNKNOWN_LINE)]);

        await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 0);

        expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
          stitchCount: 0,
          quantityRequired: 1,
        });
      });

      it("still lets a need be typed by hand on a line whose length is unknown", async () => {
        adapter.setRows([threadRow(UNKNOWN_LINE)]);

        await adapter.updateQuantity("THREAD", "jt-1", "need", 3);

        expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
          quantityRequired: 3,
          isNeedOverridden: true,
        });
      });
    });
  });

  describe("backToCalculated", () => {
    it("saves the calculator's figure and clears the mark in one write", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      const result = await adapter.backToCalculated("jt-1", 23);

      expect(result).toEqual({ success: true });
      expect(mockUpdateQuantity).toHaveBeenCalledTimes(1);
      expect(mockUpdateQuantity).toHaveBeenCalledWith("jt-1", "thread", {
        quantityRequired: 23,
        isNeedOverridden: false,
      });
    });

    it("works a stitch count saved straight afterwards out, before any refresh", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });
      adapter.setCalcParams({ fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 });
      adapter.setRows([
        {
          id: "jt-1",
          supplyId: "supply-1",
          type: "THREAD",
          code: "310",
          name: "Black",
          brandName: "DMC",
          lineName: null,
          hexColor: "#000000",
          stitchCount: 500,
          need: 10,
          have: 0,
          isNeedOverridden: true,
          line: DMC_LINE,
        },
      ]);

      await adapter.backToCalculated("jt-1", 1);
      await adapter.updateQuantity("THREAD", "jt-1", "stitchCount", 33678);

      expect(mockUpdateQuantity).toHaveBeenLastCalledWith("jt-1", "thread", {
        stitchCount: 33678,
        quantityRequired: threadNeed(
          33678,
          { fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 },
          DMC_LINE,
        ),
      });
    });

    it("calls refreshFn on success", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: true });

      await adapter.backToCalculated("jt-1", 23);

      expect(refreshFn).toHaveBeenCalledOnce();
    });

    it("returns the error and does NOT call refreshFn on failure", async () => {
      mockUpdateQuantity.mockResolvedValue({ success: false, error: "Supply not found" });

      const result = await adapter.backToCalculated("jt-1", 23);

      expect(result).toEqual({ success: false, error: "Supply not found" });
      expect(refreshFn).not.toHaveBeenCalled();
    });
  });

  describe("remove", () => {
    it("calls removeProjectThread for THREAD type", async () => {
      mockRemoveThread.mockResolvedValue({ success: true });

      await adapter.remove("THREAD", "jt-1");

      expect(mockRemoveThread).toHaveBeenCalledWith("jt-1");
    });

    it("calls removeProjectBead for BEAD type", async () => {
      mockRemoveBead.mockResolvedValue({ success: true });

      await adapter.remove("BEAD", "jb-1");

      expect(mockRemoveBead).toHaveBeenCalledWith("jb-1");
    });

    it("calls removeProjectSpecialty for SPECIALTY type", async () => {
      mockRemoveSpecialty.mockResolvedValue({ success: true });

      await adapter.remove("SPECIALTY", "js-1");

      expect(mockRemoveSpecialty).toHaveBeenCalledWith("js-1");
    });

    it("calls refreshFn on success", async () => {
      mockRemoveThread.mockResolvedValue({ success: true });

      await adapter.remove("THREAD", "jt-1");

      expect(refreshFn).toHaveBeenCalledTimes(1);
    });

    it("does NOT call refreshFn on failure", async () => {
      mockRemoveThread.mockResolvedValue({ success: false, error: "Not found" });

      await adapter.remove("THREAD", "jt-1");

      expect(refreshFn).not.toHaveBeenCalled();
    });
  });

  describe("searchSupplies", () => {
    it("calls getThreads for THREAD type", async () => {
      mockGetThreads.mockResolvedValue([]);

      await adapter.searchSupplies("THREAD", "310");

      expect(mockGetThreads).toHaveBeenCalledWith(undefined, undefined, "310");
    });

    it("keeps a colour with no published value as null, never a blank string", async () => {
      mockGetThreads.mockResolvedValue([
        {
          id: "t-k",
          colorCode: "002",
          colorName: "Gold",
          hexColor: null,
          brandId: "brand-k",
          brand: { id: "brand-k", name: "Kreinik" },
          line: createMockThreadLine(),
        },
      ] as never);

      const [result] = await adapter.searchSupplies("THREAD", "002");

      expect(result.hexColor).toBeNull();
    });

    it("carries a discontinued thread's mark and note into its result", async () => {
      mockGetThreads.mockResolvedValue([
        {
          id: "t-3887",
          colorCode: "3887",
          colorName: "Ultra Light Lavender",
          hexColor: "#C8C8F0",
          discontinued: true,
          substituteNote: "Usual swap: 3837 or 208",
          brandId: "brand-1",
          brand: { id: "brand-1", name: "DMC" },
          line: createMockThreadLine(),
        },
      ] as never);

      const [result] = await adapter.searchSupplies("THREAD", "3887");

      expect(result).toMatchObject({
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      });
    });

    it("carries a discontinued bead's mark and note into its result", async () => {
      mockGetBeads.mockResolvedValue([
        {
          ...createMockBead({ id: "b-02044", productCode: "02044", colorName: "Allspice" }),
          discontinued: true,
          substituteNote: "Try 02038",
          brand: { id: "brand-2", name: "Mill Hill" },
        },
      ] as never);

      const [result] = await adapter.searchSupplies("BEAD", "02044");

      expect(result).toMatchObject({ discontinued: true, substituteNote: "Try 02038" });
    });

    it("calls getBeads for BEAD type", async () => {
      mockGetBeads.mockResolvedValue([]);

      await adapter.searchSupplies("BEAD", "Mill");

      expect(mockGetBeads).toHaveBeenCalledWith("Mill");
    });

    it("calls getSpecialtyItems for SPECIALTY type", async () => {
      mockGetSpecialtyItems.mockResolvedValue([]);

      await adapter.searchSupplies("SPECIALTY", "Gold");

      expect(mockGetSpecialtyItems).toHaveBeenCalledWith("Gold");
    });

    it("transforms ThreadWithBrand to SupplySearchResult", async () => {
      mockGetThreads.mockResolvedValue([
        {
          id: "t-1",
          colorCode: "310",
          colorName: "Black",
          hexColor: "#000000",
          brandId: "brand-1",
          brand: { id: "brand-1", name: "DMC" },
          line: createMockThreadLine(),
        },
      ] as never);

      const results = await adapter.searchSupplies("THREAD", "310");

      expect(results).toEqual<SupplySearchResult[]>([
        {
          id: "t-1",
          type: "THREAD",
          code: "310",
          name: "Black",
          brandName: "DMC",
          lineName: null,
          brandId: "brand-1",
          hexColor: "#000000",
          line: DMC_LINE,
        },
      ]);
    });

    it("transforms BeadWithBrand to SupplySearchResult", async () => {
      mockGetBeads.mockResolvedValue([
        {
          id: "b-1",
          productCode: "00123",
          colorName: "Red",
          hexColor: "#FF0000",
          brandId: "brand-2",
          brand: { id: "brand-2", name: "Mill Hill" },
        },
      ] as never);

      const results = await adapter.searchSupplies("BEAD", "Red");

      expect(results).toEqual<SupplySearchResult[]>([
        {
          id: "b-1",
          type: "BEAD",
          code: "00123",
          name: "Red",
          brandName: "Mill Hill",
          lineName: null,
          brandId: "brand-2",
          hexColor: "#FF0000",
          line: null,
        },
      ]);
    });

    it("transforms SpecialtyItemWithBrand to SupplySearchResult", async () => {
      mockGetSpecialtyItems.mockResolvedValue([
        {
          id: "s-1",
          productCode: "K001",
          colorName: "Gold Braid",
          hexColor: "#FFD700",
          brandId: "brand-3",
          brand: { id: "brand-3", name: "Kreinik" },
        },
      ] as never);

      const results = await adapter.searchSupplies("SPECIALTY", "Gold");

      expect(results).toEqual<SupplySearchResult[]>([
        {
          id: "s-1",
          type: "SPECIALTY",
          code: "K001",
          name: "Gold Braid",
          brandName: "Kreinik",
          lineName: null,
          brandId: "brand-3",
          hexColor: "#FFD700",
          line: null,
        },
      ]);
    });

    it("names the line of a thread in a several-line brand, so two 002s can be told apart", async () => {
      mockGetThreads.mockResolvedValue([
        {
          id: "t-vf4",
          colorCode: "002",
          colorName: "Gold",
          hexColor: "#C9A43A",
          brandId: "brand-k",
          brand: { id: "brand-k", name: "Kreinik" },
          line: createMockThreadLine({ name: "Very Fine #4 Braid" }),
        },
        {
          id: "t-f8",
          colorCode: "002",
          colorName: "Gold",
          hexColor: "#C9A43A",
          brandId: "brand-k",
          brand: { id: "brand-k", name: "Kreinik" },
          line: createMockThreadLine({ name: "Fine #8 Braid" }),
        },
      ] as never);

      const results = await adapter.searchSupplies("THREAD", "002");

      expect(results.map((r) => r.lineName)).toEqual(["Very Fine #4 Braid", "Fine #8 Braid"]);
    });

    it("names a bead's line from the bead itself", async () => {
      mockGetBeads.mockResolvedValue([
        {
          id: "b-557",
          productCode: "00557",
          colorName: "Gold",
          hexColor: "#C9A43A",
          brandId: "brand-2",
          brand: { id: "brand-2", name: "Mill Hill" },
          line: "Glass Seed",
        },
      ] as never);

      const [result] = await adapter.searchSupplies("BEAD", "557");

      expect(result.lineName).toBe("Glass Seed");
    });

    it("returns empty array when server action returns empty array", async () => {
      mockGetThreads.mockResolvedValue([]);

      const results = await adapter.searchSupplies("THREAD", "nonexistent");

      expect(results).toEqual([]);
    });
  });

  describe("createSupply", () => {
    it("calls createAndAddThread for THREAD type with correct arguments", async () => {
      mockCreateAndAddThread.mockResolvedValue({
        success: true,
        record: {
          thread: {
            id: "new-t-1",
            colorCode: "CT1",
            colorName: "Custom Thread",
            hexColor: "#FF00FF",
            brandId: "brand-1",
            brand: { id: "brand-1", name: "DMC" },
            line: createMockThreadLine(),
          },
          link: { id: "pt-new" },
        },
      } as never);

      await adapter.createSupply("THREAD", {
        name: "Custom Thread",
        code: "CT1",
        brandId: "brand-1",
        brandName: "DMC",
        hexColor: "#FF00FF",
        colorFamily: "PURPLE",
      });

      expect(mockCreateAndAddThread).toHaveBeenCalledWith({
        projectId: "proj-1",
        name: "Custom Thread",
        colorCode: "CT1",
        hexColor: "#FF00FF",
        brandId: "brand-1",
        colorFamily: "PURPLE",
      });
    });

    it("sends the line chosen in a several-line brand to createAndAddThread", async () => {
      mockCreateAndAddThread.mockResolvedValue({
        success: true,
        record: {
          thread: {
            id: "new-t-2",
            colorCode: "091",
            colorName: "Star Yellow",
            hexColor: DEFAULT_SUPPLY_HEX,
            brandId: "brand-kt",
            brand: { id: "brand-kt", name: "Kreinik" },
            line: createMockThreadLine({ id: "line-r", name: '1/16" Ribbon' }),
          },
          link: { id: "pt-new-2" },
        },
      } as never);

      const created = await adapter.createSupply("THREAD", {
        name: "Star Yellow",
        code: "091",
        brandId: "brand-kt",
        brandName: "Kreinik",
        lineId: "line-r",
        hexColor: DEFAULT_SUPPLY_HEX,
        colorFamily: "YELLOW",
      });

      expect(mockCreateAndAddThread).toHaveBeenCalledWith(
        expect.objectContaining({ brandId: "brand-kt", lineId: "line-r" }),
      );
      expect(created).toMatchObject({ brandName: "Kreinik", lineName: '1/16" Ribbon' });
    });

    it("calls createAndAddBead for BEAD type with correct arguments", async () => {
      mockCreateAndAddBead.mockResolvedValue({
        success: true,
        record: {
          bead: {
            id: "new-b-1",
            productCode: "B01",
            colorName: "Custom Bead",
            hexColor: DEFAULT_SUPPLY_HEX,
            brandId: "brand-2",
            brand: { id: "brand-2", name: "Mill Hill" },
          },
          link: { id: "pb-new" },
        },
      } as never);

      await adapter.createSupply("BEAD", {
        name: "Custom Bead",
        code: "B01",
        brandId: "brand-2",
        brandName: "DMC",
        colorFamily: "BLUE",
      });

      expect(mockCreateAndAddBead).toHaveBeenCalledWith({
        projectId: "proj-1",
        name: "Custom Bead",
        code: "B01",
        brandId: "brand-2",
        colorFamily: "BLUE",
      });
    });

    it("calls createAndAddSpecialty for SPECIALTY type with correct arguments", async () => {
      mockCreateAndAddSpecialty.mockResolvedValue({
        success: true,
        record: {
          item: {
            id: "new-s-1",
            productCode: "S01",
            colorName: "Custom Specialty",
            hexColor: DEFAULT_SUPPLY_HEX,
            brandId: "brand-3",
            brand: { id: "brand-3", name: "Kreinik" },
          },
          link: { id: "ps-new" },
        },
      } as never);

      await adapter.createSupply("SPECIALTY", {
        name: "Custom Specialty",
        code: "S01",
        brandId: "brand-3",
        brandName: "DMC",
      });

      expect(mockCreateAndAddSpecialty).toHaveBeenCalledWith({
        projectId: "proj-1",
        name: "Custom Specialty",
        code: "S01",
        brandId: "brand-3",
      });
    });

    it("transforms created thread record to SupplySearchResult", async () => {
      mockCreateAndAddThread.mockResolvedValue({
        success: true,
        record: {
          thread: {
            id: "new-t-1",
            colorCode: "CT1",
            colorName: "Custom Thread",
            hexColor: "#FF00FF",
            brandId: "brand-1",
            brand: { id: "brand-1", name: "DMC" },
            line: createMockThreadLine({
              skeinLengthMm: null,
              strandStructure: null,
              cutLengthInches: null,
            }),
          },
          link: { id: "pt-new" },
        },
      } as never);

      const result = await adapter.createSupply("THREAD", {
        name: "Custom Thread",
        code: "CT1",
        brandId: "brand-1",
        brandName: "DMC",
        hexColor: "#FF00FF",
        colorFamily: "PURPLE",
      });

      expect(result).toEqual<SupplySearchResult>({
        id: "new-t-1",
        type: "THREAD",
        code: "CT1",
        name: "Custom Thread",
        brandName: "DMC",
        lineName: null,
        brandId: "brand-1",
        hexColor: "#FF00FF",
        line: UNKNOWN_LINE,
      });
    });

    it("calls refreshFn on success", async () => {
      mockCreateAndAddThread.mockResolvedValue({
        success: true,
        record: {
          thread: {
            id: "new-t-1",
            colorCode: "CT1",
            colorName: "Custom Thread",
            hexColor: "#FF00FF",
            brandId: "brand-1",
            brand: { id: "brand-1", name: "DMC" },
            line: createMockThreadLine(),
          },
          link: { id: "pt-new" },
        },
      } as never);

      await adapter.createSupply("THREAD", {
        name: "Custom Thread",
        code: "CT1",
        brandId: "brand-1",
        brandName: "DMC",
        hexColor: "#FF00FF",
        colorFamily: "PURPLE",
      });

      expect(refreshFn).toHaveBeenCalledTimes(1);
    });

    it("refuses a thread or bead with no colour family, without calling the action", async () => {
      await expect(
        adapter.createSupply("THREAD", {
          name: "No Family",
          code: "X",
          brandId: "brand-1",
          brandName: "DMC",
        }),
      ).rejects.toThrow("Color family is required");
      await expect(
        adapter.createSupply("BEAD", {
          name: "No Family",
          code: "X",
          brandId: "brand-1",
          brandName: "DMC",
        }),
      ).rejects.toThrow("Color family is required");

      expect(mockCreateAndAddThread).not.toHaveBeenCalled();
      expect(mockCreateAndAddBead).not.toHaveBeenCalled();
    });

    it("throws on failure", async () => {
      mockCreateAndAddThread.mockResolvedValue({
        success: false,
        error: "Failed to create",
      });

      await expect(
        adapter.createSupply("THREAD", {
          name: "Fail Thread",
          code: "X",
          brandId: "brand-1",
          brandName: "DMC",
          colorFamily: "PURPLE",
        }),
      ).rejects.toThrow("Failed to create");
    });

    it("throws the server's refusal as a SupplyCreateRefused, for each type", async () => {
      const refusal = "DMC already has a colour with no code.";
      mockCreateAndAddThread.mockResolvedValue({ success: false, error: refusal });
      mockCreateAndAddBead.mockResolvedValue({ success: false, error: refusal });
      mockCreateAndAddSpecialty.mockResolvedValue({ success: false, error: refusal });

      for (const type of ["THREAD", "BEAD", "SPECIALTY"] as const) {
        const error = await adapter
          .createSupply(type, {
            name: "X",
            code: "",
            brandId: "b",
            brandName: "DMC",
            colorFamily: "RED",
          })
          .catch((e: unknown) => e);
        expect(error).toBeInstanceOf(SupplyCreateRefused);
        expect((error as Error).message).toBe(refusal);
      }
    });
  });

  describe("Create & Add, then Enter: the figures land on the link the create made", () => {
    function createdThread(line = createMockThreadLine()) {
      mockCreateAndAddThread.mockResolvedValue({
        success: true,
        record: {
          thread: {
            id: "new-t-1",
            colorCode: "CUSTOM",
            colorName: "Soft Moss",
            hexColor: "#6B8E23",
            brandId: "brand-1",
            brand: { id: "brand-1", name: "Danish Thread Co." },
            line,
          },
          link: { id: "pt-new" },
        },
      } as never);
      return adapter.createSupply("THREAD", {
        name: "Soft Moss",
        code: "",
        brandId: "brand-1",
        brandName: "DMC",
        colorFamily: "GREEN",
      });
    }

    beforeEach(() => {
      mockUpdateQuantity.mockResolvedValue({ success: true });
      mockAddThread.mockResolvedValue({ success: true, record: { id: "pt-other" } } as never);
    });

    it("addThread for a just-created thread updates its link and never adds a second", async () => {
      await createdThread();

      const result = await adapter.addThread("new-t-1", 5000, 3, false);

      expect(result).toEqual({ success: true, id: "pt-new" });
      expect(mockUpdateQuantity).toHaveBeenCalledWith("pt-new", "thread", {
        stitchCount: 5000,
        quantityRequired: 3,
        isNeedOverridden: false,
      });
      expect(mockAddThread).not.toHaveBeenCalled();
    });

    it("addThread for a just-created thread whose need is unknown saves the need as unknown", async () => {
      await createdThread(createMockThreadLine(UNKNOWN_LINE));

      await adapter.addThread("new-t-1", 5000, null, false);

      expect(mockUpdateQuantity).toHaveBeenCalledWith("pt-new", "thread", {
        stitchCount: 5000,
        quantityRequired: null,
        isNeedOverridden: false,
      });
    });

    it("addBead for a just-created bead updates its link with the typed need", async () => {
      mockCreateAndAddBead.mockResolvedValue({
        success: true,
        record: {
          bead: {
            id: "new-b-1",
            productCode: "CUSTOM",
            colorName: "Seed Bead",
            hexColor: DEFAULT_SUPPLY_HEX,
            brandId: "brand-2",
            brand: { id: "brand-2", name: "Mill Hill" },
          },
          link: { id: "pb-new" },
        },
      } as never);
      await adapter.createSupply("BEAD", {
        name: "Seed Bead",
        code: "",
        brandId: "brand-2",
        brandName: "DMC",
        colorFamily: "BLUE",
      });

      const result = await adapter.addBead("new-b-1", 4);

      expect(result).toEqual({ success: true, id: "pb-new" });
      expect(mockUpdateQuantity).toHaveBeenCalledWith("pb-new", "bead", { quantityRequired: 4 });
      expect(mockAddBead).not.toHaveBeenCalled();
    });

    it("addSpecialty for a just-created item updates its link with the typed need", async () => {
      mockCreateAndAddSpecialty.mockResolvedValue({
        success: true,
        record: {
          item: {
            id: "new-s-1",
            productCode: "CUSTOM",
            colorName: "Ribbon",
            hexColor: DEFAULT_SUPPLY_HEX,
            brandId: "brand-3",
            brand: { id: "brand-3", name: "Kreinik" },
          },
          link: { id: "ps-new" },
        },
      } as never);
      await adapter.createSupply("SPECIALTY", {
        name: "Ribbon",
        code: "",
        brandId: "brand-3",
        brandName: "DMC",
      });

      const result = await adapter.addSpecialty("new-s-1", 2);

      expect(result).toEqual({ success: true, id: "ps-new" });
      expect(mockUpdateQuantity).toHaveBeenCalledWith("ps-new", "specialty", {
        quantityRequired: 2,
      });
      expect(mockAddSpecialty).not.toHaveBeenCalled();
    });

    it("a failed update keeps the link, so a retry updates it again", async () => {
      await createdThread();
      mockUpdateQuantity.mockResolvedValueOnce({
        success: false,
        error: "Failed to update supply quantity",
      });

      const first = await adapter.addThread("new-t-1", 5000, 3, false);
      const second = await adapter.addThread("new-t-1", 5000, 3, false);

      expect(first).toEqual({ success: false, error: "Failed to update supply quantity" });
      expect(second).toEqual({ success: true, id: "pt-new" });
      expect(mockUpdateQuantity).toHaveBeenCalledTimes(2);
      expect(mockAddThread).not.toHaveBeenCalled();
    });

    it("a link that has gone elsewhere is forgotten, and the add goes through as an ordinary add", async () => {
      await createdThread();
      mockUpdateQuantity.mockResolvedValueOnce({ success: false, error: "Supply not found" });

      const result = await adapter.addThread("new-t-1", 5000, 3, false);

      expect(result).toEqual({ success: true, id: "pt-other" });
      expect(mockAddThread).toHaveBeenCalledWith({
        projectId: "proj-1",
        threadId: "new-t-1",
        stitchCount: 5000,
        quantityRequired: 3,
        quantityAcquired: 0,
        isNeedOverridden: false,
      });
    });

    it("once the figures are saved, a later add of the same thread is an ordinary add", async () => {
      await createdThread();
      await adapter.addThread("new-t-1", 5000, 3, false);

      await adapter.addThread("new-t-1", 100, 1, false);

      expect(mockAddThread).toHaveBeenCalledTimes(1);
    });

    it("removing the created row forgets its link, so adding it back makes a new one", async () => {
      await createdThread();
      mockRemoveThread.mockResolvedValue({ success: true });
      await adapter.remove("THREAD", "pt-new");

      await adapter.addThread("new-t-1", 5000, 3, false);

      expect(mockAddThread).toHaveBeenCalledTimes(1);
      expect(mockUpdateQuantity).not.toHaveBeenCalled();
    });

    it("Create & Add with a stitch count, then Enter, leaves one link holding that count", async () => {
      mockCreateAndAddThread.mockResolvedValue({
        success: true,
        record: {
          thread: {
            id: "new-t-1",
            colorCode: "CUSTOM",
            colorName: "Soft Moss",
            hexColor: "#6B8E23",
            brandId: "brand-1",
            brand: { id: "brand-1", name: "Danish Thread Co." },
            line: createMockThreadLine(UNKNOWN_LINE),
          },
          link: { id: "pt-new" },
        },
      } as never);
      const { result } = renderHook(() =>
        useSupplyTable(adapter, { ...DEFAULT_CALC_PARAMS }, new Set<string>()),
      );

      await act(async () => {
        await result.current.handleCreateSupply({
          name: "Soft Moss",
          code: "",
          brandId: "brand-1",
          brandName: "DMC",
          colorFamily: "GREEN",
        });
      });
      act(() => {
        result.current.setStitchCount(5000);
      });
      let commit: Awaited<ReturnType<typeof result.current.commitRow>> | undefined;
      await act(async () => {
        commit = await result.current.commitRow();
      });

      expect(commit).toMatchObject({ success: true, newId: "pt-new" });
      expect(mockCreateAndAddThread).toHaveBeenCalledTimes(1);
      expect(mockAddThread).not.toHaveBeenCalled();
      expect(mockUpdateQuantity).toHaveBeenCalledTimes(1);
      expect(mockUpdateQuantity).toHaveBeenCalledWith("pt-new", "thread", {
        stitchCount: 5000,
        quantityRequired: null,
        isNeedOverridden: false,
      });
    });
  });

  describe("loadThreadBrands", () => {
    it("lists the thread brands with their lines, leaving out bead and specialty brands", async () => {
      const kreinik = createMockSupplyBrandWithLines({
        id: "brand-kt",
        name: "Kreinik",
        threadLines: [createMockThreadLine({ id: "line-4", name: "Very Fine #4 Braid" })],
      });
      const millHill = createMockSupplyBrandWithLines({
        id: "brand-mh",
        name: "Mill Hill",
        supplyType: "BEAD",
      });
      mockGetSupplyBrands.mockResolvedValue([
        { ...kreinik, _count: { threads: 3, beads: 0, specialtyItems: 0 } },
        { ...millHill, _count: { threads: 0, beads: 22, specialtyItems: 0 } },
      ] as never);

      const brands = await adapter.loadThreadBrands();

      expect(brands.map((b) => b.name)).toEqual(["Kreinik"]);
      expect(brands[0].threadLines.map((l) => l.id)).toEqual(["line-4"]);
    });
  });
});
