import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess, DMC_LINE } from "@/__tests__/mocks";

/**
 * A colour's stitches typed part by part, and the skeins that follow, through the real actions and a
 * real database: the need is saved by one write and reworked by others, and each must see the same
 * sum.
 *
 * On 11-count over 2, 6 strands and 9% waste, a skein's 273 usable inches cover 229.6 stitches,
 * so 260 and 420 are 2 skeins each, 680 are 3 and 700 are 4.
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
  unstable_cache: (read: () => unknown) => read,
}));

const { revalidatePath } = await import("next/cache");
const { changePartColours, removePart, updatePart } = await import("@/lib/actions/part-actions");
const { updateProjectSupplyQuantity, updateSupplyBrand, updateThread } =
  await import("@/lib/actions/supply-actions");
const { getShoppingCartData, updateSupplyAcquired } =
  await import("@/lib/actions/shopping-cart-actions");
const { getChart, updateProjectSettings } = await import("@/lib/actions/chart-actions");
const { default: EditChartPage } = await import("@/app/(dashboard)/charts/[id]/edit/page");
const { getThreadInsights } = await import("@/lib/queries/stats/thread-insights");

const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };

let brandId: string;
let lineId: string;
let threadId: string;
let beadId: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;
  const brand = await prisma.supplyBrand.create({ data: { name: "DMC", supplyType: "THREAD" } });
  const line = await prisma.threadLine.create({ data: { brandId: brand.id, ...DMC_LINE } });
  const thread = await prisma.thread.create({
    data: { brandId: brand.id, lineId: line.id, colorCode: "310", colorName: "Black" },
  });
  const beads = await prisma.supplyBrand.create({
    data: { name: "Mill Hill", supplyType: "BEAD" },
  });
  const bead = await prisma.bead.create({
    data: { brandId: beads.id, productCode: "00123", colorName: "Cream" },
  });
  [brandId, lineId, threadId, beadId] = [brand.id, line.id, thread.id, bead.id];
}, 60_000);

beforeEach(async () => {
  await database.reset();
  vi.mocked(revalidatePath).mockClear();
});

afterAll(() => database?.close(), 60_000);

interface ThreadRow {
  stitchCount?: number;
  quantityRequired?: number;
  isNeedOverridden?: boolean;
}

/** A project with its parts, black ticked on every one of them and counted on none. */
async function projectWith(
  names: string[],
  { thread = {}, partsExpected = null }: { thread?: ThreadRow; partsExpected?: number | null } = {},
) {
  const { prisma } = database;
  const { project, ...chart } = await prisma.chart.create({
    data: {
      name: "Sampler",
      project: {
        create: {
          userId: "user-1",
          plannedFabricCount: 11,
          overCount: 2,
          strandCount: 6,
          wastePercent: 9,
          partsExpected,
          parts: { create: names.map((name, sortOrder) => ({ name, sortOrder })) },
          projectThreads: { create: { threadId, ...thread } },
          projectBeads: { create: { beadId } },
        },
      },
    },
    include: { project: { include: { parts: true, projectThreads: true, projectBeads: true } } },
  });
  const { id: projectId, parts, projectThreads, projectBeads } = project!;
  const black = projectThreads[0].id;
  await prisma.projectPartThread.createMany({
    data: parts.map(({ id }) => ({ projectId, partId: id, projectThreadId: black })),
  });
  const part = Object.fromEntries(parts.map(({ name, id }) => [name, id]));

  return {
    chartId: chart.id,
    projectId,
    part,
    black,
    bead: projectBeads[0].id,
    count: (name: string, stitchCount: number | null) =>
      changePartColours(projectId, part[name], {
        stitches: [{ colourId: black, stitchCount }],
      }),
    row: () => prisma.projectThread.findUniqueOrThrow({ where: { id: black } }),
    need: async () =>
      (await prisma.projectThread.findUniqueOrThrow({ where: { id: black } })).quantityRequired,
    onShoppingList: async () => (await getShoppingCartData()).threads[0],
  };
}

describe("typing a colour's stitches for a part", () => {
  it("works the skeins out from the parts together, never part by part", async () => {
    const { count, need } = await projectWith(["January", "February"]);

    assertSuccess(await count("January", 420));
    expect(await need()).toBe(2);
    assertSuccess(await count("February", 260));
    expect(await need()).toBe(3);
    expect(revalidatePath).toHaveBeenCalledWith("/shopping");
  });

  it("gives the page each part's stitches, and none for a colour without them", async () => {
    const { chartId, count, black } = await projectWith(["January", "February"]);
    await count("January", 420);

    const page = await getChart(chartId);

    expect(page!.project.parts.map(({ colourStitches }) => colourStitches)).toEqual([
      { [black]: 420 },
      {},
    ]);
  });

  it("saves the stitches with the tick they come with, from Edit as well", async () => {
    const { projectId, part, black, need } = await projectWith(["January"]);
    await changePartColours(projectId, part.January, { untickedColourIds: [black] });

    assertSuccess(
      await updatePart(projectId, part.January, {
        name: "January",
        ...NO_SIZE,
        colourIds: [black],
        stitches: [{ colourId: black, stitchCount: 680 }],
      }),
    );

    expect(await need()).toBe(3);
  });

  it("follows a count taken back, and starts at 1 again once no part has one", async () => {
    const { count, need } = await projectWith(["January", "February"]);
    await count("January", 420);
    await count("February", 260);

    assertSuccess(await count("February", null));
    expect(await need()).toBe(2);
    assertSuccess(await count("January", null));
    expect(await need()).toBe(1);
  });

  it("follows a counted colour unticked", async () => {
    const { projectId, part, black, count, need } = await projectWith(["January", "February"]);
    await count("January", 420);
    await count("February", 260);

    assertSuccess(
      await changePartColours(projectId, part.February, { untickedColourIds: [black] }),
    );

    expect(await need()).toBe(2);
  });

  it("follows a part removed, down to 1 when the last counted one goes", async () => {
    const { projectId, part, count, need } = await projectWith(["January", "February"]);
    await count("January", 420);
    await count("February", 260);

    assertSuccess(await removePart(projectId, part.February));
    expect(await need()).toBe(2);
    assertSuccess(await removePart(projectId, part.January));
    expect(await need()).toBe(1);
  });

  it("leaves the skeins to the project's own count while it has one", async () => {
    const { projectId, part, count, need } = await projectWith(["January", "February"], {
      thread: { stitchCount: 700, quantityRequired: 4 },
    });

    await count("January", 420);
    await count("February", 260);
    expect(await need()).toBe(4);
    await removePart(projectId, part.February);
    expect(await need()).toBe(4);
  });

  it("never touches a need she typed", async () => {
    const { projectId, part, count, need } = await projectWith(["January", "February"], {
      thread: { quantityRequired: 9, isNeedOverridden: true },
    });

    await count("January", 420);
    await removePart(projectId, part.January);

    expect(await need()).toBe(9);
  });

  it("leaves a need with no count behind it alone when an uncounted part goes", async () => {
    const { projectId, part, need } = await projectWith(["January"], {
      thread: { quantityRequired: 5 },
    });

    await removePart(projectId, part.January);

    expect(await need()).toBe(5);
  });

  it("works the need out from the parts as they are now, whatever a page gone stale sends", async () => {
    const { black, count, need } = await projectWith(["January", "February"], {
      thread: { stitchCount: 700, quantityRequired: 4 },
    });
    await count("January", 420);
    await count("February", 260);

    // The page loaded when only January was counted
    assertSuccess(
      await updateProjectSupplyQuantity(black, "thread", { stitchCount: 0, quantityRequired: 2 }),
    );
    expect(await need()).toBe(3);

    await updateProjectSupplyQuantity(black, "thread", {
      quantityRequired: 9,
      isNeedOverridden: true,
    });
    await updateProjectSupplyQuantity(black, "thread", {
      quantityRequired: 2,
      isNeedOverridden: false,
    });
    expect(await need()).toBe(3);
  });

  it("saves two hundred counts at once, a 0 as none", async () => {
    const { prisma } = database;
    const { projectId, part } = await projectWith(["January"]);
    const codes = Array.from({ length: 200 }, (_, n) => `many-${n}`);
    await prisma.thread.createMany({
      data: codes.map((colorCode) => ({ brandId, lineId, colorCode, colorName: "Many" })),
    });
    try {
      const threads = await prisma.thread.findMany({ where: { colorCode: { in: codes } } });
      await prisma.projectThread.createMany({
        data: threads.map(({ id }) => ({ projectId, threadId: id })),
      });
      const rows = await prisma.projectThread.findMany({
        where: { projectId, thread: { colorCode: { in: codes } } },
      });
      const ids = rows.map(({ id }) => id);

      assertSuccess(
        await changePartColours(projectId, part.January, {
          colourIds: ids,
          stitches: ids.map((colourId, n) => ({ colourId, stitchCount: n })),
        }),
      );

      const saved = await prisma.projectPartThread.findMany({
        where: { partId: part.January, projectThreadId: { in: ids } },
      });
      const countOf = new Map(saved.map((tick) => [tick.projectThreadId, tick.stitchCount]));
      expect(ids.map((id) => countOf.get(id))).toEqual(ids.map((_, n) => n || null));
    } finally {
      await prisma.thread.deleteMany({ where: { colorCode: { in: codes } } });
    }
  });

  it("refuses stitches for a colour the part does not use, and saves nothing", async () => {
    const { projectId, part, black, bead, need } = await projectWith(["January", "February"]);
    await changePartColours(projectId, part.February, { untickedColourIds: [black] });

    for (const colourId of [black, bead]) {
      const result = await changePartColours(projectId, part.February, {
        colourIds: [bead],
        stitches: [{ colourId, stitchCount: 420 }],
      });
      assertFailure(result);
      expect(result.error).toBe("A colour has gone. Reload the page and pick again.");
    }

    expect(await need()).toBe(1);
    expect(await database.prisma.projectPartBead.count()).toBe(0);
  });
});

describe("the parts' stitches when something else changes the skeins", () => {
  it("counts them when the project's fabric or settings change", async () => {
    const { chartId, count, need } = await projectWith(["January", "February"]);
    await count("January", 420);
    await count("February", 260);

    assertSuccess(await updateProjectSettings(chartId, { overCount: 1 }));

    // Half the thread: 680 are 1.48 skeins
    expect(await need()).toBe(2);
  });

  it("counts them when the thread line's own figures change", async () => {
    const { count, need } = await projectWith(["January", "February"]);
    await count("January", 420);
    await count("February", 260);
    const shorter = {
      id: lineId,
      name: "",
      skeinLength: "4",
      skeinLengthUnit: "m" as const,
      strandStructure: DMC_LINE.strandStructure,
      cutLengthInches: "24",
    };

    try {
      assertSuccess(
        await updateSupplyBrand(brandId, { name: "DMC", supplyType: "THREAD", lines: [shorter] }),
      );
      // 6 cuts, 126 usable inches: 680 are 6.4 skeins
      expect(await need()).toBe(7);
    } finally {
      await database.prisma.threadLine.update({ where: { id: lineId }, data: DMC_LINE });
    }
  });

  it("turns the need unknown when the thread moves to a line that differs", async () => {
    const { count, need } = await projectWith(["January"]);
    await count("January", 420);
    const other = await database.prisma.threadLine.create({ data: { brandId, name: "Other" } });

    try {
      assertSuccess(
        await updateThread(threadId, {
          brandId,
          colorCode: "310",
          colorName: "Black",
          hexColor: null,
          colorFamily: "BLACK",
          lineId: other.id,
        }),
      );
      expect(await need()).toBeNull();
    } finally {
      await database.prisma.thread.update({ where: { id: threadId }, data: { lineId } });
      await database.prisma.threadLine.delete({ where: { id: other.id } });
    }
  });
});

describe("a colour counted for only some of its parts", () => {
  it("is so far on the shopping list until each is counted, and says why", async () => {
    const { count, onShoppingList } = await projectWith(["January", "February"]);
    await count("January", 420);

    expect(await onShoppingList()).toMatchObject({
      quantityRequired: 2,
      soFar: "1 of its 2 parts counted. More may be needed.",
    });
    await count("February", 260);
    expect(await onShoppingList()).toMatchObject({ quantityRequired: 3, soFar: null });
  });

  it("is so far until every part she expects is in", async () => {
    const { count, onShoppingList } = await projectWith(["January"], { partsExpected: 12 });
    await count("January", 420);

    expect((await onShoppingList()).soFar).toBe("1 of 12 parts in. More may be needed.");
  });

  it("keeps every skein bought, past what is needed so far", async () => {
    const { black, count, row } = await projectWith(["January", "February"]);
    await count("January", 420);

    assertSuccess(await updateSupplyAcquired("thread", black, 5));
    expect((await row()).quantityAcquired).toBe(5);

    await count("February", 260);
    assertSuccess(await updateSupplyAcquired("thread", black, 6));
    expect((await row()).quantityAcquired).toBe(5);
    assertSuccess(await updateSupplyAcquired("thread", black, 4));
    expect((await row()).quantityAcquired).toBe(4);
  });

  it("is settled by a count or a need she types for the whole project", async () => {
    const { black, count, onShoppingList } = await projectWith(["January", "February"]);
    await count("January", 420);

    await updateProjectSupplyQuantity(black, "thread", { stitchCount: 700, quantityRequired: 4 });
    expect((await onShoppingList()).soFar).toBeNull();

    await updateProjectSupplyQuantity(black, "thread", {
      stitchCount: 0,
      quantityRequired: 6,
      isNeedOverridden: true,
    });
    expect((await onShoppingList()).soFar).toBeNull();
  });
});

describe("the Stats page's stitches per colour", () => {
  it("adds the parts' stitches where the project has no count of its own", async () => {
    const parts = await projectWith(["January", "February"]);
    await parts.count("January", 420);
    await parts.count("February", 260);
    const own = await projectWith(["March"], { thread: { stitchCount: 700 } });
    await own.count("March", 96);

    const [black] = await getThreadInsights("user-1", []);

    expect(black).toMatchObject({ projectCount: 2, totalStitches: 1380 });
    expect(await getThreadInsights("user-2", [])).toEqual([]);
  });
});

describe("the chart form's supply total", () => {
  it("adds the parts' stitches to the counts typed for whole projects", async () => {
    const { chartId, projectId, count } = await projectWith(["January", "February"]);
    await count("January", 420);
    await count("February", 260);
    const { prisma } = database;
    const red = await prisma.thread.create({
      data: { brandId, lineId, colorCode: "321", colorName: "Red" },
    });

    try {
      await prisma.projectThread.create({
        data: { projectId, threadId: red.id, stitchCount: 100 },
      });
      const page = await EditChartPage({ params: Promise.resolve({ id: chartId }) });

      expect(page.props.supplyStitchTotal).toBe(780);
    } finally {
      await prisma.thread.delete({ where: { id: red.id } });
    }
  });
});
