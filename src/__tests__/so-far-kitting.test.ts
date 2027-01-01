import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertSuccess, DMC_LINE } from "@/__tests__/mocks";
import { transformToGalleryCard } from "@/components/features/gallery/gallery-utils";

/**
 * What a colour whose need is only "so far" adds to how kitted its project reads: nothing, until
 * its need is known (KIT-009). Through the real actions and a real database, because the figure is
 * worked out from group reads that never see a part.
 *
 * On 11-count over 2, 6 strands and 9% waste, 420 stitches are 2 skeins and 680 are 3.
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

const { changePartColours } = await import("@/lib/actions/part-actions");
const { getChartsForGallery, updateChart } = await import("@/lib/actions/chart-actions");
const { getWhatsNextProjects } = await import("@/lib/actions/pattern-dive-actions");
const { summariseProjectSupplies } = await import("@/lib/queries/project-supplies");
const { getShoppingCartData } = await import("@/lib/actions/shopping-cart-actions");

const BOUGHT_CODES = ["321", "436", "666"];

let soFarThreadId: string;
let boughtThreadIds: string[];
let fabricBrandId: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;
  const brand = await prisma.supplyBrand.create({ data: { name: "DMC", supplyType: "THREAD" } });
  const line = await prisma.threadLine.create({ data: { brandId: brand.id, ...DMC_LINE } });
  const thread = (colorCode: string) =>
    prisma.thread.create({
      data: { brandId: brand.id, lineId: line.id, colorCode, colorName: colorCode },
    });
  soFarThreadId = (await thread("310")).id;
  boughtThreadIds = [];
  for (const code of BOUGHT_CODES) boughtThreadIds.push((await thread(code)).id);
  fabricBrandId = (await prisma.fabricBrand.create({ data: { name: "Zweigart" } })).id;
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

/**
 * A project with its fabric and three threads bought, and black in hand but ticked on every part
 * and counted on none.
 */
async function projectWith(
  names: string[],
  {
    partsExpected = null,
    isFormalKit = false,
    black = {},
  }: {
    partsExpected?: number | null;
    isFormalKit?: boolean;
    black?: { quantityAcquired?: number; quantityRequired?: number; isNeedOverridden?: boolean };
  } = {},
) {
  const { prisma } = database;
  const { id: chartId, project } = await prisma.chart.create({
    data: {
      name: "Sampler",
      isFormalKit,
      project: {
        create: {
          userId: "user-1",
          // Listed on What's Next whatever its percentage, so that the figure can be read
          wantToStartNext: true,
          plannedFabricCount: 11,
          overCount: 2,
          strandCount: 6,
          wastePercent: 9,
          partsExpected,
          parts: { create: names.map((name, sortOrder) => ({ name, sortOrder })) },
          projectThreads: {
            create: [
              { threadId: soFarThreadId, quantityAcquired: 3, ...black },
              ...boughtThreadIds.map((threadId) => ({
                threadId,
                quantityRequired: 1,
                quantityAcquired: 1,
              })),
            ],
          },
        },
      },
    },
    include: { project: { include: { parts: true, projectThreads: true } } },
  });
  const { id: projectId, parts, projectThreads } = project!;
  await prisma.fabric.create({
    data: {
      name: "Aida",
      brandId: fabricBrandId,
      count: 11,
      type: "Aida",
      colorFamily: "White",
      colorType: "White",
      linkedProjects: { connect: { id: projectId } },
    },
  });
  const colourId = projectThreads.find(({ threadId }) => threadId === soFarThreadId)!.id;
  await prisma.projectPartThread.createMany({
    data: parts.map(({ id }) => ({ projectId, partId: id, projectThreadId: colourId })),
  });

  return {
    chartId,
    projectId,
    colourId,
    count: async (name: string, stitchCount: number) =>
      assertSuccess(
        await changePartColours(projectId, parts.find((part) => part.name === name)!.id, {
          stitches: [{ colourId, stitchCount }],
        }),
      ),
  };
}

const percent = async () => (await getWhatsNextProjects())[0].kittingPercent;

async function kitUpFirstOffered() {
  const [chart] = await getChartsForGallery();
  const { projects } = await getShoppingCartData();
  return {
    gallery: transformToGalleryCard(chart, {}).canKitUpFirst,
    shopping: projects[0].canKitUpFirst,
  };
}

const threadDot = async () =>
  transformToGalleryCard((await getChartsForGallery())[0], {}).threadStatus;

describe("a colour whose need is only so far, with its skeins in hand", () => {
  it("adds nothing to the percentage until its last part is counted", async () => {
    const { count } = await projectWith(["January", "February"]);
    await count("January", 420);
    expect(await percent()).toBe(80);

    await count("February", 260);
    expect(await percent()).toBe(100);
  });

  it("keeps a SAL below 100% until every part she expects is in", async () => {
    const { projectId, count } = await projectWith(["January"], { partsExpected: 2 });
    await count("January", 420);
    expect(await percent()).toBe(80);

    await database.prisma.project.update({
      where: { id: projectId },
      data: { partsExpected: 1 },
    });
    expect(await percent()).toBe(100);
  });

  it("offers Kit up first on the gallery and the shopping page alike", async () => {
    const { count } = await projectWith(["January", "February"]);
    await count("January", 420);
    expect(await kitUpFirstOffered()).toEqual({ gallery: true, shopping: true });

    await count("February", 260);
    expect(await kitUpFirstOffered()).toEqual({ gallery: false, shopping: false });
  });

  it("goes back to so far when the chart's edit says more parts are coming", async () => {
    const { chartId, count } = await projectWith(["January", "February", "March"]);
    const expectParts = async (partsExpected: number | null) =>
      assertSuccess(
        await updateChart(chartId, {
          chart: { name: "Sampler", stitchCount: 12_000 },
          project: { wantToStartNext: true, partsExpected },
        }),
      );
    await count("January", 420);
    await count("February", 200);
    await count("March", 60);
    expect(await percent()).toBe(100);

    await expectParts(12);
    expect(await percent()).toBe(80);
    expect(await kitUpFirstOffered()).toEqual({ gallery: true, shopping: true });

    await expectParts(null);
    expect(await percent()).toBe(100);
    expect(await kitUpFirstOffered()).toEqual({ gallery: false, shopping: false });
  });

  it("leaves the gallery card's thread dot part filled", async () => {
    const { count } = await projectWith(["January", "February"]);
    await count("January", 420);
    expect(await threadDot()).toBe("partial");

    await count("February", 260);
    expect(await threadDot()).toBe("fulfilled");
  });

  it("takes out only what a part-bought one had added", async () => {
    const { count } = await projectWith(["January", "February"], {
      black: { quantityAcquired: 1 },
    });

    await count("January", 420);

    expect(await percent()).toBe(80);
  });

  it("changes nothing on a formal kit, whose floss is always in hand (KIT-008)", async () => {
    const { count } = await projectWith(["January", "February"], { isFormalKit: true });
    await count("January", 420);

    expect(await percent()).toBe(100);
    expect(await kitUpFirstOffered()).toEqual({ gallery: false, shopping: false });
    expect(await threadDot()).toBe("fulfilled");
  });
});

describe("a colour that is not so far", () => {
  it("is never read back to be counted", async () => {
    const { projectId, colourId } = await projectWith(["January", "February"]);
    const { prisma } = database;
    await prisma.projectPartThread.updateMany({
      where: { projectThreadId: colourId, part: { name: "January" } },
      data: { stitchCount: 420 },
    });
    expect(database.largestRead()).toBe(0);

    const supplies = await summariseProjectSupplies({ userId: "user-1" });

    // Four colours, and the most any read hands back is one row
    expect(supplies.get(projectId)?.threads.count).toBe(4);
    expect(database.largestRead()).toBe(1);
  });

  it("counts as in hand when no part has a count for it", async () => {
    await projectWith(["January", "February"]);

    expect(await percent()).toBe(100);
  });

  it("counts as in hand when she typed its need", async () => {
    const { count } = await projectWith(["January", "February"], {
      black: { quantityRequired: 3, isNeedOverridden: true },
    });
    await count("January", 420);

    expect(await percent()).toBe(100);
  });

  it("counts as in hand when she typed its count for the whole project", async () => {
    const { colourId, count } = await projectWith(["January", "February"]);
    await count("January", 420);
    await database.prisma.projectThread.update({
      where: { id: colourId },
      data: { stitchCount: 680, quantityRequired: 3 },
    });

    expect(await percent()).toBe(100);
  });
});
