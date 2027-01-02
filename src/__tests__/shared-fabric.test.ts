import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess, DMC_LINE, unvalidatedPayload } from "@/__tests__/mocks";
import type { SharesWith } from "@/lib/validations/shared-projects";

/**
 * Putting shared projects on a piece of fabric from their own page, and taking them off it, on the
 * real database: which piece each is on, and the thread each then needs, are all in the rows.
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
const { getFabricForSharedProjects, saveSharedFabric } =
  await import("@/lib/actions/shared-fabric-actions");
const { assignFabricToProject, getFabricRequirements } =
  await import("@/lib/actions/pattern-dive-actions");
const { createChart, createChartWithSupplies } = await import("@/lib/actions/chart-actions");
const { getSharedProjects, getSharedProjectsToJoin } =
  await import("@/lib/queries/shared-projects");

const ON_ANOTHER = "Fabric is already assigned to another project";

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

/**
 * Hers: `skull`, `marigolds` and `guitar` share as the Trio, `guitar` on `linen`; `castle` shares
 * with nobody, on `aida`; `spare` and `evenweave` are in the stash.
 */
beforeEach(async () => {
  await database.reset();
  await database.prisma.fabric.deleteMany();
  for (const id of ["spare", "evenweave", "linen", "aida", "theirs"]) await piece(id);
  await database.prisma.projectGroup.createMany({
    data: [
      { id: "trio", userId: "user-1", name: "Trio" },
      { id: "their-group", userId: "user-2", name: "Theirs" },
    ],
  });
  await project("skull", null, { joins: "trio", order: 1 });
  await project("marigolds", null, { joins: "trio", order: 2 });
  await project("guitar", "linen", { joins: "trio", order: 3 });
  await project("castle", "aida");
  await project("stranger", "theirs", { userId: "user-2", joins: "their-group" });
  vi.mocked(revalidateTag).mockClear();
});

afterAll(() => database?.close(), 60_000);

function piece(id: string) {
  return database.prisma.fabric.create({
    data: {
      id,
      name: id,
      brandId,
      count: 18,
      type: "Aida",
      colorFamily: "White",
      colorType: "White",
      shortestEdgeInches: 18,
      longestEdgeInches: 27,
    },
  });
}

/** A project whose saved need is the figure for the piece it is on. */
function project(
  id: string,
  fabricId: string | null,
  { userId = "user-1", joins = null as string | null, order = 1 } = {},
) {
  return database.prisma.chart.create({
    data: {
      id: `${id}-chart`,
      name: id,
      project: {
        create: {
          id,
          userId,
          fabricId,
          groupId: joins,
          groupJoinedAt: joins && new Date(1_000 * order),
          projectThreads: {
            create: { threadId, stitchCount: 20_000, quantityRequired: fabricId ? 10 : 13 },
          },
        },
      },
    },
  });
}

/** Each project with the name of its piece and the skeins it needs, as `aida 10`. */
async function state() {
  const projects = await database.prisma.project.findMany({
    include: { fabric: true, projectThreads: true },
  });
  return Object.fromEntries(
    projects.map(({ id, fabric, projectThreads }) => [
      id,
      [fabric?.name ?? "none", ...projectThreads.map((line) => line.quantityRequired)].join(" "),
    ]),
  );
}

const UNTOUCHED = {
  skull: "none 13",
  marigolds: "none 13",
  guitar: "linen 10",
  castle: "aida 10",
  stranger: "theirs 10",
};

const save = (fabricId: string, putOn: string[], takeOff: string[] = [], from = fabricId) =>
  saveSharedFabric("trio", { fabricId, putOn, takeOff: { fabricId: from, projectIds: takeOff } });

async function refused(result: Awaited<ReturnType<typeof saveSharedFabric>>, error: string) {
  assertFailure(result);
  expect(result.error).toBe(error);
  expect(await state()).toEqual(UNTOUCHED);
  expect(revalidateTag).not.toHaveBeenCalled();
}

describe("saveSharedFabric", () => {
  it("puts one piece under all three, takes each off any it had, and works all their needs again", async () => {
    await database.prisma.fabric.update({ where: { id: "spare" }, data: { count: 14 } });

    assertSuccess(await save("evenweave", ["skull", "marigolds", "guitar"]));
    expect(await state()).toEqual({
      ...UNTOUCHED,
      skull: "evenweave 10",
      marigolds: "evenweave 10",
      guitar: "evenweave 10",
    });

    assertSuccess(await save("spare", ["skull", "marigolds", "guitar"]));
    expect(await state()).toEqual({
      ...UNTOUCHED,
      skull: "spare 13",
      marigolds: "spare 13",
      guitar: "spare 13",
    });
  });

  it("links the two picked and leaves the third as it was", async () => {
    assertSuccess(await save("spare", ["skull", "marigolds"]));
    expect(await state()).toEqual({ ...UNTOUCHED, skull: "spare 10", marigolds: "spare 10" });
  });

  it("takes one project off the piece and leaves the others on it", async () => {
    await save("spare", ["skull", "marigolds", "guitar"]);

    assertSuccess(await save("spare", ["skull", "guitar"], ["marigolds"]));
    expect(await state()).toEqual({ ...UNTOUCHED, skull: "spare 10", guitar: "spare 10" });
  });

  it("takes every project off when none is left ticked", async () => {
    assertSuccess(await save("linen", [], ["guitar"]));
    expect(await state()).toEqual({ ...UNTOUCHED, guitar: "none 13" });
  });

  it("moves those ticked to another piece while the one unticked comes off the old", async () => {
    await save("spare", ["skull", "marigolds"]);

    assertSuccess(await save("evenweave", ["skull"], ["marigolds"], "spare"));
    expect(await state()).toEqual({ ...UNTOUCHED, skull: "evenweave 10" });
  });

  it("leaves a project alone that has since gone to another piece than the one it is taken off", async () => {
    assertSuccess(await save("spare", ["skull"], ["guitar"]));
    expect(await state()).toEqual({ ...UNTOUCHED, skull: "spare 10" });
  });

  it("accepts a piece another of the shared projects is on", async () => {
    assertSuccess(await save("linen", ["skull"]));
    expect(await state()).toEqual({ ...UNTOUCHED, skull: "linen 10" });
  });

  it("keeps a project on the piece that has left the shared projects", async () => {
    await save("spare", ["skull", "marigolds", "guitar"]);
    await database.prisma.project.update({
      where: { id: "guitar" },
      data: { groupId: null, groupJoinedAt: null },
    });

    assertSuccess(await save("spare", ["skull"], ["marigolds"]));
    expect(await state()).toEqual({ ...UNTOUCHED, skull: "spare 10", guitar: "spare 10" });
  });

  it("refuses a piece only a project outside them is on, in the words used everywhere", async () => {
    await refused(await save("aida", ["skull"]), ON_ANOTHER);
  });

  it("refuses to put on or take off a project outside them, hers or not", async () => {
    await refused(await save("spare", ["skull", "castle"]), "Project not found");
    await refused(await save("spare", ["skull", "stranger"]), "Project not found");
    await refused(await save("aida", ["skull"], ["castle"]), "Project not found");
  });

  it("refuses another user's piece, another user's shared projects, and ones that are gone", async () => {
    await refused(await save("theirs", ["skull"]), "Fabric not found");
    await refused(await save("gone", ["skull"]), "Fabric not found");
    const input = { fabricId: "theirs", putOn: ["stranger"] };
    await refused(await saveSharedFabric("their-group", input), "Shared projects not found");
    await refused(await saveSharedFabric("gone", input), "Shared projects not found");
  });

  it("refuses a request with no piece or no project in it", async () => {
    await refused(
      await saveSharedFabric("trio", unvalidatedPayload({ fabricId: null, putOn: ["skull"] })),
      "Pick a piece of fabric",
    );
    await refused(await save("spare", []), "Pick at least one project");
  });

  it("saveSharedFabric calls revalidateTag('stats') after a save", async () => {
    assertSuccess(await save("spare", ["skull"]));
    expect(revalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
  });
});

describe("a project outside the shared projects", () => {
  it("is still refused their piece", async () => {
    await save("spare", ["skull", "marigolds"]);
    const before = await state();

    const result = await assignFabricToProject("spare", "castle");

    assertFailure(result);
    expect(result.error).toBe(ON_ANOTHER);
    expect(await state()).toEqual(before);
  });
});

describe("a shared project given the piece another of them is on", () => {
  it("joins it, leaves the other on it, and has its needs worked again", async () => {
    assertSuccess(await assignFabricToProject("linen", "skull"));

    expect(await state()).toEqual({ ...UNTOUCHED, skull: "linen 10" });
    expect(revalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("is still refused a piece that only a project outside them is on", async () => {
    const result = await assignFabricToProject("aida", "skull");

    assertFailure(result);
    expect(result.error).toBe(ON_ANOTHER);
    expect(await state()).toEqual(UNTOUCHED);
  });

  it("is refused the piece of one that has stopped sharing", async () => {
    await database.prisma.project.update({
      where: { id: "guitar" },
      data: { groupId: null, groupJoinedAt: null },
    });

    const result = await assignFabricToProject("linen", "skull");

    assertFailure(result);
    expect(result.error).toBe(ON_ANOTHER);
    expect(await state()).toEqual(UNTOUCHED);
  });

  it("is refused a piece another user's project is on too", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    await database.prisma.project.update({
      where: { id: "stranger" },
      data: { fabricId: "linen" },
    });
    const before = await state();

    assertFailure(await assignFabricToProject("linen", "skull"));

    expect(await state()).toEqual(before);
    consoleError.mockRestore();
  });
});

describe("a chart added with a piece of fabric picked", () => {
  const joining = (fabricId: string, sharesWith: SharesWith = { kind: "existing", id: "trio" }) =>
    createChart({
      chart: { name: "new", stitchesWide: 10, stitchesHigh: 10 },
      project: { fabricId },
      sharesWith,
    });
  const onPiece = async (id: string) =>
    (
      await database.prisma.project.findMany({
        where: { fabricId: id },
        select: { chart: { select: { name: true } } },
      })
    )
      .map(({ chart }) => chart.name)
      .sort();

  it("joins the piece one of its shared projects is on", async () => {
    assertSuccess(await joining("linen"));

    expect(await onPiece("linen")).toEqual(["guitar", "new"]);
  });

  it("joins it with supplies too", async () => {
    assertSuccess(
      await createChartWithSupplies(
        {
          chart: { name: "new", stitchesWide: 10, stitchesHigh: 10 },
          project: { fabricId: "linen" },
          sharesWith: { kind: "existing", id: "trio" },
        },
        { threads: [] },
      ),
    );

    expect(await onPiece("linen")).toEqual(["guitar", "new"]);
  });

  it("takes a spare piece, sharing or not", async () => {
    assertSuccess(await joining("spare"));
    assertSuccess(await joining("evenweave", null));

    expect(await onPiece("spare")).toEqual(["new"]);
    expect(await onPiece("evenweave")).toEqual(["new"]);
  });

  it.each<[string, string, SharesWith]>([
    ["a piece only a project outside them is on", "aida", { kind: "existing", id: "trio" }],
    ["a shared piece when it is on its own", "linen", null],
    ["a shared piece when it starts new shared projects", "linen", { kind: "new", name: "Pair" }],
  ])("is refused %s, and no chart is saved", async (_which, fabricId, sharesWith) => {
    const result = await joining(fabricId, sharesWith);

    assertFailure(result);
    expect(result.error).toBe(ON_ANOTHER);
    expect(await state()).toEqual(UNTOUCHED);
    expect(await database.prisma.projectGroup.count()).toBe(2);
    expect(await database.prisma.chart.count({ where: { name: "new" } })).toBe(0);
  });
});

describe("the pieces a picker is given for shared projects", () => {
  const toJoin = async () =>
    (await getSharedProjectsToJoin("user-1")).map(({ id, pieces }) => [
      id,
      pieces.map(({ name, projects }) => [name, ...projects.map((each) => each.name)]),
    ]);

  it("are those they are on, each once, in the order they joined", async () => {
    await save("linen", ["marigolds"]);
    await save("spare", ["skull"]);

    expect(await toJoin()).toEqual([
      [
        "trio",
        [
          ["spare", "skull"],
          ["linen", "marigolds", "guitar"],
        ],
      ],
    ]);
  });

  it("leave out one another user's project is on", async () => {
    await database.prisma.project.update({
      where: { id: "stranger" },
      data: { fabricId: "linen" },
    });

    expect(await toJoin()).toEqual([["trio", []]]);
    const shared = await getSharedProjects("user-1", "trio");
    expect(shared?.projects.map(({ fabric }) => fabric)).toEqual([null, null, null]);
  });
});

describe("getFabricRequirements", () => {
  /** Each project's row: the shared pieces it is offered, each with who is on it, and its spare ones. */
  async function offers() {
    await database.prisma.chart.updateMany({ data: { stitchesWide: 90, stitchesHigh: 72 } });
    const rows = await getFabricRequirements();
    return Object.fromEntries(
      rows.map((row) => [
        row.chartName,
        {
          shared: row.sharedPieces.map(({ name, projects }) => [
            name,
            ...projects.map((each) => each.name),
          ]),
          fits: row.matchingFabrics.map(({ name }) => name).sort(),
          isOnSharedPiece: row.isOnSharedPiece,
        },
      ]),
    );
  }
  const SPARES = ["evenweave", "spare"];

  it("offers a shared project the piece another of them is on, and nobody else", async () => {
    expect(await offers()).toEqual({
      skull: { shared: [["linen", "guitar"]], fits: SPARES, isOnSharedPiece: false },
      marigolds: { shared: [["linen", "guitar"]], fits: SPARES, isOnSharedPiece: false },
      guitar: { shared: [], fits: SPARES, isOnSharedPiece: false },
      castle: { shared: [], fits: SPARES, isOnSharedPiece: false },
    });
  });

  it("offers each piece they are on once, in the order they joined, but never a project's own", async () => {
    await save("linen", ["marigolds", "guitar"]);
    await save("spare", ["skull"]);

    expect(await offers()).toMatchObject({
      skull: { shared: [["linen", "marigolds", "guitar"]], isOnSharedPiece: false },
      marigolds: { shared: [["spare", "skull"]], isOnSharedPiece: true },
      guitar: { shared: [["spare", "skull"]], isOnSharedPiece: true },
    });

    await save("evenweave", ["marigolds"]);
    await database.prisma.project.update({ where: { id: "guitar" }, data: { fabricId: null } });

    expect((await offers()).guitar.shared).toEqual([
      ["spare", "skull"],
      ["evenweave", "marigolds"],
    ]);
  });

  it("still reads as a shared piece for one that has stopped sharing but is on it", async () => {
    await save("linen", ["skull"]);
    await database.prisma.project.update({
      where: { id: "guitar" },
      data: { groupId: null, groupJoinedAt: null },
    });

    expect((await offers()).guitar).toEqual({ shared: [], fits: SPARES, isOnSharedPiece: true });
  });

  it("offers no piece another user's project is on", async () => {
    await database.prisma.project.update({
      where: { id: "stranger" },
      data: { fabricId: "linen" },
    });

    expect((await offers()).skull.shared).toEqual([]);
  });
});

describe("getFabricForSharedProjects", () => {
  it("offers the pieces these projects are on first, then the spare ones, and nobody else's", async () => {
    await save("spare", ["skull", "marigolds"]);

    const result = await getFabricForSharedProjects("trio");

    assertSuccess(result);
    expect(result.pieces.map(({ name, projects }) => [name, projects.map((p) => p.name)])).toEqual([
      ["linen", ["guitar"]],
      ["spare", ["skull", "marigolds"]],
      ["evenweave", []],
    ]);
    expect(result.fabricBrands).toMatchObject([{ id: brandId, name: "Zweigart" }]);
  });

  it("refuses another user's shared projects", async () => {
    const result = await getFabricForSharedProjects("their-group");
    assertFailure(result);
    expect(result.error).toBe("Shared projects not found");
  });
});

describe("getSharedProjects", () => {
  it("gives each project its piece, with everyone on it, one that has left included", async () => {
    await save("spare", ["skull", "guitar"]);
    await database.prisma.project.update({
      where: { id: "skull" },
      data: { overCount: 2, chart: { update: { stitchesWide: 64, stitchesHigh: 50 } } },
    });
    await database.prisma.project.update({
      where: { id: "guitar" },
      data: { groupId: null, groupJoinedAt: null },
    });

    const shared = await getSharedProjects("user-1", "trio");

    expect(shared?.projects.map(({ name, fabric }) => [name, fabric])).toEqual([
      [
        "skull",
        {
          id: "spare",
          name: "spare",
          brand: "Zweigart",
          count: 18,
          type: "Aida",
          shortestEdgeInches: 18,
          longestEdgeInches: 27,
          projects: [
            { id: "skull", name: "skull", stitchesWide: 64, stitchesHigh: 50, overCount: 2 },
            { id: "guitar", name: "guitar", stitchesWide: 0, stitchesHigh: 0, overCount: 1 },
          ],
        },
      ],
      ["marigolds", null],
    ]);
  });
});
