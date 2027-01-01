import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess, DMC_LINE } from "@/__tests__/mocks";
import { transformToGalleryCard } from "@/components/features/gallery/gallery-utils";

/**
 * A colour a project does not use keeps its line, and shows in none of that project's figures. On a
 * real database, because each figure is filtered by the query that reads it.
 *
 * On 11-count over 2, 6 strands and 9% waste, 420 stitches are 2 skeins.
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

const { getChartsForGallery, updateProjectSettings } = await import("@/lib/actions/chart-actions");
const { changePartColours } = await import("@/lib/actions/part-actions");
const { getWhatsNextProjects } = await import("@/lib/actions/pattern-dive-actions");
const { getProjectDashboardData } = await import("@/lib/actions/project-dashboard-actions");
const { getShoppingCartData } = await import("@/lib/actions/shopping-cart-actions");
const { getProjectSupplies } = await import("@/lib/actions/supply-actions");
const { getThreadInsights } = await import("@/lib/queries/stats/thread-insights");
const { getSupplyCatalogPage } = await import("@/lib/queries/supply-catalog");
const { default: EditChartPage } = await import("@/app/(dashboard)/charts/[id]/edit/page");

/** Two of each kind: the projects below use the first and not the second. */
const catalogue = { threads: [] as string[], beads: [] as string[], specialty: [] as string[] };
let fabricBrandId: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;
  const dmc = await prisma.supplyBrand.create({ data: { name: "DMC", supplyType: "THREAD" } });
  const line = await prisma.threadLine.create({ data: { brandId: dmc.id, ...DMC_LINE } });
  const hill = await prisma.supplyBrand.create({ data: { name: "Mill Hill", supplyType: "BEAD" } });
  const charms = await prisma.supplyBrand.create({
    data: { name: "Charms Co", supplyType: "SPECIALTY" },
  });
  for (const code of ["310", "321"]) {
    const thread = await prisma.thread.create({
      data: { brandId: dmc.id, lineId: line.id, colorCode: code, colorName: code },
    });
    const bead = await prisma.bead.create({
      data: { brandId: hill.id, productCode: code, colorName: code },
    });
    const charm = await prisma.specialtyItem.create({
      data: { brandId: charms.id, productCode: code, colorName: code, hexColor: "#000000" },
    });
    catalogue.threads.push(thread.id);
    catalogue.beads.push(bead.id);
    catalogue.specialty.push(charm.id);
  }
  fabricBrandId = (await prisma.fabricBrand.create({ data: { name: "Zweigart" } })).id;
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

interface Line {
  quantityRequired?: number;
  quantityAcquired?: number;
}

/** A project with its fabric and one part, that uses the first of each kind and not the second. */
async function projectWith({
  used = {},
  unused = {},
  usedStitches = 0,
  unusedStitches = 0,
  status = "UNSTARTED",
}: {
  used?: Line;
  unused?: Line;
  usedStitches?: number;
  unusedStitches?: number;
  status?: "UNSTARTED" | "FINISHED";
} = {}) {
  const { prisma } = database;
  const [black, red] = catalogue.threads;
  const { id: chartId, project } = await prisma.chart.create({
    data: {
      name: "Sampler",
      project: {
        create: {
          userId: "user-1",
          status,
          wantToStartNext: true,
          plannedFabricCount: 11,
          overCount: 2,
          strandCount: 6,
          wastePercent: 9,
          parts: { create: { name: "January", sortOrder: 0 } },
          projectThreads: {
            create: [
              { threadId: black, stitchCount: usedStitches, ...used },
              { threadId: red, stitchCount: unusedStitches, notInUse: true, ...unused },
            ],
          },
          projectBeads: {
            create: [
              { beadId: catalogue.beads[0], ...used },
              { beadId: catalogue.beads[1], notInUse: true, ...unused },
            ],
          },
          projectSpecialty: {
            create: [
              { specialtyItemId: catalogue.specialty[0], ...used },
              { specialtyItemId: catalogue.specialty[1], notInUse: true, ...unused },
            ],
          },
        },
      },
    },
    include: {
      project: {
        include: { parts: true, projectThreads: true, projectBeads: true, projectSpecialty: true },
      },
    },
  });
  const { id: projectId, parts, projectThreads, projectBeads, projectSpecialty } = project!;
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
  const unusedRow = <T extends { notInUse: boolean }>(rows: T[]) =>
    rows.find(({ notInUse }) => notInUse)!;

  return {
    chartId,
    projectId,
    partId: parts[0].id,
    unused: {
      thread: unusedRow(projectThreads).id,
      bead: unusedRow(projectBeads).id,
      specialty: unusedRow(projectSpecialty).id,
    },
  };
}

/** Ticks the unused thread on the project's part, with its stitches there. */
const countOnPart = (
  { projectId, partId, unused }: Awaited<ReturnType<typeof projectWith>>,
  stitchCount: number,
) =>
  database.prisma.projectPartThread.create({
    data: { projectId, partId, projectThreadId: unused.thread, stitchCount },
  });

const inHand = { quantityRequired: 2, quantityAcquired: 2 };
const nothingYet = { quantityRequired: 2, quantityAcquired: 0 };

const card = async () => transformToGalleryCard((await getChartsForGallery())[0], {});

describe("a colour the project does not use", () => {
  it("is not among the stats page's threads", async () => {
    await projectWith({ usedStitches: 500, unusedStitches: 300 });

    const insights = await getThreadInsights("user-1", []);

    expect(insights).toMatchObject([{ colorCode: "310", projectCount: 1, totalStitches: 500 }]);
    expect(insights).toHaveLength(1);
  });

  it("adds none of its parts' stitches to the thread's total on the stats page", async () => {
    await countOnPart(await projectWith(), 200);
    await database.prisma.chart.create({
      data: {
        name: "Uses red",
        project: {
          create: {
            userId: "user-1",
            projectThreads: { create: { threadId: catalogue.threads[1], stitchCount: 100 } },
          },
        },
      },
    });

    const red = (await getThreadInsights("user-1", [])).find((each) => each.colorCode === "321");

    expect(red).toMatchObject({ projectCount: 1, totalStitches: 100 });
  });

  it("is not counted on a finished project's row", async () => {
    await projectWith({ status: "FINISHED" });

    const { finishedProjects } = await getProjectDashboardData();

    expect(finishedProjects).toMatchObject([{ threadCount: 1, beadCount: 1, specialtyCount: 1 }]);
  });

  it("does not hold back how kitted the project is, or its marks", async () => {
    await projectWith({ used: inHand, unused: nothingYet });

    expect((await getWhatsNextProjects())[0].kittingPercent).toBe(100);
    expect(await card()).toMatchObject({
      threadStatus: "fulfilled",
      beadsStatus: "fulfilled",
      specialtyStatus: "fulfilled",
      threadColourCount: 1,
      beadTypeCount: 1,
      specialtyItemCount: 1,
      canKitUpFirst: false,
    });
  });

  it("does not make a project with nothing in hand look started", async () => {
    await projectWith({ used: nothingYet, unused: inHand });

    // The fabric is one of four
    expect((await getWhatsNextProjects())[0].kittingPercent).toBe(25);
    expect(await card()).toMatchObject({
      threadStatus: "needed",
      beadsStatus: "needed",
      specialtyStatus: "needed",
    });
  });

  it("holds nothing back while its own need is only so far", async () => {
    const made = await projectWith({ used: inHand, unused: inHand });
    await countOnPart(made, 420);
    await database.prisma.project.update({
      where: { id: made.projectId },
      data: { partsExpected: 2 },
    });

    expect((await getWhatsNextProjects())[0].kittingPercent).toBe(100);
  });

  it("is not on the shopping list, nor in its counts", async () => {
    await projectWith({ used: inHand, unused: nothingYet });

    const { projects, threads, beads, specialty } = await getShoppingCartData();

    expect([threads, beads, specialty].map((list) => list.map(({ code }) => code))).toEqual([
      ["310"],
      ["310"],
      ["310"],
    ]);
    expect(projects).toMatchObject([
      { threadCount: 1, beadCount: 1, specialtyCount: 1, canKitUpFirst: false },
    ]);
  });

  it("adds nothing to the chart form's supply total", async () => {
    const { chartId } = await projectWith({ usedStitches: 500, unusedStitches: 300 });

    const page = await EditChartPage({ params: Promise.resolve({ id: chartId }) });

    expect(page.props.supplyStitchTotal).toBe(500);
  });

  it.each(["thread", "bead", "specialty"] as const)(
    "cannot be ticked on a part, a %s",
    async (kind) => {
      const { projectId, partId, unused } = await projectWith();

      const result = await changePartColours(projectId, partId, { colourIds: [unused[kind]] });

      assertFailure(result);
      expect(result.error).toBe("A colour has gone. Reload the page and pick again.");
    },
  );
});

describe("what still counts a colour the project does not use", () => {
  it("is the Supplies tab's own list", async () => {
    const { projectId } = await projectWith();

    const { threads, beads, specialty } = await getProjectSupplies(projectId);

    expect([threads.length, beads.length, specialty.length]).toEqual([2, 2, 2]);
  });

  it("is a change of settings, which keeps its saved need in step", async () => {
    const { chartId, unused } = await projectWith({ unusedStitches: 420 });

    assertSuccess(await updateProjectSettings(chartId, { wastePercent: 10 }));

    const line = await database.prisma.projectThread.findUnique({ where: { id: unused.thread } });
    expect(line).toMatchObject({ notInUse: true, quantityRequired: 2 });
  });

  it("is the warning before a thread is deleted, which takes its stitches too", async () => {
    await countOnPart(await projectWith(), 420);

    const { list } = await getSupplyCatalogPage({
      tab: "threads",
      brand: "",
      family: null,
      q: "321",
      sort: "code",
      dir: "asc",
      page: 1,
    });

    expect(list).toMatchObject({ stitchesOnParts: { [catalogue.threads[1]]: 420 } });
  });
});
