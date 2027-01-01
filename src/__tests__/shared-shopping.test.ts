import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { addOneOfEachSupply } from "@/__tests__/shared-supply-fixtures";
import type { Prisma } from "@/generated/prisma/client";

/**
 * The shopping list with shared projects as one entry, on the real database, because its rows, the
 * shared figures and each group's projects come from separate reads.
 *
 * At 14 count, 2 strands and 20% waste a skein does 1,592.5 stitches.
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
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const { getShoppingCartData, getShoppingList } =
  await import("@/lib/actions/shopping-cart-actions");

let supplies: Awaited<ReturnType<typeof addOneOfEachSupply>>;
let fabricBrandId: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  supplies = await addOneOfEachSupply(database);
  fabricBrandId = (await database.prisma.fabricBrand.create({ data: { name: "Zweigart" } })).id;
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

async function group(userId = "user-1") {
  const { id } = await database.prisma.projectGroup.create({ data: { userId, name: "Trio" } });
  return id;
}

let joined = 0;

/** A project 64 × 50 stitches, in the group when one is named. */
async function project(
  name: string,
  groupId: string | null,
  {
    black,
    ...settings
  }: Partial<Prisma.ProjectUncheckedCreateInput> & {
    /** Its line for DMC 310 */
    black?: Omit<Prisma.ProjectThreadUncheckedCreateWithoutProjectInput, "threadId">;
  } = {},
) {
  const { project } = await database.prisma.chart.create({
    data: {
      name,
      stitchesWide: 64,
      stitchesHigh: 50,
      coverThumbnailUrl: `covers/${name}`,
      project: {
        create: {
          userId: "user-1",
          plannedFabricCount: 14,
          strandCount: 2,
          overCount: 1,
          wastePercent: 20,
          groupId,
          groupJoinedAt: groupId && new Date(1_000 + joined++),
          projectThreads: black && { create: { threadId: supplies.thread, ...black } },
          ...settings,
        },
      },
    },
    include: { project: true },
  });
  return project!.id;
}

const onFabric = (projectId: string) =>
  database.prisma.fabric.create({
    data: {
      name: "Aida",
      brandId: fabricBrandId,
      count: 14,
      type: "Aida",
      colorFamily: "White",
      colorType: "White",
      linkedProjects: { connect: { id: projectId } },
    },
  });

const chartOf = async (id: string) =>
  (await database.prisma.project.findUniqueOrThrow({ where: { id } })).chartId;

const stitches = (stitchCount: number, quantityAcquired = 0) => ({
  stitchCount,
  quantityRequired: 1,
  quantityAcquired,
});

describe("shared projects on the shopping list", () => {
  it("are one entry with one line a colour, and nothing under the projects themselves", async () => {
    const trio = await group();
    const ids: string[] = [];
    for (const name of ["Sugar Skull", "Guitar", "Marigold"]) {
      ids.push(await project(name, trio, { black: stitches(900, 1) }));
    }

    const chartIds = await Promise.all(ids.map(chartOf));

    const { unshared, shared } = await getShoppingList();

    expect(unshared).toEqual({ projects: [], threads: [], beads: [], specialty: [], fabrics: [] });
    expect(shared).toHaveLength(1);
    expect(shared[0]).toMatchObject({ sharedProjectsId: trio, name: "Trio" });
    expect(shared[0].projects).toEqual(
      ["Sugar Skull", "Guitar", "Marigold"].map((name, index) => ({
        id: ids[index],
        name,
        status: "UNSTARTED",
        coverKey: `covers/${name}`,
        hasFabric: false,
        chartId: chartIds[index],
        canKitUpFirst: true,
        kitUpFirst: false,
      })),
    );
    // 2,700 stitches are 1.695 skeins, where the three lines rounded up alone are 3
    expect(shared[0].threads).toEqual([
      {
        supplyId: supplies.thread,
        brandName: "DMC",
        lineName: null,
        code: "310",
        colorName: "Black",
        hexColor: "#000000",
        discontinued: false,
        substituteNote: null,
        quantityRequired: 2,
        quantityAcquired: 3,
        soFar: null,
        unit: "skeins",
      },
    ]);
  });

  it("list their beads and specialty items the same way, in packs", async () => {
    const trio = await group();
    for (const name of ["Sugar Skull", "Guitar"]) {
      await project(name, trio, {
        projectBeads: {
          create: { beadId: supplies.bead, quantityRequired: 2, quantityAcquired: 1 },
        },
        projectSpecialty: {
          create: { specialtyItemId: supplies.specialty, quantityRequired: 3 },
        },
      });
    }

    const [entry] = (await getShoppingList()).shared;

    expect(entry.threads).toEqual([]);
    expect(entry.beads).toMatchObject([
      { code: "00123", quantityRequired: 4, quantityAcquired: 2, unit: "packs" },
    ]);
    expect(entry.specialty).toMatchObject([
      { code: "002", quantityRequired: 6, quantityAcquired: 0, unit: "packs" },
    ]);
  });

  it("count a finished project's line and what was bought for it", async () => {
    const trio = await group();
    await project("Sugar Skull", trio, { black: stitches(900, 1), status: "FINISHED" });
    await project("Guitar", trio, { black: stitches(900) });

    const { unshared, shared } = await getShoppingList();

    // 1,800 stitches are 1.13 skeins
    expect(shared[0].threads).toMatchObject([{ quantityRequired: 2, quantityAcquired: 1 }]);
    expect(shared[0].projects.map(({ name }) => name)).toEqual(["Sugar Skull", "Guitar"]);
    expect(unshared.projects).toEqual([]);
  });

  it("leave the list once every one is finished", async () => {
    const trio = await group();
    await project("Sugar Skull", trio, { black: stitches(900), status: "FINISHED" });
    await project("Guitar", trio, { black: stitches(900), status: "FFO" });

    expect((await getShoppingList()).shared).toEqual([]);
  });

  it("ask for fabric for each project without a piece, and never for a finished one", async () => {
    const trio = await group();
    await onFabric(await project("Sugar Skull", trio));
    const guitar = await project("Guitar", trio);
    const marigold = await project("Marigold", trio);
    await project("Altar", trio, { status: "FINISHED" });

    const { unshared, shared } = await getShoppingList();

    const line = { stitchesWide: 64, stitchesHigh: 50, hasFabric: false, fabricName: null };
    expect(shared[0].fabrics).toEqual([
      { projectId: guitar, projectName: "Guitar", ...line },
      { projectId: marigold, projectName: "Marigold", ...line },
    ]);
    expect(unshared.fabrics).toEqual([]);
  });

  it("say which has no piece, even where its size is not known", async () => {
    const trio = await group();
    await onFabric(await project("Sugar Skull", trio));
    const guitar = await project("Guitar", trio);
    await database.prisma.chart.updateMany({
      where: { project: { id: guitar } },
      data: { stitchesWide: 0, stitchesHigh: 0 },
    });

    const [entry] = (await getShoppingList()).shared;

    expect(entry.fabrics).toEqual([]);
    expect(entry.projects).toMatchObject([
      { name: "Sugar Skull", hasFabric: true },
      { name: "Guitar", hasFabric: false },
    ]);
  });

  it("offer each its bag by what they need between them, and none to a finished one", async () => {
    const trio = await group();
    const marked = { kitUpFirst: true };
    // 1,800 stitches are 1.13 skeins, and Guitar holds both
    await onFabric(await project("Sugar Skull", trio, { ...marked, black: stitches(900) }));
    await onFabric(await project("Guitar", trio, { ...marked, black: stitches(900, 2) }));
    await project("Marigold", trio, { ...marked, black: { ...stitches(0), notInUse: true } });
    await project("Altar", trio, { ...marked, status: "FINISHED" });

    const [entry] = (await getShoppingList()).shared;

    expect(entry.projects).toMatchObject([
      { name: "Sugar Skull", canKitUpFirst: false, kitUpFirst: false },
      { name: "Guitar", canKitUpFirst: false, kitUpFirst: false },
      { name: "Marigold", canKitUpFirst: true, kitUpFirst: true },
      { name: "Altar", canKitUpFirst: false, kitUpFirst: false },
    ]);
  });

  it("offer the bag to one whose own line is met while they are short between them", async () => {
    const trio = await group();
    await onFabric(await project("Sugar Skull", trio, { black: stitches(900, 1) }));
    await project("Guitar", trio, { black: stitches(900) });

    const [entry] = (await getShoppingList()).shared;

    expect(entry.projects[0]).toMatchObject({ name: "Sugar Skull", canKitUpFirst: true });
  });

  it("leave out a colour none of them uses, and keep an unticked line's skeins in the have", async () => {
    const trio = await group();
    await project("Sugar Skull", trio, {
      black: { ...stitches(900, 1), notInUse: true },
      projectBeads: { create: { beadId: supplies.bead, quantityAcquired: 1, notInUse: true } },
    });
    await project("Guitar", trio, { black: stitches(900) });

    const [entry] = (await getShoppingList()).shared;

    expect(entry.beads).toEqual([]);
    // Guitar's 900 stitches alone are 0.57 of a skein
    expect(entry.threads).toMatchObject([{ quantityRequired: 1, quantityAcquired: 1 }]);
  });

  it("say whose need may still grow", async () => {
    const trio = await group();
    await project("Sugar Skull", trio, { black: stitches(900) });
    const guitar = await project("Guitar", trio, { partsExpected: 3, black: stitches(0) });
    await countOnePart(guitar, 900);

    const [entry] = (await getShoppingList()).shared;

    expect(entry.threads).toMatchObject([
      { quantityRequired: 2, soFar: "Guitar: 1 of 3 parts in. More may be needed." },
    ]);
  });

  it("are never another user's", async () => {
    const theirs = await group("user-2");
    await project("Theirs", theirs, { userId: "user-2", black: stitches(900) });

    expect(await getShoppingList()).toEqual({
      unshared: { projects: [], threads: [], beads: [], specialty: [], fabrics: [] },
      shared: [],
    });
  });
});

describe("projects that share nothing", () => {
  it("come through as they do today, marks included, with a shared one left out", async () => {
    const sampler = await project("Halloween Sampler", null, {
      partsExpected: 3,
      kitUpFirst: true,
      black: stitches(0),
      projectBeads: { create: { beadId: supplies.bead, quantityRequired: 2 } },
      projectSpecialty: { create: { specialtyItemId: supplies.specialty } },
    });
    await countOnePart(sampler, 900);
    await onFabric(await project("Pumpkin", null, { black: stitches(900, 1) }));
    const before = await getShoppingCartData();
    expect(before.threads).toMatchObject([
      { soFar: "1 of 3 parts in. More may be needed." },
      { soFar: null },
    ]);

    await project("Sugar Skull", await group(), {
      black: stitches(900),
      projectBeads: { create: { beadId: supplies.bead } },
      projectSpecialty: { create: { specialtyItemId: supplies.specialty } },
    });

    const { unshared, shared } = await getShoppingList();
    expect(unshared).toEqual(before);
    expect(shared).toHaveLength(1);
  });
});

/** A part of the project, with this many stitches of its DMC 310. */
async function countOnePart(projectId: string, stitchCount: number) {
  const { prisma } = database;
  const line = await prisma.projectThread.findFirstOrThrow({ where: { projectId } });
  await prisma.projectPart.create({
    data: {
      projectId,
      name: "January",
      sortOrder: 0,
      threads: { create: { projectThreadId: line.id, stitchCount } },
    },
  });
}
