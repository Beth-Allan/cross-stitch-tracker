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
const { createChart, createChartWithSupplies, deleteChart, getChartsForGallery, updateChart } =
  await import("@/lib/actions/chart-actions");
const { transformToGalleryCard } = await import("@/components/features/gallery/gallery-utils");
const { getSharedProjects, getSharedProjectsToJoin } =
  await import("@/lib/queries/shared-projects");
const { revalidatePath, revalidateTag } = await import("next/cache");

const KIT = "A kit comes with its own supplies, so it can't share";

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(async () => {
  await database.reset();
  vi.mocked(revalidateTag).mockClear();
  vi.mocked(revalidatePath).mockClear();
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

describe("the name on a gallery card", () => {
  it("is the shared projects' own, on each of them, and on no other project", async () => {
    const skull = await project("Sugar Skull");
    const guitar = await project("Guitar");
    await project("Winter Cottage");
    await started("Day of the Dead Trio", skull.id, guitar.id);
    const theirs = await project("Theirs", { userId: "user-2" });
    const theirGroup = await database.prisma.projectGroup.create({
      data: { userId: "user-2", name: "Their Trio" },
    });
    await database.prisma.project.update({
      where: { id: theirs.id },
      data: { groupId: theirGroup.id, groupJoinedAt: new Date(1_000) },
    });

    const charts = await getChartsForGallery();

    const names = charts.map((chart) => {
      const { name, sharedProjectsName } = transformToGalleryCard(chart, {});
      return [name, sharedProjectsName];
    });
    expect(Object.fromEntries(names)).toEqual({
      "Sugar Skull": "Day of the Dead Trio",
      Guitar: "Day of the Dead Trio",
      "Winter Cottage": null,
    });
  });

  it("is refreshed on Browse when projects start sharing, one joins, and the name changes", async () => {
    const skull = await project("Sugar Skull");
    const guitar = await project("Guitar");

    const id = await started("Trio", skull.id);
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");

    vi.mocked(revalidatePath).mockClear();
    assertSuccess(await addToSharedProjects(id, { projectIds: [guitar.id] }));
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");

    vi.mocked(revalidatePath).mockClear();
    assertSuccess(await renameSharedProjects(id, { name: "Day of the Dead" }));
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts");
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

describe("adding a chart that shares supplies", () => {
  const newChart = (name: string, isFormalKit = false) => ({
    chart: { name, isFormalKit, stitchesWide: 10, stitchesHigh: 10 },
    project: {},
  });

  async function supplies() {
    const { prisma } = database;
    const brand = await prisma.supplyBrand.create({
      // A reset keeps the catalogue, and brand names are unique
      data: { name: crypto.randomUUID(), supplyType: "THREAD", threadLines: { create: {} } },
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
    return {
      threads: [
        { supplyId: thread.id, stitchCount: 500, need: 2, have: 1, isNeedOverridden: false },
      ],
    };
  }

  const lines = () =>
    database.prisma.projectThread.findMany({ orderBy: [{ projectId: "asc" }, { id: "asc" }] });

  const groupOf = async (chartId: string) =>
    (
      await database.prisma.project.findUniqueOrThrow({
        where: { chartId },
        select: { group: { select: { name: true } } },
      })
    ).group?.name ?? null;

  it("starts new shared projects with the chart as the first, its supply lines as she entered them", async () => {
    const result = await createChartWithSupplies(
      { ...newChart("Sugar Skull"), sharesWith: { kind: "new", name: " Day of the Dead Trio " } },
      await supplies(),
    );

    assertSuccess(result);
    expect(await groupOf(result.chartId)).toBe("Day of the Dead Trio");
    expect(await lines()).toMatchObject([
      { stitchCount: 500, quantityRequired: 2, quantityAcquired: 1, notInUse: false },
    ]);
  });

  it("joins shared projects she has, last in, and touches no supply line", async () => {
    const payload = await supplies();
    const first = await createChartWithSupplies(
      { ...newChart("Sugar Skull"), sharesWith: { kind: "new", name: "Trio" } },
      payload,
    );
    assertSuccess(first);
    const { id } = await database.prisma.projectGroup.findFirstOrThrow();
    const before = await lines();

    const second = await createChart({
      ...newChart("Marigolds"),
      sharesWith: { kind: "existing", id },
    });

    assertSuccess(second);
    expect(await namesIn(id)).toEqual(["Sugar Skull", "Marigolds"]);
    expect(before).toHaveLength(1);
    expect(await lines()).toEqual(before);
  });

  it("keeps the colours a joining chart brings, in use, and the others' as they were", async () => {
    const payload = await supplies();
    const first = await createChartWithSupplies(
      { ...newChart("Sugar Skull"), sharesWith: { kind: "new", name: "Trio" } },
      payload,
    );
    assertSuccess(first);
    const { id } = await database.prisma.projectGroup.findFirstOrThrow();
    const before = await lines();

    const second = await createChartWithSupplies(
      { ...newChart("Marigolds"), sharesWith: { kind: "existing", id } },
      { threads: [{ ...payload.threads[0], stitchCount: 900, need: 4, have: 3 }] },
    );

    assertSuccess(second);
    expect(await namesIn(id)).toEqual(["Sugar Skull", "Marigolds"]);
    const after = await lines();
    expect(after).toHaveLength(2);
    expect(after).toContainEqual(before[0]);
    expect(after.find((line) => line.id !== before[0].id)).toMatchObject({
      stitchCount: 900,
      quantityRequired: 4,
      quantityAcquired: 3,
      notInUse: false,
    });
  });

  it("refreshes the pages of the shared projects it joined", async () => {
    const id = await started("Trio", (await project("Sugar Skull")).id);
    vi.mocked(revalidatePath).mockClear();

    assertSuccess(
      await createChart({ ...newChart("Marigolds"), sharesWith: { kind: "existing", id } }),
    );

    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith(`/charts/shared/${id}`);
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/charts/[id]", "page");
  });

  it.each([
    ["left out", {}],
    ["on its own", { sharesWith: null }],
  ])("shares with nothing when the choice is %s", async (_, choice) => {
    await started("Trio", (await project("Sugar Skull")).id);

    const result = await createChart({ ...newChart("Alone"), ...choice });

    assertSuccess(result);
    expect(await groupOf(result.chartId)).toBeNull();
    expect(await database.prisma.projectGroup.count()).toBe(1);
  });

  describe("is refused, with no chart saved, for", () => {
    async function refusal(
      input: Parameters<typeof createChart>[0],
      create: (input: Parameters<typeof createChart>[0]) => ReturnType<typeof createChart>,
    ) {
      const charts = await database.prisma.chart.count();
      const groups = await database.prisma.projectGroup.count();
      vi.mocked(revalidateTag).mockClear();

      const result = await create(input);

      assertFailure(result);
      expect(await database.prisma.chart.count()).toBe(charts);
      expect(await database.prisma.projectGroup.count()).toBe(groups);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
      return result.error;
    }

    const actions = [
      ["createChart", createChart],
      [
        "createChartWithSupplies",
        async (input: Parameters<typeof createChart>[0]) =>
          createChartWithSupplies(input, await supplies()),
      ],
    ] as const;

    it.each(actions)("a kit (%s)", async (_, create) => {
      const id = await started("Trio", (await project("Sugar Skull")).id);
      const kit = newChart("Autumn Wreath Kit", true);

      expect(await refusal({ ...kit, sharesWith: { kind: "existing", id } }, create)).toBe(KIT);
      expect(await namesIn(id)).toEqual(["Sugar Skull"]);
    });

    it("a kit starting new shared projects", async () => {
      const kit = newChart("Autumn Wreath Kit", true);

      expect(
        await refusal({ ...kit, sharesWith: { kind: "new", name: "Kits" } }, createChart),
      ).toBe(KIT);
    });

    it.each(actions)("a blank name (%s)", async (_, create) => {
      expect(
        await refusal(
          { ...newChart("Sugar Skull"), sharesWith: { kind: "new", name: "   " } },
          create,
        ),
      ).toBe("Give them a name");
    });

    it.each(actions)("another user's shared projects (%s)", async (_, create) => {
      const theirs = await database.prisma.projectGroup.create({
        data: { userId: "user-2", name: "Theirs" },
      });

      expect(
        await refusal(
          { ...newChart("Sugar Skull"), sharesWith: { kind: "existing", id: theirs.id } },
          create,
        ),
      ).toBe("Shared projects not found");
    });
  });
});

describe("getSharedProjectsToJoin", () => {
  it("lists hers by name, each with its one project or how many it holds", async () => {
    await started(
      "Woodland Smalls",
      (await project("Little Fox")).id,
      (await project("Little Owl")).id,
    );
    await started("Day of the Dead Trio", (await project("Sugar Skull")).id);
    await started("Freebies", (await project("Alone")).id);
    await database.prisma.projectGroup.create({ data: { userId: "user-2", name: "Theirs" } });

    expect(
      (await getSharedProjectsToJoin("user-1")).map(({ name, holds }) => [name, holds]),
    ).toEqual([
      ["Day of the Dead Trio", "Sugar Skull"],
      ["Freebies", "Alone"],
      ["Woodland Smalls", "2 projects"],
    ]);
  });
});
