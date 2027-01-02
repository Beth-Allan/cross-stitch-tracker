import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess, DMC_LINE } from "@/__tests__/mocks";

/**
 * Which piece of fabric each project is on, after every writer and by every reader: one piece to a
 * project, a piece already on another project refused, and another user's of either refused. On a real database,
 * because the database no longer refuses a second link by itself: a mock would pass without the
 * checks that took its place.
 *
 * 20,000 stitches with 2 strands over 1 at 20% waste need 13 skeins on 14 count and 10 on 18.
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

const { revalidateTag } = await import("next/cache");
const { createFabric, updateFabric, deleteFabric, getFabric, getFabrics, getUnassignedFabrics } =
  await import("@/lib/actions/fabric-actions");
const { createChart, updateChart } = await import("@/lib/actions/chart-actions");
const {
  assignFabricToProject,
  unassignFabricFromProject,
  getFabricRequirements,
  getStorageGroups,
} = await import("@/lib/actions/pattern-dive-actions");

const ON_ANOTHER = "Fabric is already assigned to another project";
const ON_SEVERAL = "This fabric is on several projects now. Reload the page to see them.";
const HAS_ONE = "This project already has fabric linked. Edit the existing fabric instead.";

let brandId: string;
let threadId: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;
  brandId = (await prisma.fabricBrand.create({ data: { name: "Zweigart" } })).id;
  const brand = await prisma.supplyBrand.create({ data: { name: "DMC", supplyType: "THREAD" } });
  const line = await prisma.threadLine.create({ data: { brandId: brand.id, ...DMC_LINE } });
  const thread = await prisma.thread.create({
    data: { brandId: brand.id, lineId: line.id, colorCode: "310", colorName: "Black" },
  });
  threadId = thread.id;
}, 60_000);

/** Hers: `sampler` on `aida`, `garden` on `linen`, `castle` on nothing, `spare` in the stash. */
beforeEach(async () => {
  await database.reset();
  await database.prisma.fabric.deleteMany();
  for (const id of ["aida", "linen", "spare", "theirs"]) await piece(id);
  await project("sampler", "aida");
  await project("garden", "linen");
  await project("castle", null);
  await project("stranger", "theirs", "user-2");
});

afterAll(() => database?.close(), 60_000);

function piece(id: string) {
  return database.prisma.fabric.create({ data: { id, ...pieceData(id) } });
}

function pieceData(name: string, count = 18) {
  return {
    name,
    brandId,
    count,
    type: "Aida" as const,
    colorFamily: "White" as const,
    colorType: "White" as const,
    shortestEdgeInches: 30,
    longestEdgeInches: 40,
    needToBuy: false,
  };
}

/** A project whose saved need is the figure for the piece it is on. */
function project(id: string, fabricId: string | null, userId = "user-1") {
  return database.prisma.chart.create({
    data: {
      id: `${id}-chart`,
      name: id,
      stitchesWide: 100,
      stitchesHigh: 100,
      project: {
        create: {
          id,
          userId,
          fabricId,
          projectThreads: {
            create: { threadId, stitchCount: 20_000, quantityRequired: fabricId ? 10 : 13 },
          },
        },
      },
    },
  });
}

const onProject = (name: string, linkedProjectId: string | null, count = 18) => ({
  ...pieceData(name, count),
  linkedProjectId,
});

/** Each project with the name of its piece and the skeins it needs, as `aida 10`. */
async function state() {
  const projects = await database.prisma.project.findMany({
    include: { fabric: true, projectThreads: true, chart: true },
  });
  return Object.fromEntries(
    projects.map(({ chart, fabric, projectThreads }) => [
      chart.name,
      [fabric?.name ?? "none", ...projectThreads.map((line) => line.quantityRequired)].join(" "),
    ]),
  );
}

const UNTOUCHED = {
  sampler: "aida 10",
  garden: "linen 10",
  castle: "none 13",
  stranger: "theirs 10",
};

const chartForm = (name: string, fabricId: string | null | undefined) => ({
  chart: {
    name,
    designerId: null,
    coverImageUrl: null,
    coverThumbnailUrl: null,
    stitchCount: 10_000,
    stitchesWide: 100,
    stitchesHigh: 100,
    genreIds: [],
    isPaperChart: false,
    isFormalKit: false,
    isSAL: false,
    kitColorCount: null,
    notes: null,
  },
  project: {
    status: "UNSTARTED" as const,
    fabricId,
    needsOnionSkinning: false,
    startDate: null,
    finishDate: null,
    ffoDate: null,
    wantToStartNext: false,
    preferredStartSeason: null,
    startingStitches: 0,
  },
});

describe("createFabric", () => {
  it("puts a new piece on a project that has none", async () => {
    assertSuccess(await createFabric(onProject("new", "castle")));
    expect(await state()).toEqual({ ...UNTOUCHED, castle: "new 10" });
  });

  it("refuses a project that already has a piece, and adds nothing", async () => {
    const result = await createFabric(onProject("new", "sampler"));

    assertFailure(result);
    expect(result.error).toBe(HAS_ONE);
    expect(await state()).toEqual(UNTOUCHED);
    expect(await database.prisma.fabric.count({ where: { name: "new" } })).toBe(0);
  });

  it("refuses another user's project", async () => {
    const result = await createFabric(onProject("new", "stranger"));

    assertFailure(result);
    expect(result.error).toBe("Project not found");
    expect(await state()).toEqual(UNTOUCHED);
  });
});

describe("updateFabric", () => {
  it("moves a piece from one project to another, and works both projects' needs again", async () => {
    assertSuccess(await updateFabric("aida", onProject("aida", "castle")));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "none 13", castle: "aida 10" });
  });

  it("refuses to move a piece onto a project that has one, and changes nothing", async () => {
    const result = await updateFabric("aida", onProject("renamed", "garden", 14));

    assertFailure(result);
    expect(result.error).toBe(HAS_ONE);
    expect(await state()).toEqual(UNTOUCHED);
    expect(await database.prisma.fabric.findUnique({ where: { id: "aida" } })).toMatchObject({
      name: "aida",
      count: 18,
    });
  });

  it("keeps the link when a piece is saved on its own project", async () => {
    assertSuccess(await updateFabric("aida", onProject("aida", "sampler", 14)));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "aida 13" });
  });

  it("keeps the link when the project is left out", async () => {
    assertSuccess(await updateFabric("aida", pieceData("aida", 14)));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "aida 13" });
  });

  it("takes a piece off its project", async () => {
    assertSuccess(await updateFabric("aida", onProject("aida", null)));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "none 13" });
  });

  it("refuses another user's piece and another user's project", async () => {
    const theirPiece = await updateFabric("theirs", onProject("theirs", "castle"));
    assertFailure(theirPiece);
    expect(theirPiece.error).toBe("Fabric not found");

    const theirProject = await updateFabric("spare", onProject("spare", "stranger"));
    assertFailure(theirProject);
    expect(theirProject.error).toBe("Project not found");

    expect(await state()).toEqual(UNTOUCHED);
  });
});

describe("deleteFabric", () => {
  it("frees the project and works its needs again", async () => {
    assertSuccess(await deleteFabric("aida"));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "none 13" });
  });

  it("refuses another user's piece", async () => {
    const result = await deleteFabric("theirs");

    assertFailure(result);
    expect(result.error).toBe("Fabric not found");
    expect(await state()).toEqual(UNTOUCHED);
  });
});

describe("the link itself", () => {
  it("goes when its piece is deleted, and the project stays", async () => {
    await database.prisma.fabric.delete({ where: { id: "aida" } });
    expect(
      await database.prisma.project.findUnique({
        where: { id: "sampler" },
        select: { id: true, fabricId: true },
      }),
    ).toEqual({ id: "sampler", fabricId: null });
  });
});

describe("a piece several projects are on", () => {
  /** `guitar`, finished, and `skull` join `sampler` on `aida`: the three of them share supplies. */
  beforeEach(async () => {
    await project("guitar", "aida");
    await project("skull", "aida");
    await database.prisma.project.update({ where: { id: "guitar" }, data: { status: "FINISHED" } });
    const { id: groupId } = await database.prisma.projectGroup.create({
      data: { id: "trio", userId: "user-1", name: "Trio" },
    });
    for (const [order, id] of ["skull", "sampler", "guitar"].entries()) {
      await database.prisma.project.update({
        where: { id },
        data: { groupId, groupJoinedAt: new Date(1_000 * (order + 1)) },
      });
    }
  });

  const ALL_THREE = { ...UNTOUCHED, guitar: "aida 10", skull: "aida 10" };
  const names = (fabric: { linkedProjects: { chart: { name: string } }[] } | null | undefined) =>
    fabric?.linkedProjects.map(({ chart }) => chart.name);

  it("keeps every link when a new size is saved", async () => {
    assertSuccess(await updateFabric("aida", { ...pieceData("aida"), longestEdgeInches: 27 }));

    expect(await state()).toEqual(ALL_THREE);
    expect(await database.prisma.fabric.findUnique({ where: { id: "aida" } })).toMatchObject({
      longestEdgeInches: 27,
    });
  });

  it("updateFabric works every project's needs again when its count changes, and calls revalidateTag('stats')", async () => {
    vi.mocked(revalidateTag).mockClear();

    assertSuccess(await updateFabric("aida", pieceData("aida", 14)));

    expect(await state()).toEqual({
      ...UNTOUCHED,
      sampler: "aida 13",
      guitar: "aida 13",
      skull: "aida 13",
    });
    expect(revalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("keeps every link when a form from before it was shared still names one of them", async () => {
    assertSuccess(await updateFabric("aida", onProject("aida", "sampler")));
    expect(await state()).toEqual(ALL_THREE);
  });

  it("refuses to move it or take it off them all, and changes nothing", async () => {
    for (const elsewhere of ["castle", null]) {
      const result = await updateFabric("aida", onProject("renamed", elsewhere, 14));
      assertFailure(result);
      expect(result.error).toBe(ON_SEVERAL);
    }
    expect(await state()).toEqual(ALL_THREE);
    expect((await getFabric("aida"))?.name).toBe("aida");
  });

  it("deleteFabric frees every project, works their needs again, and calls revalidateTag('stats')", async () => {
    vi.mocked(revalidateTag).mockClear();

    assertSuccess(await deleteFabric("aida"));

    expect(await state()).toEqual({
      ...UNTOUCHED,
      sampler: "none 13",
      guitar: "none 13",
      skull: "none 13",
    });
    expect(revalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  describe("picked again for a project already on it", () => {
    const pickAgain = async () => {
      assertSuccess(await assignFabricToProject("aida", "sampler"));
      expect(await state()).toEqual(ALL_THREE);
    };
    const leaves = (ids: string[]) =>
      database.prisma.project.updateMany({
        where: { id: { in: ids } },
        data: { groupId: null, groupJoinedAt: null },
      });

    it("is accepted and changes nothing while they all share", pickAgain);

    it("is accepted and changes nothing once it has left the others", async () => {
      await leaves(["sampler"]);
      await pickAgain();
    });

    it("is accepted and changes nothing once the others have left it", async () => {
      await leaves(["skull", "guitar"]);
      await pickAgain();
    });

    it("is accepted and changes nothing once sharing has stopped", async () => {
      await leaves(["skull", "sampler", "guitar"]);
      await pickAgain();
    });

    it("is still refused for a project outside", async () => {
      const result = await assignFabricToProject("aida", "castle");

      assertFailure(result);
      expect(result.error).toBe(ON_ANOTHER);
      expect(await state()).toEqual(ALL_THREE);
    });
  });

  it("is read with every project on it in the order they joined, a finished one included", async () => {
    const inOrder = ["skull", "sampler", "guitar"];
    const piece = await getFabric("aida");

    expect(names(piece)).toEqual(inOrder);
    expect(piece?.linkedProjects[0].group).toEqual({ id: "trio", name: "Trio" });
    expect(names((await getFabrics()).find(({ id }) => id === "aida"))).toEqual(inOrder);
  });

  it("is another user's when any project on it is, whoever else is", async () => {
    await project("stranger-two", "aida", "user-2");

    assertFailure(await updateFabric("aida", pieceData("aida", 14)));
    assertFailure(await deleteFabric("aida"));
    expect(await getFabric("aida")).toBeNull();
    expect(await state()).toEqual({ ...ALL_THREE, "stranger-two": "aida 10" });
  });
});

describe("a save that lands after another changed who is on the piece", () => {
  /**
   * Runs the change once the action has looked at the rows and before its transaction starts. The
   * database has one connection, so two saves cannot be raced.
   */
  function betweenLookAndWrite(change: () => Promise<unknown>) {
    const { prisma } = database;
    const start = prisma.$transaction.bind(prisma) as (write: unknown) => Promise<unknown>;
    const spy = vi.spyOn(prisma, "$transaction") as unknown as MockInstance<typeof start>;
    spy.mockImplementationOnce(async (write) => {
      await change();
      return start(write);
    });
  }

  /** Puts projects on a piece with the need worked out for it, as the page that links them does. */
  async function goesOn(fabricId: string, ids: string[], quantityRequired = 10) {
    for (const id of ids) {
      await database.prisma.project.update({
        where: { id },
        data: {
          fabricId,
          projectThreads: { updateMany: { where: {}, data: { quantityRequired } } },
        },
      });
    }
  }

  beforeEach(() => vi.mocked(revalidateTag).mockClear());
  afterEach(() => vi.restoreAllMocks());

  it("updateFabric works the needs of a project it takes off, though it joined after the look", async () => {
    betweenLookAndWrite(() => goesOn("spare", ["castle"]));

    assertSuccess(await updateFabric("spare", onProject("spare", null)));

    expect(await state()).toEqual(UNTOUCHED);
    expect(revalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("updateFabric works the needs of a project that joined after the look at a new count", async () => {
    betweenLookAndWrite(() => goesOn("spare", ["castle"]));

    assertSuccess(await updateFabric("spare", pieceData("spare", 14)));

    expect(await state()).toEqual({ ...UNTOUCHED, castle: "spare 13" });
  });

  it("updateFabric refuses to take off two that joined after the look, and changes nothing", async () => {
    await project("guitar", null);
    await project("skull", null);
    betweenLookAndWrite(() => goesOn("spare", ["guitar", "skull"]));

    const result = await updateFabric("spare", onProject("renamed", "castle"));

    assertFailure(result);
    expect(result.error).toBe(ON_SEVERAL);
    expect(await state()).toEqual({ ...UNTOUCHED, guitar: "spare 10", skull: "spare 10" });
  });

  it("deleteFabric works the needs of a project that joined after the look", async () => {
    betweenLookAndWrite(() => goesOn("spare", ["castle"]));

    assertSuccess(await deleteFabric("spare"));

    expect(await state()).toEqual(UNTOUCHED);
    expect(revalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("updateFabric and deleteFabric refuse a piece another user's project joined after the look", async () => {
    await project("stranger-two", null, "user-2");
    betweenLookAndWrite(() => goesOn("spare", ["stranger-two"]));
    const saved = await updateFabric("spare", onProject("renamed", "castle", 14));
    assertFailure(saved);
    expect(saved.error).toBe("Fabric not found");

    await database.prisma.project.update({
      where: { id: "stranger-two" },
      data: { fabricId: null },
    });
    betweenLookAndWrite(() => goesOn("spare", ["stranger-two"]));
    const deleted = await deleteFabric("spare");
    assertFailure(deleted);
    expect(deleted.error).toBe("Fabric not found");

    expect(await state()).toEqual({ ...UNTOUCHED, "stranger-two": "spare 10" });
  });

  it("assignFabricToProject works the needs again when the project changed piece after the look", async () => {
    await database.prisma.fabric.update({ where: { id: "spare" }, data: { count: 14 } });
    betweenLookAndWrite(() => goesOn("spare", ["sampler"], 13));

    assertSuccess(await assignFabricToProject("aida", "sampler"));

    expect(await state()).toEqual(UNTOUCHED);
  });
});

describe("createChart", () => {
  it("puts a new project on a spare piece", async () => {
    assertSuccess(await createChart(chartForm("new", "spare")));
    expect(await state()).toEqual({ ...UNTOUCHED, new: "spare" });
  });

  it("refuses a piece on another project, and adds no chart", async () => {
    const result = await createChart(chartForm("new", "aida"));

    assertFailure(result);
    expect(result.error).toBe(ON_ANOTHER);
    expect(await state()).toEqual(UNTOUCHED);
  });

  it("refuses another user's piece", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    assertFailure(await createChart(chartForm("new", "theirs")));
    expect(await state()).toEqual(UNTOUCHED);
    consoleError.mockRestore();
  });
});

describe("updateChart", () => {
  it("replaces the project's own piece with a spare one, which goes back to the stash", async () => {
    assertSuccess(await updateChart("sampler-chart", chartForm("sampler", "spare")));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "spare 10" });
    expect((await getUnassignedFabrics()).map(({ id }) => id)).toEqual(["aida"]);
  });

  it("refuses a piece on another project, and keeps the project's own", async () => {
    const result = await updateChart("sampler-chart", chartForm("sampler", "linen"));

    assertFailure(result);
    expect(result.error).toBe(ON_ANOTHER);
    expect(await state()).toEqual(UNTOUCHED);
  });

  it("accepts the piece a project it shares with is on, which stays on it", async () => {
    await database.prisma.projectGroup.create({
      data: { id: "pair", userId: "user-1", name: "Pair" },
    });
    await database.prisma.project.updateMany({
      where: { chart: { name: { in: ["sampler", "garden"] } } },
      data: { groupId: "pair", groupJoinedAt: new Date(1_000) },
    });

    assertSuccess(await updateChart("sampler-chart", chartForm("sampler", "linen")));

    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "linen 10" });
  });

  it("keeps the piece when the form leaves fabric out, and takes it off when it says none", async () => {
    assertSuccess(await updateChart("sampler-chart", chartForm("sampler", undefined)));
    expect(await state()).toEqual(UNTOUCHED);

    assertSuccess(await updateChart("sampler-chart", chartForm("sampler", null)));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "none 13" });
  });

  it("refuses another user's piece and another user's chart", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    assertFailure(await updateChart("sampler-chart", chartForm("sampler", "theirs")));
    assertFailure(await updateChart("stranger-chart", chartForm("stranger", "spare")));
    expect(await state()).toEqual(UNTOUCHED);
    consoleError.mockRestore();
  });
});

describe("assignFabricToProject", () => {
  it("replaces the project's own piece with a spare one", async () => {
    assertSuccess(await assignFabricToProject("spare", "sampler"));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "spare 10" });
  });

  it("refuses a piece on another project, and keeps the project's own", async () => {
    const result = await assignFabricToProject("linen", "sampler");

    assertFailure(result);
    expect(result.error).toBe(ON_ANOTHER);
    expect(await state()).toEqual(UNTOUCHED);
  });

  it("refuses another user's piece, another user's project and a piece that is gone", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    assertFailure(await assignFabricToProject("theirs", "castle"));
    assertFailure(await assignFabricToProject("spare", "stranger"));
    assertFailure(await assignFabricToProject("gone", "sampler"));
    expect(await state()).toEqual(UNTOUCHED);
    consoleError.mockRestore();
  });
});

describe("unassignFabricFromProject", () => {
  it("takes the piece off, and refuses another user's project", async () => {
    assertSuccess(await unassignFabricFromProject("sampler"));
    assertFailure(await unassignFabricFromProject("stranger"));
    expect(await state()).toEqual({ ...UNTOUCHED, sampler: "none 13" });
  });
});

describe("the readers", () => {
  const ids = (rows: { id: string }[]) => rows.map(({ id }) => id).sort();

  it("lists her pieces and the spare ones, each with its project, and never another user's", async () => {
    const fabrics = await getFabrics();

    expect(fabrics.map(({ id, linkedProjects }) => [id, ids(linkedProjects)])).toEqual([
      ["aida", ["sampler"]],
      ["linen", ["garden"]],
      ["spare", []],
    ]);
    expect(fabrics[0].linkedProjects[0].chart.name).toBe("sampler");
  });

  it("opens her piece with its project's chart, and not another user's piece", async () => {
    expect(await getFabric("aida")).toMatchObject({
      linkedProjects: [{ id: "sampler", chart: { id: "sampler-chart", stitchesWide: 100 } }],
    });
    expect(await getFabric("spare")).toMatchObject({ linkedProjects: [] });
    expect(await getFabric("theirs")).toBeNull();
  });

  it("offers the spare pieces and the project's own, and never another user's", async () => {
    expect(ids(await getUnassignedFabrics())).toEqual(["spare"]);
    expect(ids(await getUnassignedFabrics("sampler"))).toEqual(["aida", "spare"]);
    expect(ids(await getUnassignedFabrics("stranger"))).toEqual(["spare"]);
  });

  it("matches charts against spare pieces only, and lists no other user's fabric by place", async () => {
    const rows = await getFabricRequirements();
    expect(ids(rows.flatMap((row) => row.matchingFabrics))).toEqual(["spare", "spare", "spare"]);

    const items = (await getStorageGroups()).flatMap((group) => group.items);
    expect(ids(items.filter(({ type }) => type === "fabric"))).toEqual(["aida", "linen", "spare"]);
  });
});
