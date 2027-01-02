import { describe, it, expect, beforeEach, vi } from "vitest";
import { DEFAULT_CALC_PARAMS } from "@/components/features/supply-table/types";
import type { ChartFormValues } from "./use-chart-form";

// Will import from implementation file once created
// import { saveDraft, loadDraft, clearDraft, DRAFT_KEY } from "./use-draft-persistence";

function createDefaultValues(): ChartFormValues {
  return {
    name: "",
    designerId: null,
    seriesId: null,
    coverImageUrl: null,
    coverThumbnailUrl: null,
    uploadedFiles: [],
    stitchesWide: 0,
    stitchesHigh: 0,
    stitchCount: 0,
    stitchCountApproximate: false,
    genreIds: [],
    isPaperChart: false,
    isFormalKit: false,
    kitColorCount: null,
    isSAL: false,
    partsExpected: null,
    notes: "",
    status: "UNSTARTED" as ChartFormValues["status"],
    storageLocationId: null,
    stitchingAppId: null,
    fabricId: null,
    plannedFabricCount: null,
    needsOnionSkinning: false,
    startDate: "",
    finishDate: "",
    ffoDate: "",
    wantToStartNext: false,
    preferredStartSeason: null,
    startingStitches: 0,
    sharesWith: null,
  };
}

function createDraftValues(overrides: Partial<ChartFormValues> = {}): ChartFormValues {
  return {
    ...createDefaultValues(),
    name: "My Test Chart",
    designerId: "designer-1",
    stitchesWide: 150,
    stitchesHigh: 200,
    stitchCount: 30000,
    genreIds: ["genre-1", "genre-2"],
    isPaperChart: true,
    storageLocationId: "storage-1",
    stitchingAppId: "app-1",
    notes: "Test notes",
    ...overrides,
  };
}

const DRAFT_KEY = "chart-draft";

describe("use-draft-persistence", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("saveDraft", () => {
    it("stores JSON string at key 'chart-draft' in localStorage", async () => {
      const { saveDraft } = await import("./use-draft-persistence");
      const values = createDraftValues();
      saveDraft(values);
      const stored = localStorage.getItem(DRAFT_KEY);
      expect(stored).not.toBeNull();
      expect(JSON.parse(stored!)).toEqual(values);
    });

    it("silently fails when localStorage.setItem throws (quota exceeded)", async () => {
      const { saveDraft } = await import("./use-draft-persistence");
      const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("QuotaExceededError");
      });

      // Should NOT throw
      expect(() => saveDraft(createDraftValues())).not.toThrow();
      setItemSpy.mockRestore();
    });
  });

  describe("loadDraft", () => {
    it("returns null when no draft exists in localStorage", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const result = loadDraft(createDefaultValues(), [], [], []);
      expect(result).toBeNull();
    });

    it("returns parsed ChartFormValues when valid draft exists", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const draft = createDraftValues();
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraft(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result).not.toBeNull();
      expect(result!.name).toBe("My Test Chart");
      expect(result!.stitchesWide).toBe(150);
      expect(result!.genreIds).toEqual(["genre-1", "genre-2"]);
    });

    it("nulls out designerId when ID is not in validDesignerIds", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const draft = createDraftValues({ designerId: "deleted-designer" });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraft(
        createDefaultValues(),
        ["designer-1", "designer-2"], // does NOT include "deleted-designer"
        ["storage-1"],
        ["app-1"],
      );

      expect(result).not.toBeNull();
      expect(result!.designerId).toBeNull();
    });

    it("nulls out storageLocationId when ID is not in validStorageIds", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const draft = createDraftValues({ storageLocationId: "deleted-storage" });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraft(
        createDefaultValues(),
        ["designer-1"],
        ["storage-1", "storage-2"], // does NOT include "deleted-storage"
        ["app-1"],
      );

      expect(result).not.toBeNull();
      expect(result!.storageLocationId).toBeNull();
    });

    it("nulls out stitchingAppId when ID is not in validAppIds", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const draft = createDraftValues({ stitchingAppId: "deleted-app" });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraft(
        createDefaultValues(),
        ["designer-1"],
        ["storage-1"],
        ["app-1", "app-2"], // does NOT include "deleted-app"
      );

      expect(result).not.toBeNull();
      expect(result!.stitchingAppId).toBeNull();
    });

    it("nulls out fabricId when ID is not in validFabricIds", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const draft = createDraftValues({ fabricId: "deleted-fabric" });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraft(
        createDefaultValues(),
        ["designer-1"],
        ["storage-1"],
        ["app-1"],
        ["fabric-1", "fabric-2"],
      );

      expect(result).not.toBeNull();
      expect(result!.fabricId).toBeNull();
    });

    it("preserves designerId when ID IS in validDesignerIds", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const draft = createDraftValues({ designerId: "designer-1" });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraft(
        createDefaultValues(),
        ["designer-1", "designer-2"],
        ["storage-1"],
        ["app-1"],
      );

      expect(result).not.toBeNull();
      expect(result!.designerId).toBe("designer-1");
    });

    it("returns null when localStorage contains invalid JSON", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      localStorage.setItem(DRAFT_KEY, "not valid json {{{");

      const result = loadDraft(createDefaultValues(), [], [], []);
      expect(result).toBeNull();
    });

    it("merges with defaults so a draft missing new fields gets default values", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      // Simulate an old draft that was saved before 'startingStitches' field existed
      const partialDraft = {
        name: "Old Draft",
        designerId: null,
        stitchesWide: 100,
        // Missing many fields that exist in ChartFormValues
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(partialDraft));

      const defaults = createDefaultValues();
      const result = loadDraft(defaults, [], [], []);

      expect(result).not.toBeNull();
      // Overridden fields from draft
      expect(result!.name).toBe("Old Draft");
      expect(result!.stitchesWide).toBe(100);
      // Missing fields from draft get defaults
      expect(result!.startingStitches).toBe(0);
      expect(result!.genreIds).toEqual([]);
      expect(result!.isPaperChart).toBe(false);
      expect(result!.wantToStartNext).toBe(false);
    });

    it("silently returns null when localStorage.getItem throws", async () => {
      const { loadDraft } = await import("./use-draft-persistence");
      const getItemSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new DOMException("SecurityError");
      });

      const result = loadDraft(createDefaultValues(), [], [], []);
      expect(result).toBeNull();
      getItemSpy.mockRestore();
    });
  });

  describe("clearDraft", () => {
    it("removes 'chart-draft' key from localStorage", async () => {
      const { clearDraft } = await import("./use-draft-persistence");
      localStorage.setItem(DRAFT_KEY, "some-data");
      expect(localStorage.getItem(DRAFT_KEY)).toBe("some-data");

      clearDraft();
      expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
    });

    it("silently fails when localStorage.removeItem throws", async () => {
      const { clearDraft } = await import("./use-draft-persistence");
      const removeItemSpy = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
        throw new DOMException("SecurityError");
      });

      expect(() => clearDraft()).not.toThrow();
      removeItemSpy.mockRestore();
    });
  });

  describe("DRAFT_KEY", () => {
    it("exports DRAFT_KEY as 'chart-draft'", async () => {
      const { DRAFT_KEY: key } = await import("./use-draft-persistence");
      expect(key).toBe("chart-draft");
    });
  });

  describe("saveDraftV2", () => {
    it("answers whether the browser kept the draft", async () => {
      const { saveDraftV2 } = await import("./use-draft-persistence");
      const form = createDefaultValues();

      expect(saveDraftV2(form, [], DEFAULT_CALC_PARAMS)).toBe(true);

      const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("full", "QuotaExceededError");
      });
      expect(saveDraftV2(form, [], DEFAULT_CALC_PARAMS)).toBe(false);
      setItem.mockRestore();
    });

    it("stores version 2 format with form + supplies + calcParams", async () => {
      const { saveDraftV2 } = await import("./use-draft-persistence");
      const form = createDraftValues();
      const supplies = [
        {
          id: "row-1",
          supplyId: "t1",
          type: "THREAD" as const,
          code: "310",
          name: "Black",
          brandName: "DMC",
          lineName: null,
          hexColor: "#000000",
          stitchCount: 500,
          need: 2,
          have: 0,
          isNeedOverridden: false,
          line: {
            skeinLengthMm: 8000,
            strandStructure: "SIX_STRAND" as const,
            cutLengthInches: 24,
          },
        },
      ];
      const calcParams = {
        fabricCount: 16,
        strandCount: 2 as const,
        overCount: 1 as const,
        wastePercent: 20,
      };

      saveDraftV2(form, supplies, calcParams);

      const stored = localStorage.getItem(DRAFT_KEY);
      expect(stored).not.toBeNull();
      const parsed = JSON.parse(stored!);
      expect(parsed.version).toBe(2);
      expect(parsed.form).toEqual(form);
      expect(parsed.supplies).toEqual(supplies);
      expect(parsed.calcParams).toEqual(calcParams);
    });
  });

  describe("loadDraftV2", () => {
    it("returns null when no draft exists", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const result = loadDraftV2(createDefaultValues(), [], [], []);
      expect(result).toBeNull();
    });

    it("returns DraftV2 shape when v2 draft exists", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const form = createDraftValues();
      const supplies = [
        {
          id: "row-1",
          supplyId: "t1",
          type: "THREAD",
          code: "310",
          name: "Black",
          brandName: "DMC",
          hexColor: "#000000",
          stitchCount: 500,
          need: 2,
          have: 0,
          isNeedOverridden: false,
        },
      ];
      const calcParams = { fabricCount: 16, strandCount: 2, overCount: 1, wastePercent: 20 };
      const draft = { version: 2, form, supplies, calcParams };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result).not.toBeNull();
      expect(result!.form.name).toBe("My Test Chart");
      expect(result!.supplies).toHaveLength(1);
      expect(result!.supplies[0].code).toBe("310");
      expect(result!.calcParams.fabricCount).toBe(16);
    });

    it("restores a row whose colour has no published value", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const supplies = [
        {
          id: "row-1",
          supplyId: "t1",
          type: "THREAD",
          code: "002",
          name: "Gold",
          brandName: "Kreinik",
          hexColor: null,
          stitchCount: 500,
          need: 1,
          have: 0,
          isNeedOverridden: false,
        },
      ];
      const calcParams = { fabricCount: 16, strandCount: 2, overCount: 1, wastePercent: 20 };
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ version: 2, form: createDraftValues(), supplies, calcParams }),
      );

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result!.supplies).toHaveLength(1);
      expect(result!.supplies[0].hexColor).toBeNull();
    });

    it("restores a thread whose need is unknown, with its line, and reads a row saved before rows carried a line as line unknown", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const row = {
        supplyId: "t1",
        type: "THREAD",
        code: "002",
        name: "Gold",
        brandName: "Kreinik",
        hexColor: "#FFD700",
        stitchCount: 5000,
        have: 0,
        isNeedOverridden: false,
      };
      const unknownLine = { skeinLengthMm: null, strandStructure: null, cutLengthInches: null };
      const supplies = [
        { ...row, id: "row-unknown", need: null, line: unknownLine },
        { ...row, id: "row-old", need: 3 },
      ];
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ version: 2, form: createDraftValues(), supplies, calcParams: {} }),
      );

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result!.supplies).toHaveLength(2);
      expect(result!.supplies[0]).toEqual(
        expect.objectContaining({ need: null, line: unknownLine }),
      );
      expect(result!.supplies[1]).toEqual(expect.objectContaining({ need: 3, line: null }));
    });

    it("restores a row's line name, and reads a row saved before rows carried one as no line name", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const row = {
        supplyId: "t1",
        type: "THREAD",
        code: "002",
        name: "Gold",
        brandName: "Kreinik",
        hexColor: "#FFD700",
        stitchCount: 5000,
        need: 2,
        have: 0,
        isNeedOverridden: false,
      };
      const supplies = [
        { ...row, id: "row-named", lineName: "Very Fine #4 Braid" },
        { ...row, id: "row-old" },
        { ...row, id: "row-strange", lineName: 7 },
      ];
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ version: 2, form: createDraftValues(), supplies, calcParams: {} }),
      );

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result!.supplies.map((s) => [s.id, s.lineName])).toEqual([
        ["row-named", "Very Fine #4 Braid"],
        ["row-old", null],
        ["row-strange", null],
      ]);
    });

    it("restores a row's discontinued mark, and reads a row saved before rows carried one as unmarked", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const row = {
        supplyId: "t1",
        type: "THREAD",
        code: "3887",
        name: "Ultra Light Lavender",
        brandName: "DMC",
        hexColor: "#C8C8F0",
        stitchCount: 5000,
        need: 2,
        have: 0,
        isNeedOverridden: false,
      };
      const supplies = [
        {
          ...row,
          id: "row-marked",
          discontinued: true,
          substituteNote: "Usual swap: 3837 or 208",
        },
        { ...row, id: "row-old" },
        { ...row, id: "row-strange", discontinued: "yes", substituteNote: 7 },
        { ...row, id: "row-bead", type: "BEAD", discontinued: true, substituteNote: "Try 02038" },
        { ...row, id: "row-old-bead", type: "BEAD" },
        { ...row, id: "row-specialty", type: "SPECIALTY", discontinued: true, substituteNote: "x" },
      ];
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ version: 2, form: createDraftValues(), supplies, calcParams: {} }),
      );

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result!.supplies.map((s) => [s.id, s.discontinued, s.substituteNote])).toEqual([
        ["row-marked", true, "Usual swap: 3837 or 208"],
        ["row-old", false, null],
        ["row-strange", false, null],
        ["row-bead", true, "Try 02038"],
        ["row-old-bead", false, null],
        ["row-specialty", undefined, undefined],
      ]);
    });

    it("reads a stored line that is empty, missing a field, or carrying a strange value as line unknown", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const row = {
        supplyId: "t1",
        type: "THREAD",
        code: "310",
        name: "Black",
        brandName: "DMC",
        hexColor: "#000000",
        stitchCount: 5000,
        need: 4,
        have: 0,
        isNeedOverridden: false,
      };
      const knownLine = { skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 24 };
      const supplies = [
        { ...row, id: "row-empty", line: {} },
        { ...row, id: "row-no-structure", line: { skeinLengthMm: 8000 } },
        {
          ...row,
          id: "row-saved-before-cuts",
          line: { skeinLengthMm: 8000, strandStructure: "SIX_STRAND" },
        },
        {
          ...row,
          id: "row-text-cut",
          line: { skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: "24" },
        },
        { ...row, id: "row-text-length", line: { skeinLengthMm: "8000", strandStructure: null } },
        { ...row, id: "row-odd-structure", line: { skeinLengthMm: 8000, strandStructure: "TWO" } },
        { ...row, id: "row-known", line: knownLine },
      ];
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ version: 2, form: createDraftValues(), supplies, calcParams: {} }),
      );

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result!.supplies.map((s) => [s.id, s.line])).toEqual([
        ["row-empty", null],
        ["row-no-structure", null],
        ["row-saved-before-cuts", null],
        ["row-text-cut", null],
        ["row-text-length", null],
        ["row-odd-structure", null],
        ["row-known", knownLine],
      ]);
    });

    it("drops a bead row whose need is null: only a thread's need can be unknown", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const bead = {
        id: "row-bead",
        supplyId: "b1",
        type: "BEAD",
        code: "00123",
        name: "Red",
        brandName: "Mill Hill",
        hexColor: "#FF0000",
        stitchCount: 0,
        need: null,
        have: 0,
        isNeedOverridden: false,
        line: null,
      };
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ version: 2, form: createDraftValues(), supplies: [bead], calcParams: {} }),
      );

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result!.supplies).toEqual([]);
    });

    it("handles v1 format (no version field) by wrapping in v2 shape with empty supplies", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const v1Draft = createDraftValues();
      localStorage.setItem(DRAFT_KEY, JSON.stringify(v1Draft));

      const result = loadDraftV2(createDefaultValues(), ["designer-1"], ["storage-1"], ["app-1"]);

      expect(result).not.toBeNull();
      expect(result!.form.name).toBe("My Test Chart");
      expect(result!.supplies).toEqual([]);
      expect(result!.calcParams).toEqual({
        fabricCount: 14,
        strandCount: 2,
        overCount: 1,
        wastePercent: 20,
      });
    });

    it("nulls stale fabricId not in validFabricIds list", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const form = createDraftValues({ fabricId: "deleted-fabric" });
      const draft = {
        version: 2,
        form,
        supplies: [],
        calcParams: { fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 },
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      const result = loadDraftV2(
        createDefaultValues(),
        ["designer-1"],
        ["storage-1"],
        ["app-1"],
        ["fabric-1", "fabric-2"],
      );

      expect(result).not.toBeNull();
      expect(result!.form.fabricId).toBeNull();
    });

    it("returns null for invalid JSON", async () => {
      const { loadDraftV2 } = await import("./use-draft-persistence");
      localStorage.setItem(DRAFT_KEY, "not valid json {{{");
      const result = loadDraftV2(createDefaultValues(), [], [], []);
      expect(result).toBeNull();
    });
  });

  describe("clearDraft with v2", () => {
    it("removes storage item regardless of format", async () => {
      const { clearDraft } = await import("./use-draft-persistence");
      const draft = {
        version: 2,
        form: createDraftValues(),
        supplies: [],
        calcParams: { fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 },
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

      clearDraft();
      expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
    });
  });

  describe("loadDraftV2 — the count a restored draft works at", () => {
    /** 8 m, six strands, 24-inch cuts: 13 cuts × 21 = 273 usable inches a skein. */
    const LINE = { skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 24 };
    const SETTINGS = { strandCount: 2, overCount: 1, wastePercent: 20 };
    /** 20,000 stitches × 2 strands × 1.2: 13 skeins at 14ct, 10 at 18ct, 6 at 30ct. */
    const thread = (need: number) => ({
      id: "row-1",
      supplyId: "t1",
      type: "THREAD",
      code: "310",
      name: "Black",
      brandName: "DMC",
      hexColor: "#000000",
      stitchCount: 20000,
      need,
      have: 0,
      isNeedOverridden: false,
      line: LINE,
    });

    async function restore(draft: {
      form: Partial<ChartFormValues>;
      fabricCount: number;
      need: number;
      validFabricIds?: string[];
    }) {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          version: 2,
          form: { ...createDefaultValues(), ...draft.form },
          supplies: [thread(draft.need)],
          calcParams: { fabricCount: draft.fabricCount, ...SETTINGS },
        }),
      );
      const { loadDraftV2 } = await import("./use-draft-persistence");
      return loadDraftV2(createDefaultValues(), [], [], [], draft.validFabricIds ?? [])!;
    }

    it("keeps a count chosen before the project had a count of its own as that count", async () => {
      const result = await restore({ form: {}, fabricCount: 18, need: 10 });

      expect(result.calcParams.fabricCount).toBe(18);
      expect(result.form.plannedFabricCount).toBe(18);
      expect(result.supplies[0].need).toBe(10);
    });

    it("leaves a draft at the default count with no count of its own", async () => {
      const result = await restore({ form: {}, fabricCount: 14, need: 13 });

      expect(result.form.plannedFabricCount).toBeNull();
      expect(result.calcParams.fabricCount).toBe(14);
    });

    it("puts a count the box does not offer back to the default and works the lines out again", async () => {
      const result = await restore({ form: {}, fabricCount: 15, need: 6 });

      expect(result.calcParams.fabricCount).toBe(14);
      expect(result.form.plannedFabricCount).toBeNull();
      expect(result.supplies[0].need).toBe(13);
    });

    it("goes back to the draft's own count when its fabric has gone, and works the lines out again", async () => {
      const result = await restore({
        form: { fabricId: "gone", plannedFabricCount: 18 },
        fabricCount: 30,
        need: 6,
      });

      expect(result.form.fabricId).toBeNull();
      expect(result.calcParams.fabricCount).toBe(18);
      expect(result.form.plannedFabricCount).toBe(18);
      expect(result.supplies[0].need).toBe(10);
    });

    it("goes back to the default count when a gone fabric's draft had no count of its own", async () => {
      const result = await restore({ form: { fabricId: "gone" }, fabricCount: 32, need: 6 });

      expect(result.calcParams.fabricCount).toBe(14);
      expect(result.form.plannedFabricCount).toBeNull();
      expect(result.supplies[0].need).toBe(13);
    });

    it("leaves a draft whose fabric is still free at the fabric's count", async () => {
      const result = await restore({
        form: { fabricId: "fab-31", plannedFabricCount: 18 },
        fabricCount: 31,
        need: 6,
        validFabricIds: ["fab-31"],
      });

      expect(result.calcParams.fabricCount).toBe(31);
      expect(result.form.plannedFabricCount).toBe(18);
      expect(result.supplies[0].need).toBe(6);
    });

    it("never reworks a need marked as typed", async () => {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          version: 2,
          form: createDefaultValues(),
          supplies: [{ ...thread(4), isNeedOverridden: true }],
          calcParams: { fabricCount: 15, ...SETTINGS },
        }),
      );
      const { loadDraftV2 } = await import("./use-draft-persistence");

      const result = loadDraftV2(createDefaultValues(), [], [], [])!;

      expect(result.supplies[0].need).toBe(4);
    });

    describe("with calculator settings Create would refuse", () => {
      const DEFAULTS = { fabricCount: 14, strandCount: 2, overCount: 1, wastePercent: 20 };

      async function restoreParams(
        calcParams: unknown,
        form: Partial<ChartFormValues> = {},
        validFabricIds: string[] = [],
      ) {
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            version: 2,
            form: { ...createDefaultValues(), ...form },
            supplies: [thread(99)],
            calcParams,
          }),
        );
        const { loadDraftV2 } = await import("./use-draft-persistence");
        return loadDraftV2(createDefaultValues(), [], [], [], validFabricIds)!;
      }

      it.each([
        ["a waste past 50", { ...DEFAULTS, wastePercent: 80 }],
        ["seven strands", { ...DEFAULTS, strandCount: 7 }],
        ["over 3", { ...DEFAULTS, overCount: 3 }],
        ["a setting that is not a number", { ...DEFAULTS, wastePercent: "20" }],
        ["a setting missing", { fabricCount: 14, strandCount: 2, overCount: 1 }],
        ["no settings at all", null],
      ])(
        "goes back to the defaults for %s, and works the lines out at them",
        async (_what, bad) => {
          const result = await restoreParams(bad);

          expect(result.calcParams).toEqual(DEFAULTS);
          expect(result.supplies[0].need).toBe(13);
        },
      );

      it("never clamps: a waste of 80 becomes the default 20, not 50", async () => {
        const result = await restoreParams({ ...DEFAULTS, wastePercent: 80 });

        expect(result.calcParams.wastePercent).toBe(20);
      });

      it("keeps a good fabric count when another setting is refused", async () => {
        const result = await restoreParams(
          { ...DEFAULTS, fabricCount: 18, strandCount: 7 },
          { plannedFabricCount: 18 },
        );

        expect(result.calcParams).toEqual({ ...DEFAULTS, fabricCount: 18 });
        expect(result.supplies[0].need).toBe(10);
      });

      it("works a linked fabric's lines out again when a setting is refused", async () => {
        const result = await restoreParams(
          { ...DEFAULTS, fabricCount: 31, overCount: 3 },
          { fabricId: "fab-31" },
          ["fab-31"],
        );

        expect(result.form.fabricId).toBe("fab-31");
        expect(result.calcParams).toEqual({ ...DEFAULTS, fabricCount: 31 });
        expect(result.supplies[0].need).toBe(6);
      });

      it("lets go of a fabric whose saved count cannot be read, rather than guess it", async () => {
        const result = await restoreParams(
          { ...DEFAULTS, fabricCount: "thirty" },
          { fabricId: "fab-31" },
          ["fab-31"],
        );

        expect(result.form.fabricId).toBeNull();
        expect(result.calcParams).toEqual(DEFAULTS);
      });

      it("drops a project count the box does not offer, which Create would refuse", async () => {
        const result = await restoreParams(DEFAULTS, { plannedFabricCount: 15 });

        expect(result.form.plannedFabricCount).toBeNull();
        expect(result.calcParams.fabricCount).toBe(14);
      });
    });
  });

  describe("loadDraftV2 — what the chart was to share supplies with", () => {
    async function restoredSharing(sharesWith: unknown, validIds: string[] = []) {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          version: 2,
          form: { ...createDraftValues(), sharesWith },
          supplies: [],
          calcParams: DEFAULT_CALC_PARAMS,
        }),
      );
      const { loadDraftV2 } = await import("./use-draft-persistence");
      const shared = validIds.map((id) => ({ id, pieceIds: [] }));
      return loadDraftV2(createDefaultValues(), [], [], [], [], shared)!.form.sharesWith;
    }

    it("keeps new shared projects with the name typed so far, and ones she still has", async () => {
      expect(await restoredSharing({ kind: "new", name: "" })).toEqual({ kind: "new", name: "" });
      expect(await restoredSharing({ kind: "existing", id: "trio" }, ["trio"])).toEqual({
        kind: "existing",
        id: "trio",
      });
    });

    it.each([
      ["shared projects that have gone", { kind: "existing", id: "gone" }],
      ["a draft saved before charts could share", undefined],
      ["anything it cannot read", { kind: "new" }],
    ])("puts it on its own for %s", async (_, sharesWith) => {
      expect(await restoredSharing(sharesWith, ["trio"])).toBeNull();
    });
  });
});
