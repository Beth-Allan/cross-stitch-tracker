import { describe, it, expect } from "vitest";
import { NO_PARTS } from "@/__tests__/mocks";
import {
  getStatusGroup,
  computeKittingDots,
  transformToGalleryCard,
  compareFn,
  filterAndSort,
  STATUS_GRADIENT_CLASSES,
  getCelebrationClasses,
  STATUS_SORT_ORDER,
  SIZE_SORT_ORDER,
} from "./gallery-utils";
import type { GalleryChartData } from "@/types/chart";
import { createMockGalleryCard, createProjectSupplies } from "@/__tests__/mocks/factories";

describe("getStatusGroup", () => {
  it("maps IN_PROGRESS to wip", () => {
    expect(getStatusGroup("IN_PROGRESS")).toBe("wip");
  });

  it("maps ON_HOLD to wip", () => {
    expect(getStatusGroup("ON_HOLD")).toBe("wip");
  });

  it("maps UNSTARTED to unstarted", () => {
    expect(getStatusGroup("UNSTARTED")).toBe("unstarted");
  });

  it("maps KITTING to unstarted", () => {
    expect(getStatusGroup("KITTING")).toBe("unstarted");
  });

  it("maps KITTED to unstarted", () => {
    expect(getStatusGroup("KITTED")).toBe("unstarted");
  });

  it("maps FINISHED to finished", () => {
    expect(getStatusGroup("FINISHED")).toBe("finished");
  });

  it("maps FFO to finished", () => {
    expect(getStatusGroup("FFO")).toBe("finished");
  });
});

describe("computeKittingDots", () => {
  const noSupplies = { supplies: createProjectSupplies() };
  const acquired = { quantityRequired: 1, quantityAcquired: 1 };
  const unacquired = { quantityRequired: 1, quantityAcquired: 0 };

  it("returns fulfilled for fabric when project has fabric", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: { id: "f1" },
      ...noSupplies,
    });
    expect(result.fabricStatus).toBe("fulfilled");
  });

  it("returns needed for fabric when project has no fabric", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      ...noSupplies,
    });
    expect(result.fabricStatus).toBe("needed");
  });

  it("returns not-applicable for threads when none linked", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      ...noSupplies,
    });
    expect(result.threadStatus).toBe("not-applicable");
  });

  it("returns partial for threads when some are not acquired", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ threads: [acquired, unacquired, acquired] }),
    });
    expect(result.threadStatus).toBe("partial");
  });

  it("returns fulfilled for threads when all are acquired", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ threads: [acquired, acquired, acquired] }),
    });
    expect(result.threadStatus).toBe("fulfilled");
  });

  it("returns needed for threads when none are acquired yet", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ threads: [unacquired, unacquired] }),
    });
    expect(result.threadStatus).toBe("needed");
  });

  it("returns not-applicable for beads when none linked", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      ...noSupplies,
    });
    expect(result.beadsStatus).toBe("not-applicable");
  });

  it("returns fulfilled for beads when all acquired", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ beads: [acquired, acquired] }),
    });
    expect(result.beadsStatus).toBe("fulfilled");
  });

  it("returns partial for beads when some not acquired", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ beads: [acquired, unacquired] }),
    });
    expect(result.beadsStatus).toBe("partial");
  });

  it("returns not-applicable for specialty when none linked", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      ...noSupplies,
    });
    expect(result.specialtyStatus).toBe("not-applicable");
  });

  it("returns fulfilled for specialty when all acquired", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ specialty: [acquired] }),
    });
    expect(result.specialtyStatus).toBe("fulfilled");
  });
  it("returns partial for a junction whose only progress is a part-gathered row", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ threads: [{ quantityRequired: 4, quantityAcquired: 1 }] }),
    });
    expect(result.threadStatus).toBe("partial");
  });

  it("never reads threads as fulfilled while a line's need is unknown — it is still to buy", () => {
    const unknownNeed = { quantityRequired: null, quantityAcquired: 0 };
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({ threads: [acquired, unknownNeed] }),
    });
    expect(result.threadStatus).not.toBe("fulfilled");
    expect(result.threadStatus).toBe("partial");
  });

  it("does not count skeins bought against an unknown need as fulfilling it", () => {
    const result = computeKittingDots({
      isFormalKit: false,
      fabric: null,
      supplies: createProjectSupplies({
        threads: [{ quantityRequired: null, quantityAcquired: 3 }],
      }),
    });
    expect(result.threadStatus).toBe("partial");
  });
});

describe("computeKittingDots for a formal kit (KIT-008)", () => {
  const unacquired = { quantityRequired: 1, quantityAcquired: 0 };

  it("checks off fabric and thread with nothing linked or listed", () => {
    const result = computeKittingDots({
      isFormalKit: true,
      fabric: null,
      supplies: createProjectSupplies(),
    });
    expect(result).toEqual({
      fabricStatus: "fulfilled",
      threadStatus: "fulfilled",
      beadsStatus: "not-applicable",
      specialtyStatus: "not-applicable",
    });
  });

  it("checks off listed threads never marked bought, and leaves beads and specialty to be bought", () => {
    const result = computeKittingDots({
      isFormalKit: true,
      fabric: null,
      supplies: createProjectSupplies({
        threads: [unacquired],
        beads: [unacquired],
        specialty: [unacquired],
      }),
    });
    expect(result.threadStatus).toBe("fulfilled");
    expect(result.beadsStatus).toBe("needed");
    expect(result.specialtyStatus).toBe("needed");
  });
});

describe("transformToGalleryCard", () => {
  const baseChart: GalleryChartData = {
    id: "chart-1",
    name: "My Cross Stitch",
    designerId: "d1",
    coverImageUrl: "covers/img.jpg",
    coverThumbnailUrl: "covers/thumb.jpg",
    focalPointX: null,
    focalPointY: null,
    stitchCount: 10000,
    stitchCountApproximate: false,
    stitchesWide: 100,
    stitchesHigh: 100,
    isPaperChart: false,
    isFormalKit: false,
    isSAL: false,
    kitColorCount: null,
    dateAdded: new Date("2026-01-15"),
    notes: null,
    seriesId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    series: null,
    designer: {
      id: "d1",
      name: "Jane Doe",
      website: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    genres: [
      { id: "g1", name: "Sampler", createdAt: new Date(), updatedAt: new Date() },
      { id: "g2", name: "Floral", createdAt: new Date(), updatedAt: new Date() },
    ],
    project: {
      id: "proj-1",
      status: "IN_PROGRESS",
      wantToStartNext: true,
      kitUpFirst: true,
      stitchesCompleted: 2500,
      startDate: new Date("2026-02-01"),
      finishDate: null,
      ffoDate: null,
      ...NO_PARTS,
      _count: { parts: 0 },
      fabric: { id: "f1" },
      group: null,
      supplies: createProjectSupplies({
        threads: Array.from({ length: 12 }, () => ({
          quantityRequired: 1,
          quantityAcquired: 1,
        })),
        specialty: [{ quantityRequired: 1, quantityAcquired: 1 }],
      }),
    },
  };

  const imageUrls: Record<string, string> = {
    "covers/img.jpg": "https://r2.example.com/covers/img.jpg?signed",
    "covers/thumb.jpg": "https://r2.example.com/covers/thumb.jpg?signed",
  };

  it("maps all fields correctly", () => {
    const card = transformToGalleryCard(baseChart, imageUrls);

    expect(card.chartId).toBe("chart-1");
    expect(card.projectId).toBe("proj-1");
    expect(card.name).toBe("My Cross Stitch");
    expect(card.designerName).toBe("Jane Doe");
    expect(card.coverImageUrl).toBe("https://r2.example.com/covers/img.jpg?signed");
    expect(card.coverThumbnailUrl).toBe("https://r2.example.com/covers/thumb.jpg?signed");
    expect(card.status).toBe("IN_PROGRESS");
    expect(card.statusGroup).toBe("wip");
    expect(card.wantToStartNext).toBe(true);
    expect(card.genres).toEqual(["Sampler", "Floral"]);
    expect(card.sizeCategory).toBe("Medium");
    expect(card.stitchCount).toBe(10000);
    expect(card.stitchCountApproximate).toBe(false);
    expect(card.dateAdded).toEqual(new Date("2026-01-15"));
  });

  it("carries the kit-up-first mark only while something is left to kit", () => {
    const kitted = transformToGalleryCard(baseChart, imageUrls);
    expect([kitted.canKitUpFirst, kitted.kitUpFirst]).toEqual([false, false]);

    const noFabric = { ...baseChart, project: { ...baseChart.project!, fabric: null } };
    const short = transformToGalleryCard(noFabric, imageUrls);
    expect([short.canKitUpFirst, short.kitUpFirst]).toEqual([true, true]);

    const unmarked = { ...noFabric, project: { ...noFabric.project, kitUpFirst: false } };
    expect(transformToGalleryCard(unmarked, imageUrls).kitUpFirst).toBe(false);

    const noProject = transformToGalleryCard({ ...baseChart, project: null }, imageUrls);
    expect([noProject.canKitUpFirst, noProject.kitUpFirst]).toEqual([false, false]);
  });

  it("computes progressPercent correctly", () => {
    const card = transformToGalleryCard(baseChart, imageUrls);
    expect(card.progressPercent).toBe(25); // 2500/10000 = 25%
  });

  it("computes kitting dots from project data", () => {
    const card = transformToGalleryCard(baseChart, imageUrls);
    expect(card.fabricStatus).toBe("fulfilled");
    expect(card.threadStatus).toBe("fulfilled");
    // IN_PROGRESS with 0 beads = not-applicable
    expect(card.beadsStatus).toBe("not-applicable");
    expect(card.specialtyStatus).toBe("fulfilled");
  });

  it("checks off a formal kit's fabric and thread from the chart's own mark", () => {
    const kit: GalleryChartData = {
      ...baseChart,
      isFormalKit: true,
      project: { ...baseChart.project!, fabric: null, supplies: createProjectSupplies() },
    };
    const card = transformToGalleryCard(kit, imageUrls);
    expect(card.fabricStatus).toBe("fulfilled");
    expect(card.threadStatus).toBe("fulfilled");
  });

  it("maps supply counts from the project's supply rollup", () => {
    const card = transformToGalleryCard(baseChart, imageUrls);
    expect(card.threadColourCount).toBe(12);
    expect(card.beadTypeCount).toBe(0);
    expect(card.specialtyItemCount).toBe(1);
  });

  it("handles chart with no project (defaults to UNSTARTED)", () => {
    const chartNoProject: GalleryChartData = {
      ...baseChart,
      project: null,
      designer: null,
    };
    const card = transformToGalleryCard(chartNoProject, imageUrls);

    expect(card.status).toBe("UNSTARTED");
    expect(card.statusGroup).toBe("unstarted");
    expect(card.designerName).toBe("Unknown");
    expect(card.stitchesCompleted).toBe(0);
    expect(card.progressPercent).toBe(0);
    expect(card.fabricStatus).toBe("needed");
    expect(card.threadStatus).toBe("not-applicable");
    expect(card.beadsStatus).toBe("not-applicable");
    expect(card.specialtyStatus).toBe("not-applicable");
    expect(card.threadColourCount).toBe(0);
    expect(card.beadTypeCount).toBe(0);
    expect(card.specialtyItemCount).toBe(0);
  });

  it("handles missing cover image URLs gracefully", () => {
    const chartNoCover: GalleryChartData = {
      ...baseChart,
      coverImageUrl: null,
      coverThumbnailUrl: null,
    };
    const card = transformToGalleryCard(chartNoCover, imageUrls);
    expect(card.coverImageUrl).toBeNull();
    expect(card.coverThumbnailUrl).toBeNull();
  });

  it("computes stitch count from dimensions when stitchCount is 0", () => {
    const chartDimensions: GalleryChartData = {
      ...baseChart,
      stitchCount: 0,
      stitchesWide: 200,
      stitchesHigh: 300,
    };
    const card = transformToGalleryCard(chartDimensions, imageUrls);
    expect(card.stitchCount).toBe(60000); // 200*300
    expect(card.stitchCountApproximate).toBe(true);
    expect(card.sizeCategory).toBe("BAP"); // 60k > 50k
  });

  it("returns 0 progressPercent when stitchCount is 0", () => {
    const chartZero: GalleryChartData = {
      ...baseChart,
      stitchCount: 0,
      stitchesWide: 0,
      stitchesHigh: 0,
    };
    const card = transformToGalleryCard(chartZero, imageUrls);
    expect(card.progressPercent).toBe(0);
  });

  it("passes through focalPointX and focalPointY when present on chart", () => {
    const chartWithFocal: GalleryChartData = {
      ...baseChart,
      focalPointX: 0.3,
      focalPointY: 0.7,
    };
    const card = transformToGalleryCard(chartWithFocal, imageUrls);
    expect(card.focalPointX).toBe(0.3);
    expect(card.focalPointY).toBe(0.7);
  });

  it("returns null for focalPointX/Y when chart has no focal point", () => {
    const chartNoFocal: GalleryChartData = {
      ...baseChart,
      focalPointX: null,
      focalPointY: null,
    };
    const card = transformToGalleryCard(chartNoFocal, imageUrls);
    expect(card.focalPointX).toBeNull();
    expect(card.focalPointY).toBeNull();
  });

  it("maps _count.files > 0 to hasDigitalCopy: true", () => {
    const chartWithFiles: GalleryChartData = {
      ...baseChart,
      _count: { files: 3 },
    };
    const card = transformToGalleryCard(chartWithFiles, imageUrls);
    expect(card.hasDigitalCopy).toBe(true);
  });

  it("maps _count.files === 0 to hasDigitalCopy: false", () => {
    const chartNoFiles: GalleryChartData = {
      ...baseChart,
      _count: { files: 0 },
    };
    const card = transformToGalleryCard(chartNoFiles, imageUrls);
    expect(card.hasDigitalCopy).toBe(false);
  });

  it("maps missing _count to hasDigitalCopy: false", () => {
    const card = transformToGalleryCard(baseChart, imageUrls);
    expect(card.hasDigitalCopy).toBe(false);
  });

  it("maps series.id to seriesId when chart has series", () => {
    const chartWithSeries: GalleryChartData = {
      ...baseChart,
      series: { id: "s1", name: "Test Series" },
    };
    const card = transformToGalleryCard(chartWithSeries, imageUrls);
    expect(card.seriesId).toBe("s1");
  });

  it("maps series.name to seriesName when chart has series", () => {
    const chartWithSeries: GalleryChartData = {
      ...baseChart,
      series: { id: "s1", name: "Test Series" },
    };
    const card = transformToGalleryCard(chartWithSeries, imageUrls);
    expect(card.seriesName).toBe("Test Series");
  });

  it("sets seriesId to null when chart has no series", () => {
    const chartNoSeries: GalleryChartData = {
      ...baseChart,
      series: null,
    };
    const card = transformToGalleryCard(chartNoSeries, imageUrls);
    expect(card.seriesId).toBeNull();
  });

  it("sets seriesName to null when chart has no series", () => {
    const chartNoSeries: GalleryChartData = {
      ...baseChart,
      series: null,
    };
    const card = transformToGalleryCard(chartNoSeries, imageUrls);
    expect(card.seriesName).toBeNull();
  });
});

describe("compareFn", () => {
  it("sorts by name ascending (A-Z)", () => {
    const a = createMockGalleryCard({ name: "Alpha" });
    const b = createMockGalleryCard({ name: "Beta" });
    const sorter = compareFn("name", "asc");
    expect(sorter(a, b)).toBeLessThan(0);
  });

  it("sorts by name descending (Z-A)", () => {
    const a = createMockGalleryCard({ name: "Alpha" });
    const b = createMockGalleryCard({ name: "Beta" });
    const sorter = compareFn("name", "desc");
    expect(sorter(a, b)).toBeGreaterThan(0);
  });

  it("sorts by dateAdded descending (newest first)", () => {
    const older = createMockGalleryCard({ dateAdded: new Date("2026-01-01") });
    const newer = createMockGalleryCard({ dateAdded: new Date("2026-03-01") });
    const sorter = compareFn("dateAdded", "desc");
    expect(sorter(newer, older)).toBeLessThan(0); // newer comes first
  });

  it("sorts by designer ascending, null designers last", () => {
    const known = createMockGalleryCard({ designerName: "Alice" });
    const unknown = createMockGalleryCard({ designerName: "Unknown" });
    const sorter = compareFn("designer", "asc");
    expect(sorter(known, unknown)).toBeLessThan(0);
  });

  it("sorts by status ascending (UNSTARTED < KITTING < ... < FFO)", () => {
    const unstarted = createMockGalleryCard({ status: "UNSTARTED" });
    const ffo = createMockGalleryCard({ status: "FFO" });
    const sorter = compareFn("status", "asc");
    expect(sorter(unstarted, ffo)).toBeLessThan(0);
  });

  it("sorts by stitchCount descending (largest first)", () => {
    const small = createMockGalleryCard({ stitchCount: 1000 });
    const large = createMockGalleryCard({ stitchCount: 50000 });
    const sorter = compareFn("stitchCount", "desc");
    expect(sorter(large, small)).toBeLessThan(0);
  });

  it("sorts by progress ascending (least complete first)", () => {
    const low = createMockGalleryCard({ progressPercent: 10 });
    const high = createMockGalleryCard({ progressPercent: 80 });
    const sorter = compareFn("progress", "asc");
    expect(sorter(low, high)).toBeLessThan(0);
  });

  it("sorts by progress descending (most complete first)", () => {
    const low = createMockGalleryCard({ progressPercent: 10 });
    const high = createMockGalleryCard({ progressPercent: 80 });
    const sorter = compareFn("progress", "desc");
    expect(sorter(high, low)).toBeLessThan(0);
  });

  it("sorts by size descending (BAP > Large > Medium > Small > Mini)", () => {
    const mini = createMockGalleryCard({ sizeCategory: "Mini" });
    const bap = createMockGalleryCard({ sizeCategory: "BAP" });
    const sorter = compareFn("size", "desc");
    expect(sorter(bap, mini)).toBeLessThan(0);
  });

  it("sorts a card with no size below Mini", () => {
    const none = createMockGalleryCard({ sizeCategory: null });
    const mini = createMockGalleryCard({ sizeCategory: "Mini" });
    expect(compareFn("size", "asc")(none, mini)).toBeLessThan(0);
    expect(compareFn("size", "desc")(none, mini)).toBeGreaterThan(0);
  });

  it("sorts by size ascending (Mini < Small < Medium < Large < BAP)", () => {
    const mini = createMockGalleryCard({ sizeCategory: "Mini" });
    const large = createMockGalleryCard({ sizeCategory: "Large" });
    const sorter = compareFn("size", "asc");
    expect(sorter(mini, large)).toBeLessThan(0);
  });
});

describe("getCelebrationClasses", () => {
  it("returns violet classes for FINISHED", () => {
    const classes = getCelebrationClasses("FINISHED");
    expect(classes).not.toBeNull();
    expect(classes).toContain("border-violet-500");
  });

  it("returns rose classes for FFO", () => {
    const classes = getCelebrationClasses("FFO");
    expect(classes).not.toBeNull();
    expect(classes).toContain("border-rose-500");
  });

  it("returns null for IN_PROGRESS", () => {
    expect(getCelebrationClasses("IN_PROGRESS")).toBeNull();
  });

  it("returns null for UNSTARTED", () => {
    expect(getCelebrationClasses("UNSTARTED")).toBeNull();
  });
});

describe("STATUS_GRADIENT_CLASSES", () => {
  it("has 7 entries, one per ProjectStatus", () => {
    expect(Object.keys(STATUS_GRADIENT_CLASSES)).toHaveLength(7);
  });

  it("has Tailwind gradient classes for all ProjectStatus values", () => {
    const statuses = [
      "UNSTARTED",
      "KITTING",
      "KITTED",
      "IN_PROGRESS",
      "ON_HOLD",
      "FINISHED",
      "FFO",
    ];
    for (const status of statuses) {
      expect(STATUS_GRADIENT_CLASSES).toHaveProperty(status);
      const classes = STATUS_GRADIENT_CLASSES[status as keyof typeof STATUS_GRADIENT_CLASSES];
      expect(classes).toContain("bg-gradient-to-br");
      expect(classes).toContain("dark:");
    }
  });
});

describe("STATUS_SORT_ORDER", () => {
  it("orders UNSTARTED before FFO", () => {
    expect(STATUS_SORT_ORDER.UNSTARTED).toBeLessThan(STATUS_SORT_ORDER.FFO);
  });

  it("has 7 entries", () => {
    expect(Object.keys(STATUS_SORT_ORDER)).toHaveLength(7);
  });
});

describe("SIZE_SORT_ORDER", () => {
  it("orders Mini before BAP", () => {
    expect(SIZE_SORT_ORDER.Mini).toBeLessThan(SIZE_SORT_ORDER.BAP);
  });

  it("has 5 entries", () => {
    expect(Object.keys(SIZE_SORT_ORDER)).toHaveLength(5);
  });
});

describe("filterAndSort series filter", () => {
  const defaultOpts = {
    search: "",
    statusFilter: [] as string[],
    sizeFilter: [] as string[],
    seriesFilter: [] as string[],
    sort: "name" as const,
    dir: "asc" as const,
  };

  const cards = [
    createMockGalleryCard({ chartId: "c1", name: "Alpha", seriesId: "s1", seriesName: "Dragons" }),
    createMockGalleryCard({ chartId: "c2", name: "Beta", seriesId: "s2", seriesName: "Florals" }),
    createMockGalleryCard({ chartId: "c3", name: "Gamma", seriesId: "s1", seriesName: "Dragons" }),
    createMockGalleryCard({ chartId: "c4", name: "Delta", seriesId: null, seriesName: null }),
  ];

  it("returns all cards when seriesFilter is empty", () => {
    const result = filterAndSort(cards, { ...defaultOpts, seriesFilter: [] });
    expect(result).toHaveLength(4);
  });

  it("filters to cards with matching seriesId", () => {
    const result = filterAndSort(cards, { ...defaultOpts, seriesFilter: ["s1"] });
    expect(result).toHaveLength(2);
    expect(result.map((c) => c.name)).toEqual(["Alpha", "Gamma"]);
  });

  it("filters to cards matching any of multiple series", () => {
    const result = filterAndSort(cards, { ...defaultOpts, seriesFilter: ["s1", "s2"] });
    expect(result).toHaveLength(3);
    expect(result.map((c) => c.name)).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("filters to unassigned cards with __unassigned__ value", () => {
    const result = filterAndSort(cards, { ...defaultOpts, seriesFilter: ["__unassigned__"] });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Delta");
  });

  it("unions __unassigned__ with named series", () => {
    const result = filterAndSort(cards, {
      ...defaultOpts,
      seriesFilter: ["__unassigned__", "s1"],
    });
    expect(result).toHaveLength(3);
    expect(result.map((c) => c.name)).toEqual(["Alpha", "Delta", "Gamma"]);
  });

  it("returns empty array when no cards match nonexistent series", () => {
    const result = filterAndSort(cards, { ...defaultOpts, seriesFilter: ["nonexistent"] });
    expect(result).toHaveLength(0);
  });
});

describe("createMockGalleryCard series defaults", () => {
  it("includes seriesId and seriesName with null defaults", () => {
    const card = createMockGalleryCard();
    expect(card.seriesId).toBeNull();
    expect(card.seriesName).toBeNull();
  });

  it("accepts seriesId and seriesName overrides", () => {
    const card = createMockGalleryCard({ seriesId: "s1", seriesName: "My Series" });
    expect(card.seriesId).toBe("s1");
    expect(card.seriesName).toBe("My Series");
  });
});
