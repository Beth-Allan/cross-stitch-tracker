import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertSuccess, CAUGHT_UP, FOURTH_PART_IN } from "@/__tests__/mocks";
import type { ProjectStatus } from "@/generated/prisma/client";

/**
 * One project's total, and how its parts stand, read by the real query behind every screen that shows
 * them. The screens agree only if each query fetches the parts, which a mocked client would hand back
 * whether it asked or not.
 */

let database: StatsDatabase;

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));
vi.mock("@/lib/db", () => ({
  get prisma() {
    return database.prisma;
  },
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: (query: () => unknown) => query,
}));

const { getChart, getChartsForGallery } = await import("@/lib/actions/chart-actions");
const { getMainDashboardData, getSpotlightProject } =
  await import("@/lib/actions/dashboard-actions");
const { getDesigner } = await import("@/lib/actions/designer-actions");
const { getGenre } = await import("@/lib/actions/genre-actions");
const { followPartsSum, keepOwnCount, updatePart } = await import("@/lib/actions/part-actions");
const { getFabricRequirements, getWhatsNextProjects } =
  await import("@/lib/actions/pattern-dive-actions");
const { getProjectDashboardData } = await import("@/lib/actions/project-dashboard-actions");
const { getSeriesDetail } = await import("@/lib/actions/series-actions");
const { createSession, getActiveProjectsForPicker } = await import("@/lib/actions/session-actions");
const { getShoppingCartData } = await import("@/lib/actions/shopping-cart-actions");
const { getProjectCompletionEstimate, getCompletionEstimates } =
  await import("@/lib/queries/stats/completion-estimates");
const { getFastestCompletions } = await import("@/lib/queries/stats/fastest-completions");
const { getHeroStats } = await import("@/lib/queries/stats/hero-stats");
const { getSizeBreakdown } = await import("@/lib/queries/stats/size-breakdown");
const { transformToGalleryCard } = await import("@/components/features/gallery/gallery-utils");
const { chartTotalStitches, countDisagreement } = await import("@/lib/utils/size-category");

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(async () => {
  await database.reset();
  await database.prisma.designer.deleteMany();
  await database.prisma.genre.deleteMany();
  await database.prisma.series.deleteMany();
});

// Closing takes longer with every case here, past the default ten seconds
afterAll(() => database?.close(), 60_000);

interface Example {
  status?: ProjectStatus;
  stitchCount?: number;
  dimensions?: [number, number];
  partsExpected?: number | null;
  /** Each part's own count, or its [width, height] where that is all it has. */
  parts: (number | [number, number])[];
  /** How many of the parts are finished, from the first. */
  finishedParts?: number;
  stitchesCompleted?: number;
  wantToStartNext?: boolean;
  kitUpFirst?: boolean;
  finishDate?: Date;
}

async function chartWith({
  status = "IN_PROGRESS",
  stitchCount = 0,
  dimensions: [stitchesWide, stitchesHigh] = [0, 0],
  partsExpected = null,
  parts,
  finishedParts = 0,
  finishDate,
  ...project
}: Example) {
  const chart = await database.prisma.chart.create({
    data: {
      name: "Sampler",
      stitchCount,
      stitchesWide,
      stitchesHigh,
      designer: { create: { name: "Designer" } },
      genres: { create: { name: "Genre" } },
      series: { create: { name: "Series" } },
      project: {
        create: {
          userId: "user-1",
          status,
          partsExpected,
          startDate: finishDate && new Date("2026-01-01"),
          finishDate,
          ...project,
          parts: {
            create: parts.map((size, index) => ({
              name: `Part ${index + 1}`,
              sortOrder: index,
              finishedAt: index < finishedParts ? new Date("2026-06-01T12:00:00Z") : null,
              ...(typeof size === "number"
                ? { stitchCount: size }
                : { stitchesWide: size[0], stitchesHigh: size[1] }),
            })),
          },
        },
      },
    },
    include: { project: { include: { parts: { orderBy: { sortOrder: "asc" } } } }, genres: true },
  });
  return {
    chartId: chart.id,
    projectId: chart.project!.id,
    partIds: chart.project!.parts.map((part) => part.id),
    designerId: chart.designerId!,
    genreId: chart.genres[0].id,
    seriesId: chart.seriesId!,
  };
}

type Seeded = Awaited<ReturnType<typeof chartWith>>;

/** The total on each screen that lists a project being stitched. */
async function totalsOnScreen({ chartId, designerId, genreId, seriesId }: Seeded) {
  const [gallery, chart, designer, genre, series, main, spotlight, dashboard, picker, shopping] = [
    await getChartsForGallery(),
    await getChart(chartId),
    await getDesigner(designerId),
    await getGenre(genreId),
    await getSeriesDetail(seriesId),
    await getMainDashboardData(),
    await getSpotlightProject(),
    await getProjectDashboardData(),
    await getActiveProjectsForPicker(),
    await getShoppingCartData(),
  ];
  assertSuccess(picker);
  return {
    gallery: transformToGalleryCard(gallery[0], {}).stitchCount,
    projectPage: chartTotalStitches(chart!, chart!.project),
    designer: designer!.charts[0].total.count,
    genre: genre!.charts[0].total.count,
    series: series!.charts[0].total.count,
    currentlyStitching: main.currentlyStitching[0].totalStitches,
    largest: main.collectionStats.largestProject?.stitchCount,
    spotlight: spotlight!.totalStitches,
    projectDashboard: dashboard.progressBuckets.flatMap((bucket) => bucket.projects)[0]
      .totalStitches,
    picker: picker.projects[0].totalStitches,
    shopping: shopping.projects[0].total.count,
    collection: (await getHeroStats("user-1")).collectionTotalStitches,
  };
}

const twelve = Array.from({ length: 12 }, () => 1000);

describe("a project's total is the same on every screen", () => {
  it.each([
    {
      what: "her own count, over parts that add up to 12,400",
      example: { stitchCount: 10000, partsExpected: 2, parts: [6000, 6400] },
      total: 10000,
    },
    {
      what: "the parts' sum, over width × height, with all twelve in",
      example: { dimensions: [100, 150] as [number, number], partsExpected: 12, parts: twelve },
      total: 12000,
    },
    {
      what: "width × height, with three of twelve in",
      example: {
        dimensions: [100, 150] as [number, number],
        partsExpected: 12,
        parts: [1000, 1000, 1000],
      },
      total: 15000,
    },
    {
      what: "width × height, with all nine in and the frame sized only by width × height",
      example: {
        dimensions: [200, 300] as [number, number],
        partsExpected: 9,
        parts: [[200, 300] as [number, number], ...Array.from({ length: 8 }, () => 5000)],
      },
      total: 60000,
    },
    {
      what: "the parts' sum alone, for a trio with no expected number",
      example: { parts: [1000, 1000, 1000] },
      total: 3000,
    },
  ])("$what", async ({ example, total }) => {
    const totals = await totalsOnScreen(await chartWith(example));

    expect(totals).toEqual(Object.fromEntries(Object.keys(totals).map((key) => [key, total])));
  });

  it("follows a part whose size changes", async () => {
    const seeded = await chartWith({ parts: [6000, 6400] });

    assertSuccess(
      await updatePart(seeded.projectId, seeded.partIds[0], {
        name: "Part 1",
        stitchCount: 6100,
        stitchesWide: null,
        stitchesHigh: null,
      }),
    );

    const totals = await totalsOnScreen(seeded);
    expect(new Set(Object.values(totals))).toEqual(new Set([12500]));
  });
});

describe("when her count and the parts disagree", () => {
  const disagreeing: Example = { stitchCount: 10000, dimensions: [100, 150], parts: [6000, 6400] };

  async function reload({ chartId }: Seeded) {
    const chart = await getChart(chartId);
    return {
      typed: chart!.stitchCount,
      total: chartTotalStitches(chart!, chart!.project),
      notice: countDisagreement(chart!, chart!.project)?.partsSum ?? null,
    };
  }

  async function resizeFirstPart({ projectId, partIds }: Seeded, stitchCount: number) {
    const size = { stitchCount, stitchesWide: null, stitchesHigh: null };
    assertSuccess(await updatePart(projectId, partIds[0], { name: "Part 1", ...size }));
  }

  it("keeping hers survives a reload, and the notice returns when a part's size changes", async () => {
    const seeded = await chartWith(disagreeing);
    expect(await reload(seeded)).toEqual({ typed: 10000, total: 10000, notice: 12400 });

    assertSuccess(await keepOwnCount(seeded.projectId, { ownCount: 10000, partsSum: 12400 }));
    expect(await reload(seeded)).toEqual({ typed: 10000, total: 10000, notice: null });

    await resizeFirstPart(seeded, 6100);
    expect(await reload(seeded)).toEqual({ typed: 10000, total: 10000, notice: 12500 });
  });

  it("using the parts' clears her count, and the total follows them from then on", async () => {
    const seeded = await chartWith(disagreeing);

    assertSuccess(await followPartsSum(seeded.projectId, { ownCount: 10000, partsSum: 12400 }));
    expect(await reload(seeded)).toEqual({ typed: 0, total: 12400, notice: null });

    await resizeFirstPart(seeded, 6100);
    expect(await reload(seeded)).toEqual({ typed: 0, total: 12500, notice: null });
  });
});

describe("screens that list a project before it is started", () => {
  it("What's Next, Start Next and the fabric list use the parts' sum", async () => {
    await chartWith({
      status: "KITTED",
      wantToStartNext: true,
      dimensions: [100, 150],
      partsExpected: 12,
      parts: twelve,
    });

    expect((await getWhatsNextProjects())[0].totalStitches).toBe(12000);
    expect((await getMainDashboardData()).startNextProjects[0].totalStitches).toBe(12000);
    expect((await getFabricRequirements())[0].totalStitches).toBe(12000);
  });
});

describe("what is measured against the total", () => {
  it("progress, the finish estimate and the past-the-total check follow the parts", async () => {
    const { projectId } = await chartWith({ parts: [1000, 1000, 1000], stitchesCompleted: 0 });
    const log = (stitchCount: number, date: string) =>
      createSession({ projectId, date, stitchCount, timeSpentMinutes: null, photoKey: null });

    for (const date of ["2026-12-01", "2026-12-02", "2026-12-03"]) {
      const logged = await log(500, date);
      assertSuccess(logged);
      expect(logged.warning).toBeUndefined();
    }

    expect((await getMainDashboardData()).currentlyStitching[0].progressPercent).toBe(50);
    expect(await getProjectCompletionEstimate("user-1", projectId)).toMatchObject({
      totalStitches: 3000,
      percentComplete: 50,
    });
    expect((await getCompletionEstimates("user-1", "all"))[0].totalStitches).toBe(3000);

    const over = await log(1501, "2026-12-04");
    assertSuccess(over);
    expect(over.warning).toBe("overTotal");
  });

  it("the size figures on Stats follow the parts", async () => {
    // 5,400 by its parts is Medium; 30 × 30 would have made it Mini
    await chartWith({
      status: "FINISHED",
      finishDate: new Date("2026-02-01"),
      dimensions: [30, 30],
      parts: [2700, 2700],
    });

    const sizes = await getSizeBreakdown("user-1");
    expect(sizes.filter((size) => size.count > 0).map((size) => size.category)).toEqual(["Medium"]);
    expect((await getFastestCompletions("user-1", "all"))[0].sizeCategory).toBe("Medium");
  });
});

describe("a total that is only so far", () => {
  it("measures nothing: no percentage, estimate, warning or size on Stats", async () => {
    const seeded = await chartWith({ partsExpected: 12, parts: [1000, 1000, 1000] });
    const { projectId, chartId } = seeded;
    for (const date of ["2026-12-01", "2026-12-02", "2026-12-03"]) {
      const logged = await createSession({
        projectId,
        date,
        stitchCount: 1500,
        timeSpentMinutes: null,
        photoKey: null,
      });
      assertSuccess(logged);
      expect(logged.warning).toBeUndefined();
    }

    const chart = (await getChart(chartId))!;
    expect(chartTotalStitches(chart, chart.project)).toBe(0);
    const [galleryChart] = await getChartsForGallery();
    const card = transformToGalleryCard(galleryChart, {});
    expect(card).toMatchObject({ stitchCount: 3000, progressPercent: 0, sizeCategory: null });
    expect((await getMainDashboardData()).currentlyStitching[0].progressPercent).toBe(0);
    expect(await getProjectCompletionEstimate("user-1", projectId)).toBeNull();
    expect((await getSizeBreakdown("user-1")).every((size) => size.count === 0)).toBe(true);
    // A sum of what is known, not a measurement, so the collection counts them
    expect((await getHeroStats("user-1")).collectionTotalStitches).toBe(3000);
  });
});

/** The parts line on each card that lists a project being stitched or on hold. */
async function partsLinesOnCards() {
  const [gallery, main, dashboard] = [
    await getChartsForGallery(),
    await getMainDashboardData(),
    await getProjectDashboardData(),
  ];
  return {
    gallery: transformToGalleryCard(gallery[0], {}).partsLine,
    currentlyStitching: main.currentlyStitching[0]?.partsLine,
    spotlight: main.spotlightProject!.partsLine,
    progressRow: dashboard.progressBuckets.flatMap(({ projects }) => projects)[0].partsLine,
  };
}

const onEveryCard = (line: string | null) => ({
  gallery: line,
  currentlyStitching: line,
  spotlight: line,
  progressRow: line,
});

const fourteen = [...twelve, 1000, 1000];

describe("how many parts are finished, on the cards", () => {
  it.each([
    {
      what: "twelve parts",
      example: { partsExpected: 12, parts: twelve, finishedParts: 2 },
      line: "2 of 12 parts finished",
    },
    {
      what: "a SAL with three of twelve in",
      example: { partsExpected: 12, parts: [1000, 1000, 1000], finishedParts: 2 },
      line: "2 of 12 parts finished",
    },
    {
      what: "fourteen in where twelve were expected",
      example: { partsExpected: 12, parts: fourteen, finishedParts: 2 },
      line: "2 of 14 parts finished",
    },
    {
      what: "a project on hold",
      example: {
        status: "ON_HOLD" as const,
        partsExpected: 12,
        parts: twelve,
        finishedParts: 2,
      },
      line: "2 of 12 parts finished",
    },
    { what: "no parts", example: { stitchCount: 10000, parts: [] }, line: null },
  ])("is the same on each one, for $what", async ({ example, line }) => {
    await chartWith(example);

    expect(await partsLinesOnCards()).toEqual(onEveryCard(line));
  });

  it("is left off a project not started yet", async () => {
    await chartWith({ status: "KITTED", partsExpected: 12, parts: twelve, finishedParts: 2 });

    expect(await partsLinesOnCards()).toEqual({
      ...onEveryCard(null),
      currentlyStitching: undefined,
    });
  });
});

/** How far along she is with the parts that are out, on each card of a project being stitched. */
async function partsOutOnCards() {
  const [gallery, main, dashboard] = [
    await getChartsForGallery(),
    await getMainDashboardData(),
    await getProjectDashboardData(),
  ];
  return [
    transformToGalleryCard(gallery[0], {}).partsOut,
    main.currentlyStitching[0].partsOut,
    main.spotlightProject!.partsOut,
    dashboard.progressBuckets.flatMap(({ projects }) => projects)[0].partsOut,
  ];
}

describe("a SAL waiting for its next part, on the cards", () => {
  const sal: Example = {
    dimensions: [120, 100],
    partsExpected: 12,
    parts: [1000, 1000, 1000],
    finishedParts: 3,
    stitchesCompleted: 3000,
  };

  it.each([
    { what: "is caught up with three in and finished", example: sal, partsOut: CAUGHT_UP },
    {
      what: "is 75% through the parts out once a fourth is in",
      example: { ...sal, parts: [1000, 1000, 1000, 1000] },
      partsOut: FOURTH_PART_IN,
    },
    {
      what: "says neither where no number is expected",
      example: { ...sal, partsExpected: null },
      partsOut: null,
    },
  ])("$what, on each one", async ({ example, partsOut }) => {
    await chartWith(example);

    expect(await partsOutOnCards()).toEqual([partsOut, partsOut, partsOut, partsOut]);
  });
});

describe("how many parts there are, on What's Next", () => {
  it.each([
    { what: "twelve parts", example: { partsExpected: 12, parts: twelve }, line: "12 parts" },
    {
      what: "a SAL with three of twelve in",
      example: { partsExpected: 12, parts: [1000, 1000, 1000] },
      line: "3 of 12 parts in",
    },
    {
      what: "a trio with no expected number",
      example: { parts: [1000, 1000, 1000] },
      line: "3 parts",
    },
    {
      what: "fourteen in where twelve were expected",
      example: { partsExpected: 12, parts: fourteen },
      line: "14 parts",
    },
    { what: "no parts", example: { stitchCount: 10000, parts: [] }, line: null },
  ])("for $what", async ({ example, line }) => {
    await chartWith({ status: "UNSTARTED", wantToStartNext: true, ...example });

    expect((await getWhatsNextProjects())[0].partsLine).toBe(line);
  });

  it("for a project being stitched that is marked to kit up first", async () => {
    await chartWith({ kitUpFirst: true, partsExpected: 12, parts: twelve, finishedParts: 2 });

    expect((await getWhatsNextProjects())[0].partsLine).toBe("12 parts");
  });
});
