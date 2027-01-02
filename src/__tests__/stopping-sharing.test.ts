import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess } from "@/__tests__/mocks";

/**
 * Taking a project out of shared projects, and stopping sharing, on the real database: which rows
 * are left, whose skeins they hold, and that what each box says beforehand is what then happens.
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

const {
  getStoppingSharing,
  getTakingOut,
  startSharedProjects,
  stopSharing,
  takeOutOfSharedProjects,
} = await import("@/lib/actions/shared-project-actions");
const { deleteChart } = await import("@/lib/actions/chart-actions");
const { getFabric } = await import("@/lib/actions/fabric-actions");
const { getSharedProjects } = await import("@/lib/queries/shared-projects");
const { revalidatePath, revalidateTag } = await import("next/cache");

const KINDS = ["thread", "bead", "specialty"] as const;
type Kind = (typeof KINDS)[number];

/** One of each kind in the catalogue, and a second thread. */
let catalogue: Record<Kind | "black", string>;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;
  const brand = await prisma.supplyBrand.create({
    data: { name: "Thread brand", supplyType: "THREAD", threadLines: { create: {} } },
    include: { threadLines: true },
  });
  const thread = (colorCode: string, colorName: string) =>
    prisma.thread.create({
      data: { brandId: brand.id, lineId: brand.threadLines[0].id, colorCode, colorName },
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
  catalogue = {
    thread: (await thread("740", "Tangerine")).id,
    black: (await thread("310", "Black")).id,
    bead: bead.id,
    specialty: specialtyItem.id,
  };
}, 60_000);

beforeEach(async () => {
  await database.reset();
  vi.mocked(revalidateTag).mockClear();
  vi.mocked(revalidatePath).mockClear();
});

afterAll(() => database?.close(), 60_000);

async function project(name: string, { userId = "user-1", hasFabric = false } = {}) {
  const fabric = hasFabric
    ? await database.prisma.fabric.create({
        data: {
          name: "White Aida",
          count: 14,
          type: "Aida",
          colorFamily: "White",
          colorType: "White",
          brand: {
            connectOrCreate: { where: { name: "Fabric" }, create: { name: "Fabric" } },
          },
        },
      })
    : null;
  const chart = await database.prisma.chart.create({
    data: {
      name,
      project: {
        create: { userId, fabricId: fabric?.id },
      },
    },
    include: { project: true },
  });
  return chart.project!.id;
}

/** Skull, Marigolds and Guitar, sharing in that order. */
async function trio(options?: { hasFabric: boolean }) {
  const skull = await project("Sugar Skull", options);
  const marigolds = await project("Marigolds", options);
  const guitar = await project("Guitar", options);
  const result = await startSharedProjects({
    name: "Day of the Dead Trio",
    projectIds: [skull, marigolds, guitar],
  });
  assertSuccess(result);
  vi.mocked(revalidateTag).mockClear();
  vi.mocked(revalidatePath).mockClear();
  return { id: result.sharedProjectsId, skull, marigolds, guitar };
}

/** Puts a supply on a project's list with this many in hand. */
async function line(
  kind: Kind,
  projectId: string,
  quantityAcquired: number,
  { notInUse = false, supplyId = catalogue[kind] } = {},
) {
  const { prisma } = database;
  const data = { projectId, quantityAcquired, notInUse };
  if (kind === "thread") {
    await prisma.projectThread.create({ data: { ...data, threadId: supplyId, stitchCount: 500 } });
  } else if (kind === "bead") {
    await prisma.projectBead.create({ data: { ...data, beadId: supplyId } });
  } else {
    await prisma.projectSpecialty.create({ data: { ...data, specialtyItemId: supplyId } });
  }
}

/** Every line there is, as [project, in hand, ticked], in the order the projects were made. */
async function linesOf(kind: Kind, projects: Record<string, string>) {
  const { prisma } = database;
  const select = { projectId: true, quantityAcquired: true, notInUse: true };
  const rows =
    kind === "thread"
      ? await prisma.projectThread.findMany({ select })
      : kind === "bead"
        ? await prisma.projectBead.findMany({ select })
        : await prisma.projectSpecialty.findMany({ select });
  return Object.entries(projects).flatMap(([name, id]) =>
    rows
      .filter(({ projectId }) => projectId === id)
      .map((row) => [name, row.quantityAcquired, row.notInUse ? "unticked" : "ticked"]),
  );
}

const allThreads = () => database.prisma.projectThread.findMany({ orderBy: { id: "asc" } });

async function allLines() {
  const { prisma } = database;
  return {
    threads: await allThreads(),
    beads: await prisma.projectBead.findMany({ orderBy: { id: "asc" } }),
    specialty: await prisma.projectSpecialty.findMany({ orderBy: { id: "asc" } }),
  };
}

async function groupsOf(...projectIds: string[]) {
  const projects = await database.prisma.project.findMany({ where: { id: { in: projectIds } } });
  return projectIds.map((id) => projects.find((each) => each.id === id)?.groupId);
}

describe("takeOutOfSharedProjects", () => {
  it("frees the project and leaves the others sharing, every ticked line and fabric as it was", async () => {
    const { id, skull, marigolds, guitar } = await trio({ hasFabric: true });
    await line("thread", skull, 1);
    await line("thread", guitar, 2);
    await line("thread", guitar, 0, { supplyId: catalogue.black });
    const lines = await allThreads();
    const fabrics = await database.prisma.fabric.findMany({
      include: { linkedProjects: { select: { id: true } } },
      orderBy: { id: "asc" },
    });

    assertSuccess(await takeOutOfSharedProjects(id, guitar));

    expect(await groupsOf(skull, marigolds, guitar)).toEqual([id, id, null]);
    expect(lines).toHaveLength(3);
    expect(await allThreads()).toEqual(lines);
    expect(fabrics).toHaveLength(3);
    expect(
      await database.prisma.fabric.findMany({
        include: { linkedProjects: { select: { id: true } } },
        orderBy: { id: "asc" },
      }),
    ).toEqual(fabrics);
  });

  describe.each(KINDS)("with 1 in hand on an unticked %s", (kind) => {
    it("leaves it on the first other project ticked for it", async () => {
      const { id, skull, marigolds, guitar } = await trio();
      await line(kind, skull, 2, { notInUse: true });
      await line(kind, marigolds, 3);
      await line(kind, guitar, 1, { notInUse: true });

      assertSuccess(await takeOutOfSharedProjects(id, guitar));

      expect(await linesOf(kind, { skull, marigolds, guitar })).toEqual([
        ["skull", 2, "unticked"],
        ["marigolds", 4, "ticked"],
      ]);
    });

    it("leaves it on the first other's own unticked line where none is ticked", async () => {
      const { id, skull, marigolds, guitar } = await trio();
      await line(kind, skull, 2, { notInUse: true });
      await line(kind, marigolds, 3, { notInUse: true });
      await line(kind, guitar, 1, { notInUse: true });

      assertSuccess(await takeOutOfSharedProjects(id, guitar));

      expect(await linesOf(kind, { skull, marigolds, guitar })).toEqual([
        ["skull", 3, "unticked"],
        ["marigolds", 3, "unticked"],
      ]);
    });

    it("leaves it on a new unticked line where the first other has none", async () => {
      const { id, skull, marigolds, guitar } = await trio();
      await line(kind, guitar, 1, { notInUse: true });

      assertSuccess(await takeOutOfSharedProjects(id, guitar));

      expect(await linesOf(kind, { skull, marigolds, guitar })).toEqual([["skull", 1, "unticked"]]);
    });
  });

  it("goes by the order they joined in, not the order they were added to the app", async () => {
    const skull = await project("Sugar Skull");
    const marigolds = await project("Marigolds");
    const guitar = await project("Guitar");
    const result = await startSharedProjects({
      name: "Trio",
      projectIds: [marigolds, skull, guitar],
    });
    assertSuccess(result);
    await line("thread", skull, 0);
    await line("thread", marigolds, 0);
    await line("thread", guitar, 1, { notInUse: true });

    assertSuccess(await takeOutOfSharedProjects(result.sharedProjectsId, guitar));

    expect(await linesOf("thread", { skull, marigolds })).toEqual([
      ["skull", 0, "ticked"],
      ["marigolds", 1, "ticked"],
    ]);
  });

  it("keeps a colour nobody is ticked for on the shared list, with nothing in hand", async () => {
    const { id, skull, marigolds, guitar } = await trio();
    await line("thread", guitar, 0, { notInUse: true });

    assertSuccess(await takeOutOfSharedProjects(id, guitar));

    expect(await linesOf("thread", { skull, marigolds, guitar })).toEqual([
      ["skull", 0, "unticked"],
    ]);
  });

  it("writes to no other project when the colour is listed there and none is in hand", async () => {
    const { id, marigolds, guitar } = await trio();
    await line("thread", marigolds, 3);
    const before = await allThreads();
    await line("thread", guitar, 0, { notInUse: true });

    assertSuccess(await takeOutOfSharedProjects(id, guitar));

    expect(await allThreads()).toEqual(before);
  });

  it("refuses the only project left, whose skeins nobody would take over, and changes nothing", async () => {
    const { id, skull, marigolds, guitar } = await trio();
    assertSuccess(await takeOutOfSharedProjects(id, guitar));
    assertSuccess(await takeOutOfSharedProjects(id, marigolds));
    await line("thread", skull, 1, { notInUse: true });
    vi.mocked(revalidateTag).mockClear();

    for (const result of [
      await getTakingOut(id, skull),
      await takeOutOfSharedProjects(id, skull),
    ]) {
      assertFailure(result);
      expect(result.error).toBe(
        "No other project shares with this one any more. Reload the page, then stop sharing.",
      );
    }

    expect(await groupsOf(skull)).toEqual([id]);
    expect(await linesOf("thread", { skull })).toEqual([["skull", 1, "unticked"]]);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("refuses another user's shared projects, and a project that is not in these", async () => {
    const { id, skull } = await trio();
    const alone = await project("Alone");
    const theirs = await database.prisma.projectGroup.create({
      data: { name: "Theirs", userId: "user-2" },
    });
    const theirProject = await project("Their project", { userId: "user-2" });
    await database.prisma.project.update({
      where: { id: theirProject },
      data: { groupId: theirs.id, groupJoinedAt: new Date("2026-12-31T18:00:00Z") },
    });

    for (const [from, projectId] of [
      [theirs.id, theirProject],
      [theirs.id, skull],
      [id, theirProject],
      [id, alone],
    ]) {
      assertFailure(await takeOutOfSharedProjects(from, projectId));
      assertFailure(await getTakingOut(from, projectId));
    }

    expect(await groupsOf(skull, theirProject)).toEqual([id, theirs.id]);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("takeOutOfSharedProjects calls revalidateTag('stats'), and refreshes every page that shows a line", async () => {
    const { id, guitar } = await trio();

    assertSuccess(await takeOutOfSharedProjects(id, guitar));

    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    expect(vi.mocked(revalidatePath).mock.calls).toEqual(
      expect.arrayContaining([
        [`/charts/shared/${id}`],
        ["/charts/[id]", "page"],
        ["/charts"],
        ["/shopping"],
      ]),
    );
  });
});

describe("deleteChart, for a project that shares", () => {
  const deleteProject = async (id: string) => {
    const { chartId } = await database.prisma.project.findUniqueOrThrow({ where: { id } });
    return deleteChart(chartId);
  };

  it.each(KINDS)("leaves what is in hand on an unticked %s with the others", async (kind) => {
    const { skull, marigolds, guitar } = await trio();
    await line(kind, skull, 2, { notInUse: true });
    await line(kind, marigolds, 3);
    await line(kind, guitar, 1, { notInUse: true });

    assertSuccess(await deleteProject(guitar));

    expect(await linesOf(kind, { skull, marigolds, guitar })).toEqual([
      ["skull", 2, "unticked"],
      ["marigolds", 4, "ticked"],
    ]);
  });

  it("takes what is in hand on a ticked line with it", async () => {
    const { skull, marigolds, guitar } = await trio();
    await line("thread", skull, 2);
    await line("thread", guitar, 1);

    assertSuccess(await deleteProject(guitar));

    expect(await linesOf("thread", { skull, marigolds, guitar })).toEqual([["skull", 2, "ticked"]]);
  });

  it("takes everything with the last project sharing", async () => {
    const { id, skull, marigolds, guitar } = await trio();
    assertSuccess(await takeOutOfSharedProjects(id, skull));
    assertSuccess(await takeOutOfSharedProjects(id, marigolds));
    await line("thread", guitar, 1, { notInUse: true });

    assertSuccess(await deleteProject(guitar));

    expect(await database.prisma.projectThread.count()).toBe(0);
    expect(await database.prisma.projectGroup.count()).toBe(0);
  });
});

describe("getTakingOut", () => {
  it("counts what goes with the project and what stays, a stray skein among what stays", async () => {
    const { id, skull, marigolds, guitar } = await trio({ hasFabric: true });
    await line("thread", skull, 1);
    await line("thread", marigolds, 2, { notInUse: true });
    await line("thread", guitar, 1, { notInUse: true });
    await line("thread", skull, 1, { supplyId: catalogue.black });
    await line("thread", guitar, 3, { supplyId: catalogue.black });
    await line("bead", guitar, 0);
    await line("specialty", guitar, 0, { notInUse: true });

    const result = await getTakingOut(id, guitar);

    assertSuccess(result);
    expect(result.takingOut).toMatchObject({
      others: ["Sugar Skull", "Marigolds"],
      hasFabric: true,
      ticked: 2,
      isMixed: true,
    });
    expect(
      result.takingOut.rows.map(({ label, name, goes, stays }) => [label, name, goes, stays]),
    ).toEqual([
      ["Thread brand 310", "Black", 3, 1],
      ["Thread brand 740", "Tangerine", 0, 4],
      ["Bead brand 00123", "Cream", 0, 0],
    ]);
  });
});

describe("stopSharing", () => {
  it("frees every project and deletes the name, every ticked line and fabric as it was", async () => {
    const { id, skull, marigolds, guitar } = await trio({ hasFabric: true });
    await line("thread", skull, 1);
    await line("thread", guitar, 2);
    const lines = await allThreads();
    const fabrics = await database.prisma.fabric.findMany({
      include: { linkedProjects: { select: { id: true } } },
      orderBy: { id: "asc" },
    });

    assertSuccess(await stopSharing(id));

    expect(await database.prisma.projectGroup.count()).toBe(0);
    expect(await groupsOf(skull, marigolds, guitar)).toEqual([null, null, null]);
    expect(lines).toHaveLength(2);
    expect(await allThreads()).toEqual(lines);
    expect(
      await database.prisma.fabric.findMany({
        include: { linkedProjects: { select: { id: true } } },
        orderBy: { id: "asc" },
      }),
    ).toEqual(fabrics);
  });

  it.each(KINDS)("moves what is on an unticked %s to a project ticked for it", async (kind) => {
    const { id, skull, marigolds, guitar } = await trio();
    await line(kind, skull, 1, { notInUse: true });
    await line(kind, marigolds, 0);
    await line(kind, guitar, 2, { notInUse: true });

    assertSuccess(await stopSharing(id));

    expect(await linesOf(kind, { skull, marigolds, guitar })).toEqual([["marigolds", 3, "ticked"]]);
  });

  it.each(KINDS)(
    "writes to no other project for an unticked %s that holds nothing",
    async (kind) => {
      const { id, skull, marigolds } = await trio();
      await line(kind, marigolds, 3);
      const before = await allLines();
      await line(kind, skull, 0, { notInUse: true });

      assertSuccess(await stopSharing(id));

      expect(await allLines()).toEqual(before);
    },
  );

  it("leaves no unticked line where no project is ticked for the colour", async () => {
    const { id, skull, guitar } = await trio();
    await line("thread", skull, 1, { notInUse: true });
    await line("thread", guitar, 2, { notInUse: true });

    assertSuccess(await stopSharing(id));

    expect(await allThreads()).toEqual([]);
  });

  it("ends sharing for the only project left, with no unticked line", async () => {
    const skull = await project("Sugar Skull");
    const result = await startSharedProjects({ name: "Trio", projectIds: [skull] });
    assertSuccess(result);
    await line("thread", skull, 1, { notInUse: true });

    assertSuccess(await stopSharing(result.sharedProjectsId));

    expect(await database.prisma.projectGroup.count()).toBe(0);
    expect(await groupsOf(skull)).toEqual([null]);
    expect(await allThreads()).toEqual([]);
  });

  it("leaves no join time behind, so two that share again come before one that does not", async () => {
    const { prisma } = database;
    const { id, skull, marigolds, guitar } = await trio({ hasFabric: true });
    const { fabricId } = await prisma.project.findUniqueOrThrow({ where: { id: skull } });
    await prisma.project.updateMany({ data: { fabricId } });

    assertSuccess(await stopSharing(id));

    expect(
      await prisma.project.count({ where: { groupId: null, groupJoinedAt: { not: null } } }),
    ).toBe(0);

    // Joined in the opposite order to the one they were made in, which is what ties fall back to
    const again = await startSharedProjects({ name: "Pair", projectIds: [guitar, marigolds] });
    assertSuccess(again);
    const inOrder = [guitar, marigolds, skull];
    const piece = await getFabric(fabricId!);
    expect(piece?.linkedProjects.map((each) => each.id)).toEqual(inOrder);
    const shared = await getSharedProjects("user-1", again.sharedProjectsId);
    expect(shared?.projects[0].fabric?.projects.map((each) => each.id)).toEqual(inOrder);
  });

  it("refuses another user's shared projects", async () => {
    const theirs = await database.prisma.projectGroup.create({
      data: { name: "Theirs", userId: "user-2" },
    });

    assertFailure(await stopSharing(theirs.id));
    assertFailure(await getStoppingSharing(theirs.id));

    expect(await database.prisma.projectGroup.count()).toBe(1);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("stopSharing calls revalidateTag('stats')", async () => {
    const { id } = await trio();

    assertSuccess(await stopSharing(id));

    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    expect(vi.mocked(revalidatePath).mock.calls).toEqual(
      expect.arrayContaining([["/charts/[id]", "page"], ["/charts"], ["/shopping"]]),
    );
  });
});

describe("getStoppingSharing", () => {
  it("names only the colours no project is ticked for, with every skein that goes", async () => {
    const { id, skull, marigolds, guitar } = await trio();
    await line("thread", skull, 1, { notInUse: true });
    await line("thread", guitar, 2, { notInUse: true });
    await line("thread", guitar, 4, { notInUse: true, supplyId: catalogue.black });
    await line("thread", marigolds, 0, { supplyId: catalogue.black });
    await line("bead", skull, 0, { notInUse: true });

    const result = await getStoppingSharing(id);

    assertSuccess(result);
    expect(result.stopping).toMatchObject({
      projects: ["Sugar Skull", "Marigolds", "Guitar"],
      hasFabric: false,
      isMixed: true,
    });
    expect(
      result.stopping.unrecorded.map(({ label, name, inHand }) => [label, name, inHand]),
    ).toEqual([["Thread brand 740", "Tangerine", 3]]);
  });
});

/**
 * One unticked line at a time, a project this size would be hundreds of writes, each a trip to the
 * database, inside a transaction that is given five seconds.
 */
describe("a project with 300 unticked colours holding skeins", () => {
  const COLOURS = 300;
  let colours: string[];

  beforeAll(async () => {
    const { prisma } = database;
    const { brandId, lineId } = await prisma.thread.findUniqueOrThrow({
      where: { id: catalogue.thread },
    });
    const created = await prisma.thread.createManyAndReturn({
      data: Array.from({ length: COLOURS }, (_, index) => ({
        brandId,
        lineId,
        colorCode: `X${index}`,
        colorName: `Colour ${index}`,
      })),
      select: { id: true },
    });
    colours = created.map(({ id }) => id);
  });

  const list = (projectId: string, supplyIds: string[], have: number, notInUse: boolean) =>
    database.prisma.projectThread.createMany({
      data: supplyIds.map((threadId) => ({
        projectId,
        threadId,
        quantityAcquired: have,
        notInUse,
      })),
    });

  /**
   * Guitar has every colour unticked with 2 skeins. Marigolds is ticked for the first hundred with
   * 3, Skull has the second hundred unticked with 1, and no other project lists the third.
   */
  async function bigTrio() {
    const shared = await trio();
    await list(shared.guitar, colours, 2, true);
    await list(shared.marigolds, colours.slice(0, 100), 3, false);
    await list(shared.skull, colours.slice(100, 200), 1, true);
    return shared;
  }

  /** How many of a project's lines read alike, as `{ "ticked 5": 100 }`. */
  async function tally(projectId: string) {
    const rows = await database.prisma.projectThread.findMany({ where: { projectId } });
    const words = rows.map(
      (row) => `${row.notInUse ? "unticked" : "ticked"} ${row.quantityAcquired}`,
    );
    return Object.fromEntries(
      [...new Set(words)].map((word) => [word, words.filter((each) => each === word).length]),
    );
  }

  /** The queries a write makes, which must not grow with the lines it moves. */
  async function queriesOf(write: () => Promise<{ success: boolean }>) {
    const before = database.queries();
    expect((await write()).success).toBe(true);
    return database.queries() - before;
  }

  it("is taken out, its skeins left with the others", async () => {
    const { id, skull, marigolds, guitar } = await bigTrio();

    expect(await queriesOf(() => takeOutOfSharedProjects(id, guitar))).toBeLessThan(30);

    expect(await tally(guitar)).toEqual({});
    expect(await tally(marigolds)).toEqual({ "ticked 5": 100 });
    expect(await tally(skull)).toEqual({ "unticked 3": 100, "unticked 2": 100 });
  });

  it("is deleted, its skeins left with the others", async () => {
    const { skull, marigolds, guitar } = await bigTrio();
    const { chartId } = await database.prisma.project.findUniqueOrThrow({ where: { id: guitar } });

    expect(await queriesOf(() => deleteChart(chartId))).toBeLessThan(30);

    expect(await tally(guitar)).toEqual({});
    expect(await tally(marigolds)).toEqual({ "ticked 5": 100 });
    expect(await tally(skull)).toEqual({ "unticked 3": 100, "unticked 2": 100 });
  });

  it("stops sharing, its skeins and another's moved to the project ticked for each", async () => {
    const { id, skull, marigolds, guitar } = await bigTrio();
    await list(skull, colours.slice(0, 50), 1, true);

    expect(await queriesOf(() => stopSharing(id))).toBeLessThan(30);

    expect(await tally(guitar)).toEqual({});
    expect(await tally(skull)).toEqual({});
    expect(await tally(marigolds)).toEqual({ "ticked 6": 50, "ticked 5": 50 });
  });
});
