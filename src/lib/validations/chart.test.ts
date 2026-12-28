import { describe, expect, it } from "vitest";
import { chartFormSchema, batchSupplySchema, designerSchema } from "./chart";
import { PROJECT_STATUSES } from "@/lib/utils/status";
import { assertSuccess } from "@/__tests__/mocks";

const validChartBase = {
  name: "Test Chart",
  designerId: null,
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
};

const validProject = {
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
};

describe("chartFormSchema", () => {
  describe("R2 storage key fields (coverImageUrl, coverThumbnailUrl)", () => {
    it("accepts R2 storage keys (not URLs) for image/file fields", () => {
      const result = chartFormSchema.safeParse({
        chart: {
          ...validChartBase,
          coverImageUrl: "covers/abc/xyz-photo.jpg",
          coverThumbnailUrl: "covers/abc/thumb-xyz.webp",
        },
        project: validProject,
      });

      expect(result.success).toBe(true);
    });

    it("accepts null for image/file fields", () => {
      const result = chartFormSchema.safeParse({
        chart: {
          ...validChartBase,
          coverImageUrl: null,
          coverThumbnailUrl: null,
        },
        project: validProject,
      });

      expect(result.success).toBe(true);
    });

    it("rejects empty string for image/file fields", () => {
      // One field at a time: with both blank, either one's rule would hide the other's
      for (const field of ["coverImageUrl", "coverThumbnailUrl"]) {
        const result = chartFormSchema.safeParse({
          chart: { ...validChartBase, [field]: "" },
          project: validProject,
        });

        expect(result.success, field).toBe(false);
      }
    });
  });

  describe("how much one save can carry", () => {
    function withFiles(count: number) {
      return chartFormSchema.safeParse({
        chart: {
          ...validChartBase,
          fileKeys: Array.from({ length: count }, (_, i) => ({
            key: `files/unsaved/page-${i}.jpg`,
            filename: `page-${i}.jpg`,
          })),
        },
        project: validProject,
      });
    }

    it("accepts 50 files on a new chart and refuses 51, saying so", () => {
      expect(withFiles(50).success).toBe(true);

      const refused = withFiles(51);
      expect(refused.success).toBe(false);
      expect(refused.error?.issues[0].path).toEqual(["chart", "fileKeys"]);
      expect(refused.error?.issues[0].message).toBe(
        "A new chart can have at most 50 files. Add the rest from the chart's page once it is saved.",
      );
    });

    it.each([
      { what: "an empty id", id: "" },
      { what: "an id of only spaces", id: "   " },
      { what: "an id longer than any the app makes", id: "g".repeat(65) },
    ])("refuses $what in genreIds", ({ id }) => {
      const result = chartFormSchema.safeParse({
        chart: { ...validChartBase, genreIds: [id] },
        project: validProject,
      });

      expect(result.success).toBe(false);
      expect(result.error?.issues[0].message).toBe("Invalid genre");
    });
  });

  describe("R2 storage keys are parsed, not merely non-empty", () => {
    it("rejects a cover key that is not a cover object", () => {
      const result = chartFormSchema.safeParse({
        chart: { ...validChartBase, coverImageUrl: "files/abc/xyz-pattern.pdf" },
        project: validProject,
      });

      expect(result.success).toBe(false);
    });

    it("rejects a cover key that is not one of this app's keys at all", () => {
      const result = chartFormSchema.safeParse({
        chart: { ...validChartBase, coverThumbnailUrl: "covers/abc/nested/thumb.webp" },
        project: validProject,
      });

      expect(result.success).toBe(false);
    });

    it("rejects an attached file key that is not a chart-file object", () => {
      const result = chartFormSchema.safeParse({
        chart: {
          ...validChartBase,
          fileKeys: [
            {
              key: "covers/abc/xyz-photo.jpg",
              filename: "photo.jpg",
              mimeType: "image/jpeg",
              fileSize: 1024,
            },
          ],
        },
        project: validProject,
      });

      expect(result.success).toBe(false);
    });

    it("accepts a well-formed attached file key", () => {
      const result = chartFormSchema.safeParse({
        chart: {
          ...validChartBase,
          fileKeys: [
            {
              key: "files/unsaved/abc-pattern.pdf",
              filename: "pattern.pdf",
              mimeType: "application/pdf",
              fileSize: 1024,
            },
          ],
        },
        project: validProject,
      });

      expect(result.success).toBe(true);
    });
  });

  describe("project FK fields (storageLocationId, stitchingAppId, fabricId)", () => {
    it("accepts null storageLocationId", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, storageLocationId: null },
      });
      expect(result.success).toBe(true);
    });

    it("accepts a string storageLocationId", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, storageLocationId: "loc-123" },
      });
      assertSuccess(result);
      expect(result.data.project.storageLocationId).toBe("loc-123");
    });

    it("accepts null stitchingAppId", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, stitchingAppId: null },
      });
      expect(result.success).toBe(true);
    });

    it("accepts a string stitchingAppId", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, stitchingAppId: "app-456" },
      });
      assertSuccess(result);
      expect(result.data.project.stitchingAppId).toBe("app-456");
    });

    it("accepts null fabricId", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, fabricId: null },
      });
      expect(result.success).toBe(true);
    });

    it("accepts a string fabricId", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, fabricId: "fab-789" },
      });
      assertSuccess(result);
      expect(result.data.project.fabricId).toBe("fab-789");
    });

    it("does NOT have projectBin field in project schema", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, projectBin: "Bin A" },
      });
      assertSuccess(result);
      expect(result.data.project).not.toHaveProperty("projectBin");
    });

    it("does NOT have ipadApp field in project schema", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, ipadApp: "Saga" },
      });
      assertSuccess(result);
      expect(result.data.project).not.toHaveProperty("ipadApp");
    });
  });

  describe("status enum derived from PROJECT_STATUSES", () => {
    it("accepts all PROJECT_STATUSES values", () => {
      for (const status of PROJECT_STATUSES) {
        const result = chartFormSchema.safeParse({
          chart: validChartBase,
          project: { ...validProject, status },
        });
        expect(result.success).toBe(true);
      }
    });

    it("rejects invalid status values", () => {
      const result = chartFormSchema.safeParse({
        chart: validChartBase,
        project: { ...validProject, status: "INVALID_STATUS" },
      });

      expect(result.success).toBe(false);
    });
  });

  describe("stitch count or dimensions", () => {
    function parseSize(size: { stitchCount: number; stitchesWide: number; stitchesHigh: number }) {
      return chartFormSchema.safeParse({
        chart: { ...validChartBase, ...size },
        project: validProject,
      });
    }

    it.each([
      ["neither", { stitchCount: 0, stitchesWide: 0, stitchesHigh: 0 }],
      ["a width alone", { stitchCount: 0, stitchesWide: 100, stitchesHigh: 0 }],
      ["a height alone", { stitchCount: 0, stitchesWide: 0, stitchesHigh: 50 }],
    ])("refuses a chart with %s, naming what is missing", (_label, size) => {
      const result = parseSize(size);

      expect(result.success).toBe(false);
      expect(result.error?.issues).toEqual([
        expect.objectContaining({
          path: ["chart", "stitchCount"],
          message: "Provide stitch count or dimensions",
        }),
      ]);
    });

    it.each([
      ["a stitch count alone", { stitchCount: 5000, stitchesWide: 0, stitchesHigh: 0 }],
      ["both dimensions alone", { stitchCount: 0, stitchesWide: 100, stitchesHigh: 50 }],
    ])("accepts a chart with %s", (_label, size) => {
      expect(parseSize(size).success).toBe(true);
    });
  });

  describe("genre cap (Beth's ruling, 2026-10-25)", () => {
    const withGenres = (count: number) => ({
      chart: {
        ...validChartBase,
        genreIds: Array.from({ length: count }, (_, i) => `genre-${i}`),
      },
      project: validProject,
    });

    it("accepts a chart tagged with 50 genres", () => {
      expect(chartFormSchema.safeParse(withGenres(50)).success).toBe(true);
    });

    it("refuses a 51st genre in plain words", () => {
      const result = chartFormSchema.safeParse(withGenres(51));
      expect(result.success).toBe(false);
      expect(result.error?.issues[0].message).toBe("A chart can have at most 50 genres");
      expect(result.error?.issues[0].path).toEqual(["chart", "genreIds"]);
    });
  });
});

describe("chartFormSchema optional-field convention", () => {
  it("stores blank chart notes as absent rather than an empty string", () => {
    const result = chartFormSchema.safeParse({
      chart: { ...validChartBase, notes: "   " },
      project: validProject,
    });

    assertSuccess(result);
    expect(result.data.chart.notes).toBeNull();
  });

  it("reads a cleared designer or series selection as no selection", () => {
    const result = chartFormSchema.safeParse({
      chart: { ...validChartBase, designerId: "", seriesId: "" },
      project: validProject,
    });

    assertSuccess(result);
    expect(result.data.chart.designerId).toBeNull();
    expect(result.data.chart.seriesId).toBeNull();
  });

  it("reads cleared project selections as no selection", () => {
    const result = chartFormSchema.safeParse({
      chart: validChartBase,
      project: {
        ...validProject,
        storageLocationId: "",
        stitchingAppId: "",
        fabricId: "",
        preferredStartSeason: "",
      },
    });

    assertSuccess(result);
    expect(result.data.project.storageLocationId).toBeNull();
    expect(result.data.project.stitchingAppId).toBeNull();
    expect(result.data.project.fabricId).toBeNull();
    expect(result.data.project.preferredStartSeason).toBeNull();
  });

  it("keeps a left-out fabric left out, so an edit save does not read it as no fabric", () => {
    const result = chartFormSchema.safeParse({ chart: validChartBase, project: validProject });

    assertSuccess(result);
    expect(result.data.project.fabricId).toBeUndefined();
  });
});

describe("designerSchema", () => {
  it("stores blank notes and a blank website as absent", () => {
    const result = designerSchema.safeParse({
      name: "Some Designer",
      website: "   ",
      notes: "   ",
    });

    assertSuccess(result);
    expect(result.data.website).toBeNull();
    expect(result.data.notes).toBeNull();
  });

  it("still rejects a website that is not a link", () => {
    expect(() => designerSchema.parse({ name: "Some Designer", website: "not a link" })).toThrow(
      "Must be a valid URL",
    );
  });
});

describe("batchSupplySchema", () => {
  it.each([
    [
      "a thread's stitch count",
      { threads: [{ supplyId: "t1", stitchCount: 12.5, need: 1, isNeedOverridden: false }] },
      "Stitch count must be a whole number.",
    ],
    [
      "a thread's need",
      { threads: [{ supplyId: "t1", stitchCount: 10, need: 2.5, isNeedOverridden: false }] },
      "Need must be a whole number.",
    ],
    ["a bead's need", { beads: [{ supplyId: "b1", need: 2.5 }] }, "Need must be a whole number."],
    [
      "a specialty item's need",
      { specialty: [{ supplyId: "s1", need: 2.5 }] },
      "Need must be a whole number.",
    ],
    [
      "a thread's have",
      {
        threads: [{ supplyId: "t1", stitchCount: 10, need: 2, have: 0.5, isNeedOverridden: false }],
      },
      "Have must be a whole number.",
    ],
    [
      "a bead's have",
      { beads: [{ supplyId: "b1", need: 2, have: 0.5 }] },
      "Have must be a whole number.",
    ],
    [
      "a specialty item's have",
      { specialty: [{ supplyId: "s1", need: 2, have: 0.5 }] },
      "Have must be a whole number.",
    ],
  ])("names the box for a fraction in %s", (_label, payload, message) => {
    expect(batchSupplySchema.safeParse(payload).error?.issues[0].message).toBe(message);
  });

  it("says in plain words that a supply needs at least 1", () => {
    const result = batchSupplySchema.safeParse({
      threads: [],
      beads: [{ supplyId: "b1", need: 0 }],
      specialty: [],
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Every supply needs at least 1");
  });

  it("lets a thread's need be unknown, as null", () => {
    const result = batchSupplySchema.safeParse({
      threads: [{ supplyId: "t1", stitchCount: 5000, need: null, isNeedOverridden: false }],
    });
    expect(result.success).toBe(true);
    expect(result.data?.threads[0].need).toBeNull();
  });

  it("refuses an unknown need on a bead or specialty item", () => {
    expect(batchSupplySchema.safeParse({ beads: [{ supplyId: "b1", need: null }] }).success).toBe(
      false,
    );
    expect(
      batchSupplySchema.safeParse({ specialty: [{ supplyId: "s1", need: null }] }).success,
    ).toBe(false);
  });

  it("validates correct input with threads, beads, and specialty arrays", () => {
    const result = batchSupplySchema.safeParse({
      threads: [
        { supplyId: "t1", stitchCount: 500, need: 2, isNeedOverridden: false },
        { supplyId: "t2", stitchCount: 100, need: 1, isNeedOverridden: true },
      ],
      beads: [{ supplyId: "b1", need: 1 }],
      specialty: [{ supplyId: "s1", need: 1 }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty supplyId strings", () => {
    const result = batchSupplySchema.safeParse({
      threads: [{ supplyId: "", stitchCount: 100, need: 1, isNeedOverridden: false }],
      beads: [],
      specialty: [],
    });
    expect(result.success).toBe(false);
  });

  it("enforces max 500 items per type", () => {
    const tooManyThreads = Array.from({ length: 501 }, (_, i) => ({
      supplyId: `t-${i}`,
      stitchCount: 100,
      need: 1,
      isNeedOverridden: false,
    }));
    const tooManyOthers = tooManyThreads.map(({ supplyId, need }) => ({ supplyId, need }));

    expect(batchSupplySchema.safeParse({ threads: tooManyThreads }).success).toBe(false);
    expect(batchSupplySchema.safeParse({ beads: tooManyOthers }).success).toBe(false);
    expect(batchSupplySchema.safeParse({ specialty: tooManyOthers }).success).toBe(false);
    expect(
      batchSupplySchema.safeParse({
        threads: tooManyThreads.slice(1),
        beads: tooManyOthers.slice(1),
        specialty: tooManyOthers.slice(1),
      }).success,
    ).toBe(true);
  });

  it("allows empty arrays (no supplies is valid)", () => {
    const result = batchSupplySchema.safeParse({
      threads: [],
      beads: [],
      specialty: [],
    });
    expect(result.success).toBe(true);
  });

  it("defaults missing arrays to empty", () => {
    const result = batchSupplySchema.safeParse({});
    assertSuccess(result);
    expect(result.data.threads).toEqual([]);
    expect(result.data.beads).toEqual([]);
    expect(result.data.specialty).toEqual([]);
  });

  it("rejects need < 1 for threads", () => {
    const result = batchSupplySchema.safeParse({
      threads: [{ supplyId: "t1", stitchCount: 100, need: 0, isNeedOverridden: false }],
    });
    expect(result.success).toBe(false);
  });

  it.each([
    [
      "thread",
      { threads: [{ supplyId: "t1", stitchCount: 1, need: 1, have: -1, isNeedOverridden: false }] },
    ],
    ["bead", { beads: [{ supplyId: "b1", need: 1, have: -1 }] }],
    ["specialty item", { specialty: [{ supplyId: "s1", need: 1, have: -1 }] }],
  ])("rejects a negative have for a %s", (_label, payload) => {
    expect(batchSupplySchema.safeParse(payload).success).toBe(false);
  });

  it("rejects negative stitchCount for threads", () => {
    const result = batchSupplySchema.safeParse({
      threads: [{ supplyId: "t1", stitchCount: -1, need: 1, isNeedOverridden: false }],
    });
    expect(result.success).toBe(false);
  });
});

describe("parts expected", () => {
  const parse = (project: object) => chartFormSchema.safeParse({ chart: validChartBase, project });

  it("keeps a number, and an emptied box as none", () => {
    expect(parse({ partsExpected: 12 }).data?.project.partsExpected).toBe(12);
    expect(parse({ partsExpected: null }).data?.project.partsExpected).toBeNull();
  });

  it("stays unsaid when left out, so an edit without it keeps what is saved", () => {
    expect(parse({}).data?.project.partsExpected).toBeUndefined();
  });

  it.each([0, -3, 2.5])("refuses %s", (partsExpected) => {
    expect(parse({ partsExpected }).success).toBe(false);
  });
});

describe("a figure or date the database cannot hold", () => {
  const tooBig = (box: string) =>
    `${box} is too big to save. The largest number it can hold is 2,147,483,647.`;

  it.each([
    ["stitchesWide", "Width"],
    ["stitchesHigh", "Height"],
    ["stitchCount", "Stitch count"],
    ["kitColorCount", "Kit color count"],
  ])("refuses a %s past the limit, naming its box", (field, box) => {
    const result = chartFormSchema.safeParse({
      chart: { ...validChartBase, [field]: 2147483648 },
      project: {},
    });

    expect(result.error?.issues[0].message).toBe(tooBig(box));
  });

  it("refuses starting stitches past the limit", () => {
    const result = chartFormSchema.safeParse({
      chart: validChartBase,
      project: { startingStitches: 2147483648 },
    });

    expect(result.error?.issues[0].message).toBe(tooBig("Starting stitches"));
  });

  it("refuses parts expected past the limit", () => {
    const result = chartFormSchema.safeParse({
      chart: validChartBase,
      project: { partsExpected: 2147483648 },
    });

    expect(result.error?.issues[0].message).toBe(tooBig("Parts expected"));
  });

  it.each([
    ["startDate", "Start date"],
    ["finishDate", "Finish date"],
    ["ffoDate", "FFO date"],
  ])("says which date is wrong when %s has a five-digit year", (field, box) => {
    const result = chartFormSchema.safeParse({
      chart: validChartBase,
      project: { [field]: "20266-01-15" },
    });

    expect(result.error?.issues[0].message).toBe(`${box} doesn't look right. Check the year.`);
  });
});
