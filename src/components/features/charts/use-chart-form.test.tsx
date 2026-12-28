import { renderHook, act } from "@/__tests__/test-utils";
import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { useChartForm } from "./use-chart-form";
import {
  createMockChartWithRelations,
  createMockDesigner,
  createMockGenre,
} from "@/__tests__/mocks";
import { createStorageLocation } from "@/lib/actions/storage-location-actions";
import { createStitchingApp } from "@/lib/actions/stitching-app-actions";
import { createSeries } from "@/lib/actions/series-actions";
import { createChart, createChartWithSupplies, updateChart } from "@/lib/actions/chart-actions";
import { toast } from "sonner";

// Mock all server actions the hook imports
vi.mock("@/lib/actions/chart-actions", () => ({
  createChart: vi.fn(),
  createChartWithSupplies: vi.fn(),
  updateChart: vi.fn(),
}));
vi.mock("@/lib/actions/designer-actions", () => ({
  createDesigner: vi.fn(),
}));
vi.mock("@/lib/actions/genre-actions", () => ({
  createGenre: vi.fn(),
}));
vi.mock("@/lib/actions/storage-location-actions", () => ({
  createStorageLocation: vi.fn(),
}));
vi.mock("@/lib/actions/stitching-app-actions", () => ({
  createStitchingApp: vi.fn(),
}));
vi.mock("@/lib/actions/series-actions", () => ({
  createSeries: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

const defaultProps = {
  mode: "create" as const,
  designers: [createMockDesigner()],
  genres: [createMockGenre()],
  storageLocations: [],
  stitchingApps: [],
  onSuccess: vi.fn(),
};

describe("useChartForm inline entity creation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("handleAddStorageLocation", () => {
    it("creates storage location and selects it when name is provided", async () => {
      (createStorageLocation as Mock).mockResolvedValue({
        success: true,
        location: { id: "sl-new", name: "Bin A", description: null },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddStorageLocation("Bin A");
      });

      expect(createStorageLocation).toHaveBeenCalledWith({ name: "Bin A" });
      expect(result.current.values.storageLocationId).toBe("sl-new");
      expect(result.current.storageLocationsList).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: "sl-new", name: "Bin A" })]),
      );
    });

    it("trims whitespace from name before creating", async () => {
      (createStorageLocation as Mock).mockResolvedValue({
        success: true,
        location: { id: "sl-new", name: "Bin A", description: null },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddStorageLocation("  Bin A  ");
      });

      expect(createStorageLocation).toHaveBeenCalledWith({ name: "Bin A" });
    });

    it("does not call server action when name is empty (dialog handles this case)", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddStorageLocation("");
      });

      expect(createStorageLocation).not.toHaveBeenCalled();
    });

    it("does not call server action when name is whitespace only", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddStorageLocation("   ");
      });

      expect(createStorageLocation).not.toHaveBeenCalled();
    });

    it("handles server action failure gracefully", async () => {
      (createStorageLocation as Mock).mockResolvedValue({
        success: false,
        error: "Already exists",
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await expect(
        act(async () => {
          await result.current.handleAddStorageLocation("Duplicate");
        }),
      ).rejects.toThrow("Already exists");
    });
  });

  describe("handleAddStitchingApp", () => {
    it("creates stitching app and selects it when name is provided", async () => {
      (createStitchingApp as Mock).mockResolvedValue({
        success: true,
        app: { id: "sa-new", name: "Pattern Keeper", description: null },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddStitchingApp("Pattern Keeper");
      });

      expect(createStitchingApp).toHaveBeenCalledWith({ name: "Pattern Keeper" });
      expect(result.current.values.stitchingAppId).toBe("sa-new");
      expect(result.current.stitchingAppsList).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: "sa-new", name: "Pattern Keeper" })]),
      );
    });

    it("does not call server action when name is empty (dialog handles this case)", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddStitchingApp("");
      });

      expect(createStitchingApp).not.toHaveBeenCalled();
    });

    it("does not call server action when name is whitespace only", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddStitchingApp("   ");
      });

      expect(createStitchingApp).not.toHaveBeenCalled();
    });
  });

  describe("handleAddSeries", () => {
    it("creates series and selects it on success", async () => {
      (createSeries as Mock).mockResolvedValue({
        success: true,
        series: {
          id: "series-new",
          name: "Test Series",
          totalCount: null,
          designerId: null,
          notes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddSeries("Test Series");
      });

      expect(createSeries).toHaveBeenCalledWith({ name: "Test Series", designerId: null });
      expect(result.current.values.seriesId).toBe("series-new");
      expect(result.current.seriesList).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: "series-new", name: "Test Series" }),
        ]),
      );
    });

    it("passes current designerId to createSeries (auto-populate)", async () => {
      (createSeries as Mock).mockResolvedValue({
        success: true,
        series: {
          id: "series-new",
          name: "Designer Series",
          totalCount: null,
          designerId: "des-1",
          notes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        result.current.setField("designerId", "des-1");
      });

      await act(async () => {
        await result.current.handleAddSeries("Designer Series");
      });

      expect(createSeries).toHaveBeenCalledWith({
        name: "Designer Series",
        designerId: "des-1",
      });
    });

    it("carries the created series' designer name into the series list", async () => {
      (createSeries as Mock).mockResolvedValue({
        success: true,
        series: {
          id: "series-new",
          name: "Designer Series",
          totalCount: null,
          designerId: "des-1",
          designerName: "Mirabilia",
          notes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        result.current.setField("designerId", "des-1");
      });

      await act(async () => {
        await result.current.handleAddSeries("Designer Series");
      });

      expect(result.current.seriesList).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: "series-new", designerName: "Mirabilia" }),
        ]),
      );
    });

    it("carries a null designer name when the series has no designer", async () => {
      (createSeries as Mock).mockResolvedValue({
        success: true,
        series: {
          id: "series-new",
          name: "No Designer Series",
          totalCount: null,
          designerId: null,
          designerName: null,
          notes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddSeries("No Designer Series");
      });

      expect(result.current.seriesList).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: "series-new", designerName: null })]),
      );
    });

    it("throws on server error", async () => {
      (createSeries as Mock).mockResolvedValue({
        success: false,
        error: "Already exists",
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await expect(
        act(async () => {
          await result.current.handleAddSeries("Duplicate");
        }),
      ).rejects.toThrow("Already exists");
    });

    it("does not call server action when name is empty", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddSeries("");
      });

      expect(createSeries).not.toHaveBeenCalled();
    });

    it("does not call server action when name is whitespace only", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddSeries("   ");
      });

      expect(createSeries).not.toHaveBeenCalled();
    });

    it("passes designerId: null when no designer selected", async () => {
      (createSeries as Mock).mockResolvedValue({
        success: true,
        series: {
          id: "series-new",
          name: "No Designer Series",
          totalCount: null,
          designerId: null,
          notes: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      const { result } = renderHook(() => useChartForm(defaultProps));

      await act(async () => {
        await result.current.handleAddSeries("No Designer Series");
      });

      expect(createSeries).toHaveBeenCalledWith({
        name: "No Designer Series",
        designerId: null,
      });
    });
  });

  describe("validation errors", () => {
    it("names the empty chart name rather than the raw Zod path", async () => {
      const onValidationError = vi.fn();
      const { result } = renderHook(() => useChartForm({ ...defaultProps, onValidationError }));

      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors["chart.name"]).toBe("Chart name is required");
      expect(onValidationError).toHaveBeenCalled();
      expect(createChart).not.toHaveBeenCalled();
    });

    it("names the supply whose need is below 1 instead of sending it", async () => {
      const getSupplyRows = () => [
        {
          id: "row-1",
          supplyId: "t1",
          type: "THREAD" as const,
          code: "310",
          name: "Black",
          brandName: "DMC",
          lineName: null,
          hexColor: "#000000",
          stitchCount: 0,
          need: 0,
          have: 0,
          isNeedOverridden: false,
          line: null,
        },
      ];
      const { result } = renderHook(() => useChartForm({ ...defaultProps, getSupplyRows }));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
      });

      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors._form).toBe(
        "DMC 310 needs at least 1 — change its Need in the supplies list.",
      );
      expect(createChartWithSupplies).not.toHaveBeenCalled();
    });

    it("names a several-line brand's line in that message", async () => {
      const getSupplyRows = () => [
        {
          id: "row-k",
          supplyId: "t-k",
          type: "THREAD" as const,
          code: "002",
          name: "Gold",
          brandName: "Kreinik",
          lineName: "Very Fine #4 Braid",
          hexColor: "#C9A43A",
          stitchCount: 0,
          need: 0,
          have: 0,
          isNeedOverridden: false,
          line: null,
        },
      ];
      const { result } = renderHook(() => useChartForm({ ...defaultProps, getSupplyRows }));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
      });

      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors._form).toBe(
        "Kreinik · Very Fine #4 Braid 002 needs at least 1 — change its Need in the supplies list.",
      );
    });

    it("sends a thread whose need is unknown as null, rather than refusing it", async () => {
      vi.mocked(createChartWithSupplies).mockResolvedValueOnce({
        success: true,
        chartId: "chart-1",
      } as never);
      const getSupplyRows = () => [
        {
          id: "row-1",
          supplyId: "t-002",
          type: "THREAD" as const,
          code: "002",
          name: "Gold",
          brandName: "Kreinik",
          lineName: null,
          hexColor: "#FFD700",
          stitchCount: 5000,
          need: null,
          have: 0,
          isNeedOverridden: false,
          line: { skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
        },
      ];
      const { result } = renderHook(() => useChartForm({ ...defaultProps, getSupplyRows }));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
      });

      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors._form).toBeUndefined();
      expect(createChartWithSupplies).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          threads: [
            {
              supplyId: "t-002",
              stitchCount: 5000,
              need: null,
              have: 0,
              isNeedOverridden: false,
            },
          ],
        }),
      );
    });

    it("sends how many she already has of each supply", async () => {
      vi.mocked(createChartWithSupplies).mockResolvedValueOnce({
        success: true,
        chartId: "chart-1",
      } as never);
      const row = {
        code: "223",
        name: "Light Shell Pink",
        brandName: "DMC",
        lineName: null,
        hexColor: "#CC9999",
        stitchCount: 0,
        need: 4,
        isNeedOverridden: false,
        line: null,
      };
      const getSupplyRows = () => [
        { ...row, id: "row-1", supplyId: "t1", type: "THREAD" as const, have: 1 },
        { ...row, id: "row-2", supplyId: "b1", type: "BEAD" as const, have: 2 },
        { ...row, id: "row-3", supplyId: "s1", type: "SPECIALTY" as const, have: 3 },
      ];
      const { result } = renderHook(() => useChartForm({ ...defaultProps, getSupplyRows }));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
      });

      await act(async () => {
        await result.current.submitForm();
      });

      expect(createChartWithSupplies).toHaveBeenCalledWith(expect.anything(), {
        threads: [expect.objectContaining({ supplyId: "t1", have: 1 })],
        beads: [expect.objectContaining({ supplyId: "b1", have: 2 })],
        specialty: [expect.objectContaining({ supplyId: "s1", have: 3 })],
      });
    });

    it("falls back to the supply's name when it has no brand or code", async () => {
      const getSupplyRows = () => [
        {
          id: "row-1",
          supplyId: "s1",
          type: "SPECIALTY" as const,
          code: "",
          name: "Gold charm",
          brandName: "",
          lineName: null,
          hexColor: "#000000",
          stitchCount: 0,
          need: 0,
          have: 0,
          isNeedOverridden: false,
          line: null,
        },
      ];
      const { result } = renderHook(() => useChartForm({ ...defaultProps, getSupplyRows }));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
      });

      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors._form).toBe(
        "Gold charm needs at least 1 — change its Need in the supplies list.",
      );
    });

    it("falls back to a generic message for a path with no friendly wording", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
        result.current.setField("stitchesWide", -1);
      });

      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors["chart.stitchesWide"]).toBe("This field has an error");
      expect(createChart).not.toHaveBeenCalled();
    });

    it.each([
      ["name", "x".repeat(201), "chart.name", "Chart name too long"],
      ["notes", "x".repeat(5001), "chart.notes", "Notes too long"],
      [
        "stitchCount",
        2147483648,
        "chart.stitchCount",
        "Stitch count is too big to save. The largest number it can hold is 2,147,483,647.",
      ],
      [
        "stitchesWide",
        2147483648,
        "chart.stitchesWide",
        "Width is too big to save. The largest number it can hold is 2,147,483,647.",
      ],
      [
        "startDate",
        "20266-01-15",
        "project.startDate",
        "Start date doesn't look right. Check the year.",
      ],
      [
        "finishDate",
        "20266-01-15",
        "project.finishDate",
        "Finish date doesn't look right. Check the year.",
      ],
    ] as const)("says what is wrong with %s in the schema's own words", async (...row) => {
      const [field, value, path, message] = row;
      const { result } = renderHook(() => useChartForm(defaultProps));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
        result.current.setField(field, value);
      });
      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors[path]).toBe(message);
      expect(toast.error).toHaveBeenCalledWith(message);
      expect(createChart).not.toHaveBeenCalled();
    });

    it("names the genre cap instead of the generic fallback", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
        result.current.setField(
          "genreIds",
          Array.from({ length: 51 }, (_, i) => `genre-${i}`),
        );
      });

      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors["chart.genreIds"]).toBe("A chart can have at most 50 genres");
      expect(toast.error).toHaveBeenCalledWith("A chart can have at most 50 genres");
      expect(createChart).not.toHaveBeenCalled();
    });

    it("names the limit on attached files, and clears it once the list changes", async () => {
      const { result } = renderHook(() => useChartForm(defaultProps));
      const files = Array.from({ length: 51 }, (_, i) => ({
        key: `files/unsaved/page-${i}.jpg`,
        filename: `page-${i}.jpg`,
        mimeType: "image/jpeg",
        fileSize: 1024,
      }));

      act(() => {
        result.current.setField("name", "Autumn Sampler");
        result.current.setField("stitchCount", 5000);
        result.current.setField("uploadedFiles", files);
      });
      await act(async () => {
        await result.current.submitForm();
      });

      expect(result.current.errors["chart.fileKeys"]).toBe(
        "A new chart can have at most 50 files. Add the rest from the chart's page once it is saved.",
      );
      expect(createChart).not.toHaveBeenCalled();

      act(() => result.current.setField("uploadedFiles", files.slice(0, 50)));
      expect(result.current.errors["chart.fileKeys"]).toBeUndefined();
    });
  });
});

describe("useChartForm calculator settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the calculator's strand count, over-count and waste percent when creating", async () => {
    (createChart as Mock).mockResolvedValueOnce({ success: true, chartId: "chart-new" });
    const getCalcParams = () => ({
      fabricCount: 28,
      strandCount: 1 as const,
      overCount: 2 as const,
      wastePercent: 10,
    });
    const { result } = renderHook(() => useChartForm({ ...defaultProps, getCalcParams }));

    act(() => {
      result.current.setField("name", "Linen Sampler");
      result.current.setField("stitchCount", 5000);
    });

    await act(async () => {
      await result.current.submitForm();
    });

    expect((createChart as Mock).mock.calls[0][0].project).toMatchObject({
      strandCount: 1,
      overCount: 2,
      wastePercent: 10,
    });
  });

  it("sends no calculator settings when editing, so the project's saved ones stand", async () => {
    (updateChart as Mock).mockResolvedValueOnce({ success: true });
    const initialData = createMockChartWithRelations({
      stitchCount: 5000,
      project: { overCount: 2, strandCount: 1, wastePercent: 10 },
    });
    const { result } = renderHook(() =>
      useChartForm({ ...defaultProps, mode: "edit", initialData }),
    );

    await act(async () => {
      await result.current.submitForm();
    });

    const project = (updateChart as Mock).mock.calls[0][1].project;
    expect(project).not.toHaveProperty("strandCount");
    expect(project).not.toHaveProperty("overCount");
    expect(project).not.toHaveProperty("wastePercent");
    expect(project).not.toHaveProperty("plannedFabricCount");
  });
});

describe("useChartForm project dates when editing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("saves a chart whose stored finish date is past year 9999, which its date box shows as blank", async () => {
    (updateChart as Mock).mockResolvedValueOnce({ success: true });
    const initialData = createMockChartWithRelations({
      stitchCount: 5000,
      project: {
        startDate: new Date("2026-01-15T00:00:00.000Z"),
        finishDate: new Date(Date.UTC(15400, 4, 7)),
      },
    });
    const { result } = renderHook(() =>
      useChartForm({ ...defaultProps, mode: "edit", initialData }),
    );

    expect(result.current.values.finishDate).toBe("");
    await act(async () => {
      await result.current.submitForm();
    });

    expect((updateChart as Mock).mock.calls[0]?.[1].project).toMatchObject({
      startDate: "2026-01-15",
      finishDate: null,
    });
  });
});

describe("useChartForm stitch count when editing (D-82)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function savedCount(chart: { stitchCount: number; stitchCountApproximate: boolean }) {
    (updateChart as Mock).mockResolvedValueOnce({ success: true });
    const initialData = createMockChartWithRelations({
      ...chart,
      stitchesWide: 100,
      stitchesHigh: 50,
    });
    const { result } = renderHook(() =>
      useChartForm({ ...defaultProps, mode: "edit", initialData }),
    );
    await act(async () => {
      await result.current.submitForm();
    });
    return (updateChart as Mock).mock.calls[0][1].chart;
  }

  it("carries a full-coverage chart's exact count through an edit", async () => {
    expect(await savedCount({ stitchCount: 5000, stitchCountApproximate: false })).toMatchObject({
      stitchCount: 5000,
      stitchCountApproximate: false,
    });
  });

  it("leaves a chart with no count without one", async () => {
    expect(await savedCount({ stitchCount: 0, stitchCountApproximate: false })).toMatchObject({
      stitchCount: 0,
    });
  });
});
