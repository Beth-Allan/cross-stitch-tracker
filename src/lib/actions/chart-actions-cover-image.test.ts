import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ChartFormInput } from "@/lib/validations/chart";
import { createMockPrisma, assertSuccess, assertFailure } from "@/__tests__/mocks";

// Mock auth to return authenticated session
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

const mockProcessAndStoreImage = vi.fn();
vi.mock("@/lib/actions/storage/image-storage", () => ({
  processAndStoreImage: (...args: unknown[]) => mockProcessAndStoreImage(...args),
}));

const mockDiscardStoredObjects = vi.fn();
vi.mock("@/lib/r2", () => ({
  discardStoredObjects: (...args: unknown[]) => mockDiscardStoredObjects(...args),
}));

const OPTIMIZED = {
  success: true,
  optimizedKey: "covers/chart-1/opt-new.webp",
  thumbnailKey: "covers/chart-1/thumb-new.webp",
};

/**
 * The keys the cleanup helper will actually act on from the most recent call.
 * Absent keys reach it as `null` by design, so they are not part of the subject.
 */
function discardedKeys(): unknown[] {
  const call = mockDiscardStoredObjects.mock.calls.at(-1);
  return call ? (call[0] as unknown[]).filter(Boolean) : [];
}

/** Every key the cleanup helper was asked to act on, across all of its calls. */
function allDiscardedKeys(): unknown[] {
  return mockDiscardStoredObjects.mock.calls.flatMap((call) =>
    (call[0] as unknown[]).filter(Boolean),
  );
}

/** The cover key the row was created with, which the pipeline's key pin requires it to match. */
function coverKeyOnCreate(): unknown {
  const call = mockPrisma.chart.create.mock.calls.at(-1);
  return call ? (call[0] as { data: { coverImageUrl: unknown } }).data.coverImageUrl : undefined;
}

/**
 * The cover keys written back to the row. `updateChart` also writes the form's
 * own fields inside its transaction, so the cover write is the later one.
 */
function coverKeysWritten(): unknown {
  const call = mockPrisma.chart.update.mock.calls.at(-1);
  return call ? (call[0] as { data: unknown }).data : undefined;
}

const validFormData: ChartFormInput = {
  chart: {
    name: "Test Chart",
    designerId: null,
    coverImageUrl: null,
    coverThumbnailUrl: null,
    stitchCount: 5000,
    stitchCountApproximate: false,
    stitchesWide: 100,
    stitchesHigh: 50,
    genreIds: [],
    isPaperChart: false,
    isFormalKit: false,
    isSAL: false,
    kitColorCount: null,
    notes: null,
  },
  project: {
    status: "UNSTARTED",
    storageLocationId: null,
    stitchingAppId: null,
    needsOnionSkinning: false,
    startDate: null,
    finishDate: null,
    ffoDate: null,
    wantToStartNext: false,
    preferredStartSeason: null,
    startingStitches: 0,
  },
};

describe("chart-actions cover optimization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProcessAndStoreImage.mockResolvedValue(OPTIMIZED);
    mockDiscardStoredObjects.mockResolvedValue(undefined);
    mockPrisma.chart.update.mockResolvedValue({ id: "chart-1" });
    // Support interactive transactions (function arg) and batch transactions (array arg)
    mockPrisma.$transaction.mockImplementation(async (fnOrArray: unknown) => {
      if (typeof fnOrArray === "function")
        return (fnOrArray as (tx: typeof mockPrisma) => unknown)(mockPrisma);
      return fnOrArray;
    });
  });

  describe("createChart", () => {
    it("puts a new cover through the shared image pipeline", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      await createChart(formData);

      expect(mockProcessAndStoreImage).toHaveBeenCalledWith(
        "new-chart-id",
        "covers/unsaved/abc.png",
        "covers",
      );
    });

    it("records the optimized cover and its thumbnail on the chart", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });
      mockProcessAndStoreImage.mockResolvedValueOnce({
        success: true,
        optimizedKey: "covers/new-chart-id/opt-abc.webp",
        thumbnailKey: "covers/new-chart-id/thumb-abc.webp",
      });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      await createChart(formData);

      expect(mockPrisma.chart.update).toHaveBeenCalledWith({
        where: { id: "new-chart-id", coverImageUrl: "covers/unsaved/abc.png" },
        data: {
          coverImageUrl: "covers/new-chart-id/opt-abc.webp",
          coverThumbnailUrl: "covers/new-chart-id/thumb-abc.webp",
        },
      });
    });

    it("deletes the raw upload only after the row names the optimized copy", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      await createChart(formData);

      expect(discardedKeys()).toEqual(["covers/unsaved/abc.png"]);
      // Deleting first would leave the chart pointing at an object that is gone.
      expect(mockPrisma.chart.update.mock.invocationCallOrder[0]).toBeLessThan(
        mockDiscardStoredObjects.mock.invocationCallOrder[0],
      );
    });

    it("hands the pipeline exactly the key the new row records", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      await createChart(formData);

      // `processAndStoreImage` refuses a key the row does not already record, so the
      // two must be the same value or every new cover silently stops being optimized.
      expect(mockProcessAndStoreImage.mock.calls[0][1]).toBe(coverKeyOnCreate());
    });

    it("still saves the chart with a warning when recording the optimized cover fails", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });
      mockPrisma.chart.update.mockRejectedValueOnce(new Error("connection lost"));
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      const result = await createChart(formData);

      // The chart itself is already committed; reporting failure would have Beth
      // save a second copy of it.
      assertSuccess(result);
      expect(result.warning).toBe("Cover photo saved, but a smaller copy could not be made");
      consoleSpy.mockRestore();
    });

    it("drops the derivatives nothing will ever name when recording them fails", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });
      mockPrisma.chart.update.mockRejectedValueOnce(new Error("connection lost"));
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      await createChart(formData);

      // They are stored and named here and nowhere else — this is the only moment
      // anything can still name them. The raw upload stays: the row still names it.
      expect(allDiscardedKeys()).toEqual([
        "covers/chart-1/opt-new.webp",
        "covers/chart-1/thumb-new.webp",
      ]);
      consoleSpy.mockRestore();
    });

    it("does NOT optimize when no cover was uploaded", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });

      await createChart(validFormData);

      expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
      expect(discardedKeys()).toEqual([]);
    });

    it("keeps the raw upload as the cover when optimization throws", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });
      mockProcessAndStoreImage.mockRejectedValueOnce(new Error("R2 down"));
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      const result = await createChart(formData);

      assertSuccess(result);
      expect(result.warning).toBe("Cover photo saved, but a smaller copy could not be made");
      expect(mockPrisma.chart.update).not.toHaveBeenCalled();
      expect(discardedKeys()).toEqual([]);
      consoleSpy.mockRestore();
    });

    it("keeps the raw upload as the cover when optimization reports failure without throwing", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });
      mockProcessAndStoreImage.mockResolvedValueOnce({ success: false, error: "Failed" });
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      const result = await createChart(formData);

      assertSuccess(result);
      expect(result.warning).toBe("Cover photo saved, but a smaller copy could not be made");
      expect(discardedKeys()).toEqual([]);
      consoleSpy.mockRestore();
    });

    it("returns no warning when optimization succeeds", async () => {
      const { createChart } = await import("./chart-actions");
      mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc.png" },
      };

      const result = await createChart(formData);

      assertSuccess(result);
      expect(result.warning).toBeUndefined();
    });
  });

  describe("updateChart", () => {
    it("puts a replacement cover through the shared image pipeline", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        project: { userId: "user-1" },
      });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/chart-1/abc-new.png" },
      };

      await updateChart("chart-1", formData);

      expect(mockProcessAndStoreImage).toHaveBeenCalledWith(
        "chart-1",
        "covers/chart-1/abc-new.png",
        "covers",
      );
    });

    it("records the optimized cover and its thumbnail on the chart", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/chart-1/abc-new.png" },
      };

      await updateChart("chart-1", formData);

      expect(coverKeysWritten()).toEqual({
        coverImageUrl: "covers/chart-1/opt-new.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-new.webp",
      });
    });

    it("hands the pipeline exactly the key the updated row records", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/chart-1/abc-new.png" },
      };

      await updateChart("chart-1", formData);

      const written = mockPrisma.chart.update.mock.calls[0][0] as {
        data: { coverImageUrl: unknown };
      };
      expect(mockProcessAndStoreImage.mock.calls[0][1]).toBe(written.data.coverImageUrl);
    });

    it("still saves the chart with a warning when recording the optimized cover fails", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });
      mockPrisma.chart.update
        .mockResolvedValueOnce({ id: "chart-1" })
        .mockRejectedValueOnce(new Error("connection lost"));
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const result = await updateChart("chart-1", {
        ...validFormData,
        chart: {
          ...validFormData.chart,
          coverImageUrl: "covers/chart-1/abc-new.png",
          coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        },
      });

      assertSuccess(result);
      expect(result.warning).toBe("Cover photo saved, but a smaller copy could not be made");
      // The unrecorded derivatives go; the raw upload stays, because the row names it, and so
      // does the old thumbnail, which is left in storage though the row has dropped it.
      expect(allDiscardedKeys()).toEqual([
        "covers/chart-1/opt-new.webp",
        "covers/chart-1/thumb-new.webp",
        "covers/chart-1/opt-old.webp",
      ]);
      consoleSpy.mockRestore();
    });

    describe("when another save rewrites the cover while this one is being shrunk", () => {
      const COPIES_NOTHING_NAMES = ["covers/chart-1/opt-new.webp", "covers/chart-1/thumb-new.webp"];

      /** Replaces the old cover, and has the chart hold `rowNow` by the time the copies are ready. */
      async function replaceCoverWhile(rowNow: () => Promise<unknown>) {
        const { updateChart } = await import("./chart-actions");
        mockPrisma.chart.findUnique
          .mockResolvedValueOnce({
            coverImageUrl: "covers/chart-1/opt-old.webp",
            coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
            project: { id: "project-1", userId: "user-1" },
          })
          .mockImplementationOnce(rowNow);
        mockPrisma.chart.update
          .mockResolvedValueOnce({ id: "chart-1" })
          .mockRejectedValueOnce(Object.assign(new Error("No record found"), { code: "P2025" }));

        return updateChart("chart-1", {
          ...validFormData,
          chart: { ...validFormData.chart, coverImageUrl: "covers/unsaved/abc-new.png" },
        });
      }

      it("keeps the old cover when the chart has gone back to it, and drops its own upload", async () => {
        const result = await replaceCoverWhile(async () => ({
          coverImageUrl: "covers/chart-1/opt-old.webp",
          coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        }));

        assertSuccess(result);
        expect(allDiscardedKeys()).toEqual([...COPIES_NOTHING_NAMES, "covers/unsaved/abc-new.png"]);
      });

      it("removes everything it knew of when the chart has been deleted", async () => {
        const result = await replaceCoverWhile(async () => null);

        assertSuccess(result);
        expect(allDiscardedKeys()).toEqual([
          ...COPIES_NOTHING_NAMES,
          "covers/chart-1/opt-old.webp",
          "covers/chart-1/thumb-old.webp",
          "covers/unsaved/abc-new.png",
        ]);
      });

      it("still reports the save, and removes no picture, when the chart cannot be read again", async () => {
        const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

        const result = await replaceCoverWhile(async () => {
          throw new Error("connection lost");
        });

        assertSuccess(result);
        expect(allDiscardedKeys()).toEqual(COPIES_NOTHING_NAMES);
        // Any of these may be left over now, and the log is the only place left to name them.
        expect(consoleSpy).toHaveBeenCalledWith(
          expect.any(String),
          "chart-1",
          [
            "covers/chart-1/opt-old.webp",
            "covers/chart-1/thumb-old.webp",
            "covers/unsaved/abc-new.png",
          ],
          expect.any(Error),
        );
        consoleSpy.mockRestore();
      });
    });

    it("never touches a submitted cover key that belongs to another chart", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });

      // The form only ever submits this chart's own fresh upload. A direct call can
      // submit any well-formed covers key, and that key is another chart's live cover.
      // Until P13b such a save succeeded and merely spared the foreign key; now it
      // does not save at all, so nothing is optimized, written or discarded.
      const result = await updateChart("chart-1", {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/chart-2/opt-live.webp" },
      });

      assertFailure(result);
      expect(allDiscardedKeys()).not.toContain("covers/chart-2/opt-live.webp");
      expect(allDiscardedKeys()).toEqual([]);
      expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
    });

    it("does NOT optimize when the cover is unchanged", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-same.webp",
        project: { userId: "user-1" },
      });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/chart-1/opt-same.webp" },
      };

      await updateChart("chart-1", formData);

      expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
    });

    it("does NOT optimize when the chart has never had a cover", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: null,
        project: { userId: "user-1" },
      });

      await updateChart("chart-1", validFormData);

      expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
    });

    it("removes the raw upload and both superseded objects once the row names the new pair", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });

      const formData = {
        ...validFormData,
        chart: { ...validFormData.chart, coverImageUrl: "covers/chart-1/abc-new.png" },
      };

      const result = await updateChart("chart-1", formData);

      assertSuccess(result);
      expect(discardedKeys()).toEqual([
        "covers/chart-1/opt-old.webp",
        "covers/chart-1/thumb-old.webp",
        "covers/chart-1/abc-new.png",
      ]);
      expect(mockPrisma.chart.update.mock.invocationCallOrder.at(-1)!).toBeLessThan(
        mockDiscardStoredObjects.mock.invocationCallOrder[0],
      );
    });

    it("keeps the raw upload and the old thumbnail when optimization reports failure", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });
      mockProcessAndStoreImage.mockResolvedValueOnce({ success: false, error: "Failed" });
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      // Replacing a cover leaves the form's thumbnail field alone, so the payload
      // still carries the old key — and it is left in storage.
      const formData = {
        ...validFormData,
        chart: {
          ...validFormData.chart,
          coverImageUrl: "covers/chart-1/abc-new.png",
          coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        },
      };

      const result = await updateChart("chart-1", formData);

      assertSuccess(result);
      expect(result.warning).toBe("Cover photo saved, but a smaller copy could not be made");
      expect(discardedKeys()).toEqual(["covers/chart-1/opt-old.webp"]);
      consoleSpy.mockRestore();
    });

    it("keeps the raw upload and the old thumbnail when optimization throws", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });
      mockProcessAndStoreImage.mockRejectedValueOnce(new Error("R2 down"));
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const result = await updateChart("chart-1", {
        ...validFormData,
        chart: {
          ...validFormData.chart,
          coverImageUrl: "covers/chart-1/abc-new.png",
          coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        },
      });

      assertSuccess(result);
      expect(discardedKeys()).toEqual(["covers/chart-1/opt-old.webp"]);
      consoleSpy.mockRestore();
    });

    describe("the old cover's thumbnail", () => {
      const thumbnailSaved = () =>
        (mockPrisma.chart.update.mock.calls[0][0] as { data: { coverThumbnailUrl: unknown } }).data
          .coverThumbnailUrl;

      async function saveWithCover(coverImageUrl: string) {
        const { updateChart } = await import("./chart-actions");
        mockPrisma.chart.findUnique.mockResolvedValueOnce({
          coverImageUrl: "covers/chart-1/opt-old.webp",
          coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
          project: { id: "project-1", userId: "user-1" },
        });
        return updateChart("chart-1", {
          ...validFormData,
          chart: {
            ...validFormData.chart,
            coverImageUrl,
            coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
          },
        });
      }

      it("is taken off the chart when the new cover cannot be shrunk", async () => {
        mockProcessAndStoreImage.mockResolvedValueOnce({ success: false, error: "Failed" });
        const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

        const result = await saveWithCover("covers/unsaved/abc-new.png");

        assertSuccess(result);
        expect(mockPrisma.chart.update).toHaveBeenCalledTimes(1);
        expect(thumbnailSaved()).toBeNull();
        consoleSpy.mockRestore();
      });

      it("is not written back by a second save of a form that still holds it", async () => {
        const { updateChart } = await import("./chart-actions");
        // The first save recorded the new cover, then died before it could be shrunk.
        mockPrisma.chart.findUnique.mockResolvedValueOnce({
          coverImageUrl: "covers/unsaved/abc-new.png",
          coverThumbnailUrl: null,
          project: { id: "project-1", userId: "user-1" },
        });

        const result = await updateChart("chart-1", {
          ...validFormData,
          chart: {
            ...validFormData.chart,
            coverImageUrl: "covers/unsaved/abc-new.png",
            coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
          },
        });

        assertSuccess(result);
        expect(mockPrisma.chart.update).toHaveBeenCalledTimes(1);
        expect(thumbnailSaved()).toBeUndefined();
      });
    });

    it("removes both objects when the cover is taken off the chart", async () => {
      const { updateChart } = await import("./chart-actions");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        coverImageUrl: "covers/chart-1/opt-old.webp",
        coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
        project: { id: "project-1", userId: "user-1" },
      });

      // Removing the cover clears both fields on the form, so the row ends up
      // naming neither object.
      const result = await updateChart("chart-1", validFormData);

      assertSuccess(result);
      expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
      expect(discardedKeys()).toEqual([
        "covers/chart-1/opt-old.webp",
        "covers/chart-1/thumb-old.webp",
      ]);
    });
  });
});

describe("chart-actions submitted cover keys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProcessAndStoreImage.mockResolvedValue(OPTIMIZED);
    mockDiscardStoredObjects.mockResolvedValue(undefined);
    mockPrisma.chart.update.mockResolvedValue({ id: "chart-1" });
    mockPrisma.chart.create.mockResolvedValue({ id: "chart-1" });
    mockPrisma.chart.findFirst.mockResolvedValue(null);
    mockPrisma.chart.findUnique.mockResolvedValue({
      coverImageUrl: "covers/chart-1/opt-old.webp",
      coverThumbnailUrl: "covers/chart-1/thumb-old.webp",
      project: { id: "project-1", userId: "user-1" },
    });
    mockPrisma.$transaction.mockImplementation(async (fnOrArray: unknown) => {
      if (typeof fnOrArray === "function")
        return (fnOrArray as (tx: typeof mockPrisma) => unknown)(mockPrisma);
      return fnOrArray;
    });
  });

  function formWithCover(coverImageUrl: string | null, coverThumbnailUrl: string | null = null) {
    return {
      ...validFormData,
      chart: { ...validFormData.chart, coverImageUrl, coverThumbnailUrl },
    };
  }

  it("refuses a cover key that names another chart by id", async () => {
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", formWithCover("covers/chart-2/opt-live.webp"));

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
    expect(mockDiscardStoredObjects).not.toHaveBeenCalled();
  });

  it("refuses a thumbnail key that names another chart by id", async () => {
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart(
      "chart-1",
      formWithCover("covers/unsaved/abc-new.png", "covers/chart-2/thumb-live.webp"),
    );

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses an unsaved key another chart is already displaying", async () => {
    const { updateChart } = await import("./chart-actions");
    // The half the owner segment alone cannot close: every cover the form
    // uploads lands under `covers/unsaved/…`, and pre-P15 covers still live there.
    mockPrisma.chart.findFirst.mockResolvedValueOnce({ id: "chart-2" });

    const result = await updateChart("chart-1", formWithCover("covers/unsaved/abc-someone.png"));

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
  });

  it("does not count the chart's own row as another chart naming the key", async () => {
    const { updateChart } = await import("./chart-actions");

    await updateChart(
      "chart-1",
      formWithCover("covers/chart-1/opt-old.webp", "covers/chart-1/thumb-old.webp"),
    );

    const submitted = ["covers/chart-1/opt-old.webp", "covers/chart-1/thumb-old.webp"];
    expect(mockPrisma.chart.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [{ coverImageUrl: { in: submitted } }, { coverThumbnailUrl: { in: submitted } }],
          NOT: { id: "chart-1" },
        },
      }),
    );
  });

  it("accepts a fresh upload from the form", async () => {
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", formWithCover("covers/unsaved/abc-new.png"));

    assertSuccess(result);
    expect(mockProcessAndStoreImage).toHaveBeenCalled();
  });

  it("accepts the chart's own key unchanged", async () => {
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart(
      "chart-1",
      formWithCover("covers/chart-1/opt-old.webp", "covers/chart-1/thumb-old.webp"),
    );

    assertSuccess(result);
  });

  it("asks nothing of the database when the save carries no cover", async () => {
    const { updateChart } = await import("./chart-actions");

    const result = await updateChart("chart-1", formWithCover(null));

    assertSuccess(result);
    expect(mockPrisma.chart.findFirst).not.toHaveBeenCalled();
  });

  it("refuses a created chart claiming an existing chart's cover", async () => {
    const { createChart } = await import("./chart-actions");

    const result = await createChart(formWithCover("covers/chart-2/opt-live.webp"));

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a created chart claiming an unsaved key another chart displays", async () => {
    const { createChart } = await import("./chart-actions");
    mockPrisma.chart.findFirst.mockResolvedValueOnce({ id: "chart-2" });

    const result = await createChart(formWithCover("covers/unsaved/abc-someone.png"));

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a chart created with supplies claiming another chart's cover", async () => {
    const { createChartWithSupplies } = await import("./chart-actions");

    const result = await createChartWithSupplies(formWithCover("covers/chart-2/opt-live.webp"), {
      threads: [],
      beads: [],
      specialty: [],
    });

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockProcessAndStoreImage).not.toHaveBeenCalled();
  });

  it("refuses a chart created with supplies claiming an unsaved key another chart displays", async () => {
    const { createChartWithSupplies } = await import("./chart-actions");
    mockPrisma.chart.findFirst.mockResolvedValueOnce({ id: "chart-2" });

    const result = await createChartWithSupplies(formWithCover("covers/unsaved/abc-someone.png"), {
      threads: [],
      beads: [],
      specialty: [],
    });

    assertFailure(result);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it("still creates a chart with its own fresh upload", async () => {
    const { createChart } = await import("./chart-actions");
    mockPrisma.chart.create.mockResolvedValueOnce({ id: "new-chart-id" });

    const result = await createChart(formWithCover("covers/unsaved/abc-new.png"));

    assertSuccess(result);
  });
});
