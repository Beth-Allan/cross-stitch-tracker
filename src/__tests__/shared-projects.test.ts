import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess, unvalidatedPayload } from "@/__tests__/mocks";

/**
 * Starting, joining, renaming and emptying shared projects, on the real database: who is in which
 * lot, in what order, and that a project's supply lines stay as they were, are all in the rows.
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

const { addToSharedProjects, getProjectsToShare, renameSharedProjects, startSharedProjects } =
  await import("@/lib/actions/shared-project-actions");
const { deleteChart, updateChart } = await import("@/lib/actions/chart-actions");
const { getSharedProjects } = await import("@/lib/queries/shared-projects");
const { revalidateTag } = await import("next/cache");

const KIT = "A kit comes with its own supplies, so it can't share";

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(async () => {
  await database.reset();
  vi.mocked(revalidateTag).mockClear();
});

afterAll(() => database?.close(), 60_000);

async function project(name: string, { userId = "user-1", isFormalKit = false } = {}) {
  const chart = await database.prisma.chart.create({
    data: { name, isFormalKit, project: { create: { userId } } },
    include: { project: true },
  });
  return { chartId: chart.id, id: chart.project!.id };
}

async function started(name: string, ...projectIds: string[]) {
  const result = await startSharedProjects({ name, projectIds });
  assertSuccess(result);
  return result.sharedProjectsId;
}

async function namesIn(sharedProjectsId: string) {
  return (await getSharedProjects("user-1", sharedProjectsId))?.projects.map(({ name }) => name);
}

describe("startSharedProjects", () => {
  it("names them and puts in every project picked, in the order given", async () => {
    const skull = await project("Sugar Skull");
    const guitar = await project("Guitar");
    const marigolds = await project("Marigolds");

    const id = await started("  Day of the Dead Trio ", skull.id, marigolds.id, guitar.id);

    expect(await getSharedProjects("user-1", id)).toMatchObject({
      name: "Day of the Dead Trio",
      projects: [{ name: "Sugar Skull" }, { name: "Marigolds" }, { name: "Guitar" }],
    });
  });

  it("starts with one project", async () => {
    const skull = await project("Sugar Skull");

    expect(await namesIn(await started("Trio", skull.id))).toEqual(["Sugar Skull"]);
  });

  it("refuses a blank name and an empty pick", async () => {
    const skull = await project("Sugar Skull");

    const unnamed = await startSharedProjects({ name: "  ", projectIds: [skull.id] });
    assertFailure(unnamed);
    expect(unnamed.error).toBe("Give them a name");
    assertFailure(await startSharedProjects({ name: "Trio", projectIds: [] }));
    assertFailure(await startSharedProjects(unvalidatedPayload({ name: "Trio" })));
    expect(await database.prisma.projectGroup.count()).toBe(0);
  });

  it("refuses a kit, and starts nothing", async () => {
    const skull = await project("Sugar Skull");
    const kit = await project("Autumn Wreath Kit", { isFormalKit: true });

    const result = await startSharedProjects({ name: "Trio", projectIds: [skull.id, kit.id] });

    assertFailure(result);
    expect(result.error).toBe(KIT);
    expect(await database.prisma.projectGroup.count()).toBe(0);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("refuses a project that already shares, naming what it is in", async () => {
    const fox = await project("Little Fox");
    const smalls = await started("Woodland Smalls", fox.id);
    const skull = await project("Sugar Skull");

    const result = await startSharedProjects({ name: "Trio", projectIds: [skull.id, fox.id] });

    assertFailure(result);
    expect(result.error).toBe("Already shared, in Woodland Smalls");
    expect(await namesIn(smalls)).toEqual(["Little Fox"]);
    expect(await database.prisma.projectGroup.count()).toBe(1);
  });

  it("refuses another user's project", async () => {
    const skull = await project("Sugar Skull");
    const theirs = await project("Theirs", { userId: "user-2" });

    const result = await startSharedProjects({ name: "Trio", projectIds: [skull.id, theirs.id] });

    assertFailure(result);
    expect(result.error).toBe("Project not found");
    expect(await database.prisma.projectGroup.count()).toBe(0);
  });

  it("startSharedProjects calls revalidateTag('stats')", async () => {
    await started("Trio", (await project("Sugar Skull")).id);

    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });
});

describe("a project's progress on the shared page", () => {
  it.each([
    ["IN_PROGRESS", 40],
    ["FINISHED", 100],
    ["FFO", 100],
  ] as const)("reads %s with 400 of 1,000 stitches logged as %i%", async (status, percent) => {
    const chart = await database.prisma.chart.create({
      data: {
        name: "Sugar Skull",
        stitchCount: 1000,
        project: { create: { userId: "user-1", status, stitchesCompleted: 400 } },
      },
      include: { project: true },
    });

    const id = await started("Trio", chart.project!.id);

    expect((await getSharedProjects("user-1", id))?.projects[0].percent).toBe(percent);
  });
});

describe("addToSharedProjects", () => {
  it("puts new projects after those already there", async () => {
    const zebra = await project("Zebra");
    const apple = await project("Apple");
    const id = await started("Trio", zebra.id);
    vi.mocked(revalidateTag).mockClear();

    assertSuccess(await addToSharedProjects(id, { projectIds: [apple.id] }));

    expect(await namesIn(id)).toEqual(["Zebra", "Apple"]);
  });

  it("addToSharedProjects calls revalidateTag('stats')", async () => {
    const id = await started("Trio", (await project("Sugar Skull")).id);
    vi.mocked(revalidateTag).mockClear();

    assertSuccess(await addToSharedProjects(id, { projectIds: [(await project("Marigolds")).id] }));

    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("refuses a kit, a project that already shares and another user's, and adds none", async () => {
    const id = await started("Trio", (await project("Sugar Skull")).id);
    const marigolds = await project("Marigolds");
    const kit = await project("Kit", { isFormalKit: true });
    const fox = await project("Little Fox");
    await started("Woodland Smalls", fox.id);
    const theirs = await project("Theirs", { userId: "user-2" });

    for (const [refused, error] of [
      [kit, KIT],
      [fox, "Already shared, in Woodland Smalls"],
      [theirs, "Project not found"],
    ] as const) {
      const result = await addToSharedProjects(id, { projectIds: [marigolds.id, refused.id] });
      assertFailure(result);
      expect(result.error).toBe(error);
    }
    expect(await namesIn(id)).toEqual(["Sugar Skull"]);
  });

  it("refuses another user's shared projects", async () => {
    const theirs = await database.prisma.projectGroup.create({
      data: { name: "Theirs", userId: "user-2" },
    });
    const skull = await project("Sugar Skull");

    assertFailure(await addToSharedProjects(theirs.id, { projectIds: [skull.id] }));
    assertFailure(await renameSharedProjects(theirs.id, { name: "Mine now" }));

    expect(await getSharedProjects("user-1", theirs.id)).toBeNull();
    expect(
      await database.prisma.projectGroup.findUniqueOrThrow({
        where: { id: theirs.id },
        include: { projects: true },
      }),
    ).toMatchObject({ name: "Theirs", projects: [] });
  });
});

it("leaves every supply line as it was, for the project that starts and the one that joins", async () => {
  const { prisma } = database;
  const brand = await prisma.supplyBrand.create({
    data: { name: "Thread brand", supplyType: "THREAD", threadLines: { create: {} } },
    include: { threadLines: true },
  });
  const thread = await prisma.thread.create({
    data: {
      brandId: brand.id,
      lineId: brand.threadLines[0].id,
      colorCode: "310",
      colorName: "Black",
    },
  });
  const bead = await prisma.bead.create({
    data: {
      productCode: "00123",
      colorName: "Cream",
      brand: { create: { name: "Bead brand", supplyType: "BEAD" } },
    },
  });
  const specialtyItem = await prisma.specialtyItem.create({
    data: {
      productCode: "002",
      colorName: "Gold",
      hexColor: "#d4af37",
      brand: { create: { name: "Specialty brand", supplyType: "SPECIALTY" } },
    },
  });
  const skull = await project("Sugar Skull");
  const marigolds = await project("Marigolds");
  const amounts = { quantityRequired: 2, quantityAcquired: 1 };
  await prisma.projectBead.createMany({
    data: [skull, marigolds].map(({ id }) => ({ projectId: id, beadId: bead.id, ...amounts })),
  });
  await prisma.projectSpecialty.createMany({
    data: [skull, marigolds].map(({ id }) => ({
      projectId: id,
      specialtyItemId: specialtyItem.id,
      ...amounts,
    })),
  });
  await prisma.projectThread.createMany({
    data: [skull, marigolds].map(({ id }) => ({
      projectId: id,
      threadId: thread.id,
      stitchCount: 500,
      ...amounts,
    })),
  });
  const lines = async () => [
    ...(await prisma.projectThread.findMany({ orderBy: { id: "asc" } })),
    ...(await prisma.projectBead.findMany({ orderBy: { id: "asc" } })),
    ...(await prisma.projectSpecialty.findMany({ orderBy: { id: "asc" } })),
  ];
  const before = await lines();

  const id = await started("Trio", skull.id);
  assertSuccess(await addToSharedProjects(id, { projectIds: [marigolds.id] }));

  expect(before).toHaveLength(6);
  expect(await lines()).toEqual(before);
});

describe("renameSharedProjects", () => {
  it("saves the new name", async () => {
    const id = await started("Trio", (await project("Sugar Skull")).id);

    assertSuccess(await renameSharedProjects(id, { name: " Day of the Dead " }));

    expect((await getSharedProjects("user-1", id))?.name).toBe("Day of the Dead");
  });

  it("refuses a blank name and keeps the old one", async () => {
    const id = await started("Trio", (await project("Sugar Skull")).id);

    assertFailure(await renameSharedProjects(id, { name: "   " }));

    expect((await getSharedProjects("user-1", id))?.name).toBe("Trio");
  });
});

describe("getProjectsToShare", () => {
  it("lists her projects by name, with why a kit or a shared one cannot join", async () => {
    await project("Sugar Skull");
    await project("Autumn Wreath Kit", { isFormalKit: true });
    await started("Woodland Smalls", (await project("Little Fox")).id);
    await project("Theirs", { userId: "user-2" });

    const result = await getProjectsToShare();

    assertSuccess(result);
    expect(result.projects.map(({ name, whyNot }) => [name, whyNot])).toEqual([
      ["Autumn Wreath Kit", KIT],
      ["Little Fox", "Already shared, in Woodland Smalls"],
      ["Sugar Skull", null],
    ]);
  });
});

describe("deleting a shared project's chart", () => {
  it("keeps the shared projects while one is left, and removes them with the last", async () => {
    const skull = await project("Sugar Skull");
    const marigolds = await project("Marigolds");
    const id = await started("Trio", skull.id, marigolds.id);

    assertSuccess(await deleteChart(skull.chartId));
    expect(await namesIn(id)).toEqual(["Marigolds"]);

    assertSuccess(await deleteChart(marigolds.chartId));
    expect(await database.prisma.projectGroup.count()).toBe(0);
  });
});

describe("ticking formal kit on a chart", () => {
  const edit = (name: string, isFormalKit: boolean) => ({
    chart: { name, isFormalKit, stitchesWide: 10, stitchesHigh: 10 },
    project: {},
  });

  it("is refused while its project shares, and changes nothing", async () => {
    const skull = await project("Sugar Skull");
    await started("Trio", skull.id);
    vi.mocked(revalidateTag).mockClear();

    const result = await updateChart(skull.chartId, edit("Renamed", true));

    assertFailure(result);
    expect(result.error).toBe(KIT);
    expect(
      await database.prisma.chart.findUniqueOrThrow({ where: { id: skull.chartId } }),
    ).toMatchObject({ name: "Sugar Skull", isFormalKit: false });
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("is saved on a project that shares with nothing, and any other edit on one that does", async () => {
    const alone = await project("Alone");
    const skull = await project("Sugar Skull");
    await started("Trio", skull.id);

    assertSuccess(await updateChart(alone.chartId, edit("Alone", true)));
    assertSuccess(await updateChart(skull.chartId, edit("Renamed", false)));
  });
});
