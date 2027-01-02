import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { DEFAULT_CALC_PARAMS } from "@/components/features/supply-table/types";
import { assertFailure, assertSuccess, DMC_LINE, unvalidatedPayload } from "@/__tests__/mocks";
import {
  addOneOfEachSupply,
  sharedSupplyFixtures,
  type Kind,
} from "@/__tests__/shared-supply-fixtures";

/**
 * The one supply list shared projects have, on the real database: where a have she types is kept,
 * what limits it, and how long a need she types lasts, are all in the rows.
 */

let database: StatsDatabase;
const KINDS: Kind[] = ["thread", "bead", "specialty"];
const { supplyIds, addLine, project, sharing, haves } = sharedSupplyFixtures(() => database);

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));
vi.mock("@/lib/db", () => ({
  get prisma() {
    return database.prisma;
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const { addSharedSupply, backToWorkedOut, removeSharedSupply, saveSharedHave, saveSharedNeed } =
  await import("@/lib/actions/shared-supply-actions");
const { addToSharedProjects, stopSharing, takeOutOfSharedProjects } =
  await import("@/lib/actions/shared-project-actions");
const { deleteChart } = await import("@/lib/actions/chart-actions");
const { updateSupplyAcquired } = await import("@/lib/actions/shopping-cart-actions");
const {
  addBeadToProject,
  addSpecialtyToProject,
  addThreadToProject,
  removeProjectBead,
  removeProjectSpecialty,
  removeProjectThread,
  updateProjectSupplyQuantity,
} = await import("@/lib/actions/supply-actions");
const { SharedSuppliesAdapter } =
  await import("@/components/features/shared-projects/shared-supplies-adapter");
const { getSharedSupplyList } = await import("@/lib/queries/shared-supply-list");
const { revalidateTag } = await import("next/cache");

beforeAll(async () => {
  database = await startStatsDatabase();
  Object.assign(supplyIds, await addOneOfEachSupply(database));
}, 60_000);

beforeEach(async () => {
  await database.reset();
  vi.mocked(revalidateTag).mockClear();
});

afterAll(() => database?.close(), 60_000);

const ones = [{}, {}, {}];

/** The one supply on the shared list. */
async function row(sharedProjectsId: string) {
  const list = await getSharedSupplyList("user-1", sharedProjectsId);
  expect(list).toHaveLength(1);
  return list[0];
}

async function typedNeeds() {
  const { prisma } = database;
  const counts = await Promise.all([
    prisma.projectGroupThread.count(),
    prisma.projectGroupBead.count(),
    prisma.projectGroupSpecialty.count(),
  ]);
  return counts.reduce((sum, count) => sum + count, 0);
}

describe("saveSharedHave", () => {
  it.each(KINDS)("shares a %s's have out, works back, and holds it to the need", async (kind) => {
    const { id, supply } = await sharing(kind, ones);

    assertSuccess(await saveSharedHave(id, { ...supply, have: 2 }));
    expect(await haves(kind)).toEqual([1, 1, 0]);

    expect(await saveSharedHave(id, { ...supply, have: 5 })).toEqual({ success: true, have: 3 });
    expect(await haves(kind)).toEqual([1, 1, 1]);

    assertSuccess(await saveSharedHave(id, { ...supply, have: 2 }));
    expect(await haves(kind)).toEqual([1, 1, 0]);
    expect(await row(id)).toMatchObject({ need: 3, have: 2 });
  });

  it("holds it to the need she typed for them all, past each project's own", async () => {
    const { id, supply } = await sharing("thread", ones);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 5, against: 3 }));

    expect(await saveSharedHave(id, { ...supply, have: 9 })).toEqual({ success: true, have: 5 });
    expect(await haves("thread")).toEqual([3, 1, 1]);
  });

  it("goes to the ticked lines only, and comes off the unticked one last", async () => {
    const { id, supply } = await sharing("thread", [{ notInUse: true }, {}, {}]);

    assertSuccess(await saveSharedHave(id, { ...supply, have: 2 }));
    expect(await haves("thread")).toEqual([0, 1, 1]);

    await database.prisma.projectThread.updateMany({ data: { quantityAcquired: 1 } });
    assertSuccess(await saveSharedHave(id, { ...supply, have: 1 }));
    expect(await haves("thread")).toEqual([1, 0, 0]);
  });

  it("has no limit while a need is unknown", async () => {
    const { id, supply } = await sharing("thread", [{ need: null }, {}]);

    expect(await saveSharedHave(id, { ...supply, have: 9 })).toEqual({ success: true, have: 9 });
    expect(await haves("thread")).toEqual([8, 1]);
  });

  it("keeps a have whole with every line unticked", async () => {
    const { id, supply } = await sharing("thread", [{ notInUse: true }, { notInUse: true }]);

    expect(await saveSharedHave(id, { ...supply, have: 5 })).toEqual({ success: true, have: 5 });
    expect(await row(id)).toMatchObject({ need: 0, have: 5, usedBy: "Not in any project" });
  });

  it("refuses another user's, a supply not on the list, and a number that is not one", async () => {
    const theirs = await sharing("thread", ones, "user-2");
    const mine = await sharing("bead", ones);

    assertFailure(await saveSharedHave(theirs.id, { ...theirs.supply, have: 1 }));
    assertFailure(await saveSharedHave(mine.id, { ...theirs.supply, have: 1 }));
    expect(await saveSharedHave(mine.id, { ...mine.supply, have: -1 })).toEqual({
      success: false,
      error: "Have can't be below zero.",
    });
    assertFailure(await saveSharedHave(mine.id, unvalidatedPayload({ kind: "fabric" })));
    expect([...(await haves("thread")), ...(await haves("bead"))]).toEqual([0, 0, 0, 0, 0, 0]);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("saveSharedHave calls revalidateTag('stats')", async () => {
    const { id, supply } = await sharing("thread", ones);
    assertSuccess(await saveSharedHave(id, { ...supply, have: 1 }));
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });
});

describe("a have typed on one project's own line", () => {
  it.each(KINDS)("keeps a leftover %s, and is held to what the others leave", async (kind) => {
    const { projects } = await sharing(kind, [{ have: 2 }, {}, {}]);
    const [first, second] = projects;

    // On the shopping list, then on the Supplies tab: each line needs 1, and 3 are needed in all
    assertSuccess(await updateSupplyAcquired(kind, first.lineId, 2));
    expect(await haves(kind)).toEqual([2, 0, 0]);
    expect(await updateSupplyAcquired(kind, second.lineId, 4)).toEqual({ success: true, have: 1 });
    expect(await haves(kind)).toEqual([2, 1, 0]);
    expect(await updateProjectSupplyQuantity(first.lineId, kind, { quantityAcquired: 9 })).toEqual({
      success: true,
      have: 2,
    });
    expect(await haves(kind)).toEqual([2, 1, 0]);
  });

  it.each(KINDS)("can hold every %s the projects need, on the shopping list", async (kind) => {
    const { projects } = await sharing(kind, ones);

    expect(await updateSupplyAcquired(kind, projects[0].lineId, 3)).toEqual({
      success: true,
      have: 3,
    });
    expect(await haves(kind)).toEqual([3, 0, 0]);
  });

  it.each(KINDS)(
    "puts a %s on the ticked line, from a page read before the untick",
    async (kind) => {
      const { projects } = await sharing(kind, [{}, { notInUse: true }]);
      const skull = projects[1];

      expect(await updateSupplyAcquired(kind, skull.lineId, 4)).toEqual({ success: true, have: 1 });
      expect(await haves(kind)).toEqual([1, 0]);
    },
  );

  it("draws the unticked line down last, from the same page", async () => {
    const { projects } = await sharing("thread", [{ have: 1 }, { have: 2, notInUse: true }]);

    assertSuccess(
      await updateProjectSupplyQuantity(projects[1].lineId, "thread", { quantityAcquired: 1 }),
    );
    expect(await haves("thread")).toEqual([0, 2]);
  });

  it("stays on the line it was typed on with none ticked", async () => {
    const { projects } = await sharing("thread", [{ notInUse: true }, { notInUse: true }]);

    expect(await updateSupplyAcquired("thread", projects[1].lineId, 4)).toEqual({
      success: true,
      have: 4,
    });
    expect(await haves("thread")).toEqual([0, 4]);
  });

  it("updateSupplyAcquired calls revalidateTag('stats') for a shared line", async () => {
    const { projects } = await sharing("thread", ones);
    assertSuccess(await updateSupplyAcquired("thread", projects[0].lineId, 1));
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("follows a need saved with it", async () => {
    const { projects } = await sharing("thread", [{}, {}]);

    assertSuccess(
      await updateProjectSupplyQuantity(projects[0].lineId, "thread", {
        quantityRequired: 4,
        quantityAcquired: 4,
      }),
    );
    expect(await haves("thread")).toEqual([4, 0]);
  });

  it("has no limit while another project's need is unknown", async () => {
    const { projects } = await sharing("thread", [{}, { need: null }]);

    assertSuccess(await updateSupplyAcquired("thread", projects[0].lineId, 6));
    expect(await haves("thread")).toEqual([6, 0]);
  });
});

describe("a shared project's own Supplies tab", () => {
  const refreshed = vi.fn();

  /** The tab as one of the projects opens it, on its line for the supply */
  async function tabOf(sharedProjectsId: string, lineId: string, listedOn = sharedProjectsId) {
    const line = await database.prisma.projectThread.findUniqueOrThrow({ where: { id: lineId } });
    const adapter = new SharedSuppliesAdapter(line.projectId, refreshed, sharedProjectsId);
    adapter.setCalcParams(DEFAULT_CALC_PARAMS);
    adapter.setRows([
      {
        id: lineId,
        supplyId: supplyIds.thread,
        type: "THREAD",
        code: "310",
        name: "Black",
        brandName: "DMC",
        lineName: null,
        hexColor: null,
        stitchCount: line.stitchCount,
        need: line.quantityRequired,
        have: line.quantityAcquired,
        isNeedOverridden: line.isNeedOverridden,
        line: DMC_LINE,
        shared: await row(listedOn),
      },
    ]);
    return adapter;
  }

  it("saves a have past its own need, for the shared page and every other tab", async () => {
    const { id, projects } = await sharing("thread", ones);
    const tab = await tabOf(id, projects[1].lineId);

    expect(await tab.updateQuantity("THREAD", projects[1].lineId, "have", 3)).toEqual({
      success: true,
      have: 3,
    });
    expect(await haves("thread")).toEqual([1, 1, 1]);
    expect(await row(id)).toMatchObject({ have: 3 });
  });

  it("moves the shared need when a stitch count changes, before rounding up", async () => {
    const { id, projects } = await sharing("thread", ones);
    await database.prisma.projectThread.updateMany({
      data: { stitchCount: 500, quantityRequired: 1, isNeedOverridden: false },
    });
    // 0.314 of a skein each, 0.942 together
    expect(await row(id)).toMatchObject({ need: 1 });

    // 900 is 0.565, so 1.193 together
    const tab = await tabOf(id, projects[2].lineId);
    assertSuccess(await tab.updateQuantity("THREAD", projects[2].lineId, "stitchCount", 900));
    expect(await row(id)).toMatchObject({ need: 2 });
  });

  it("answers a need with the one that counts, where more is worked out by now", async () => {
    const { id, projects } = await sharing("thread", ones);
    const tab = await tabOf(id, projects[0].lineId);
    // Her screen shows 3; another window has since taken it to 7
    await database.prisma.projectThread.update({
      where: { id: projects[2].lineId },
      data: { quantityRequired: 5 },
    });

    expect(await tab.updateQuantity("THREAD", projects[0].lineId, "need", 4)).toMatchObject({
      success: true,
      need: 7,
    });
    expect(await row(id)).toMatchObject({ typed: 4, need: 7, mustChoose: true });
  });

  it.each(KINDS)("leaves a removed %s's skeins with a project that still uses it", async (kind) => {
    const { id, projects } = await sharing(kind, [{ have: 1 }, { notInUse: true }, { have: 1 }]);
    const remove = {
      thread: removeProjectThread,
      bead: removeProjectBead,
      specialty: removeProjectSpecialty,
    }[kind];

    assertSuccess(await remove(projects[0].lineId));
    expect(await haves(kind)).toEqual([0, 2]);
    expect(await row(id)).toMatchObject({ need: 1, have: 2 });

    // Then to the one that lists it unticked, and with the last line they go
    assertSuccess(await remove(projects[2].lineId));
    expect(await haves(kind)).toEqual([2]);
    assertSuccess(await remove(projects[1].lineId));
    expect(await getSharedSupplyList("user-1", id)).toEqual([]);
  });

  it.each([
    ["taken out", (id: string, projectId: string) => takeOutOfSharedProjects(id, projectId)],
    ["let go as sharing stopped", (id: string) => stopSharing(id)],
  ])("refuses what is typed there once the project is %s", async (_, leave) => {
    const { id, projects } = await sharing("thread", [{ have: 1 }, { have: 1 }, {}]);
    const { lineId, id: projectId } = projects[0];
    const tab = await tabOf(id, lineId);
    assertSuccess(await saveSharedNeed(id, { ...(await row(id)), need: 5, against: 3 }));
    assertSuccess(await leave(id, projectId));
    const kept = await typedNeeds();
    vi.mocked(revalidateTag).mockClear();
    refreshed.mockClear();

    const refused = {
      success: false,
      error: "The project no longer shares these supplies. Reload the page.",
    };
    const black = { kind: "thread" as const, supplyId: supplyIds.thread };
    expect(await tab.updateQuantity("THREAD", lineId, "have", 3)).toEqual(refused);
    expect(await tab.updateQuantity("THREAD", lineId, "need", 9)).toEqual(refused);
    expect(await tab.backToWorkedOut(lineId)).toEqual(refused);
    expect(await tab.choose([black], false)).toEqual(refused);

    expect(await haves("thread")).toEqual([1, 1, 0]);
    expect(await typedNeeds()).toBe(kept);
    expect(await database.prisma.projectThread.count({ where: { notInUse: true } })).toBe(0);
    expect(refreshed).not.toHaveBeenCalled();
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("refuses another user's shared projects", async () => {
    const theirs = await sharing("thread", ones, "user-2");
    const mine = await sharing("thread", ones);
    const tab = await tabOf(theirs.id, theirs.projects[0].lineId, mine.id);

    assertFailure(await tab.updateQuantity("THREAD", theirs.projects[0].lineId, "have", 1));
    assertFailure(await tab.updateQuantity("THREAD", theirs.projects[0].lineId, "need", 9));
    assertFailure(await tab.backToWorkedOut(theirs.projects[0].lineId));
    assertFailure(await tab.updateQuantity("THREAD", theirs.projects[0].lineId, "stitchCount", 9));
    expect(await haves("thread")).toEqual([0, 0, 0, 0, 0, 0]);
    expect(await typedNeeds()).toBe(0);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });
});

describe("a need she types for them all", () => {
  it.each(KINDS)("is kept for a %s with the figure it was typed against", async (kind) => {
    const { id, supply } = await sharing(kind, ones);

    assertSuccess(await saveSharedNeed(id, { ...supply, need: 5, against: 3 }));
    expect(await row(id)).toMatchObject({ workedOut: 3, typed: 5, need: 5, mustChoose: false });

    assertSuccess(await backToWorkedOut(id, supply));
    expect(await row(id)).toMatchObject({ workedOut: 3, typed: null, need: 3 });
    expect(await typedNeeds()).toBe(0);
  });

  it("asks once a project joins and needs more, names it, and stops when she keeps hers", async () => {
    const { id, supply } = await sharing("thread", ones);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 2, against: 3 }));
    const guitar = await project("Guitar");
    await addLine("thread", guitar.id, { need: 2 });
    assertSuccess(await addToSharedProjects(id, { projectIds: [guitar.id] }));

    expect(await row(id)).toMatchObject({
      workedOut: 5,
      typed: 2,
      need: 5,
      mustChoose: true,
      joinedSince: ["Guitar"],
    });

    assertSuccess(await saveSharedNeed(id, { ...supply, need: 2, against: 5 }));
    expect(await row(id)).toMatchObject({ need: 2, mustChoose: false, joinedSince: [] });
  });

  it("still asks when the need rose after the page she typed it on was read", async () => {
    const { id, supply, projects } = await sharing("thread", ones);
    assertSuccess(
      await updateProjectSupplyQuantity(projects[0].lineId, "thread", { quantityRequired: 5 }),
    );

    assertSuccess(await saveSharedNeed(id, { ...supply, need: 2, against: 3 }));

    expect(await row(id)).toMatchObject({ workedOut: 7, typed: 2, need: 7, mustChoose: true });
  });

  it("asks when a project that left before the page was read again comes back", async () => {
    const { id, supply, projects } = await sharing("thread", [
      { need: 2 },
      { need: 2 },
      { need: 2 },
    ]);
    // Her page still shows the 6 of all three; the two left need 4
    assertSuccess(await takeOutOfSharedProjects(id, projects[2].id));
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 3, against: 6 }));
    expect(await row(id)).toMatchObject({ workedOut: 4, need: 3, mustChoose: false });

    assertSuccess(await addToSharedProjects(id, { projectIds: [projects[2].id] }));

    expect(await row(id)).toMatchObject({
      workedOut: 6,
      typed: 3,
      need: 6,
      mustChoose: true,
      joinedSince: ["c"],
    });
  });

  it("asks once an unknown need is known and higher, whatever an older page showed", async () => {
    const { id, supply, projects } = await sharing("thread", [{ need: 3 }, { need: null }]);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 3, against: 6 }));
    expect(await row(id)).toMatchObject({ workedOut: null, need: 3, mustChoose: false });

    await database.prisma.projectThread.update({
      where: { id: projects[1].lineId },
      data: { quantityRequired: 2 },
    });
    expect(await row(id)).toMatchObject({ workedOut: 5, typed: 3, need: 5, mustChoose: true });
  });

  it("names no project when one already there needs more", async () => {
    const { id, supply, projects } = await sharing("thread", ones);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 2, against: 3 }));
    assertSuccess(
      await updateProjectSupplyQuantity(projects[0].lineId, "thread", { quantityRequired: 4 }),
    );

    expect(await row(id)).toMatchObject({ need: 6, mustChoose: true, joinedSince: [] });
  });

  it("refuses another user's, a supply not on the list, and less than 1", async () => {
    const theirs = await sharing("thread", ones, "user-2");
    const mine = await sharing("bead", ones);

    assertFailure(await saveSharedNeed(theirs.id, { ...theirs.supply, need: 1, against: 3 }));
    assertFailure(await backToWorkedOut(theirs.id, theirs.supply));
    assertFailure(await saveSharedNeed(mine.id, { ...theirs.supply, need: 1, against: 3 }));
    expect(await saveSharedNeed(mine.id, { ...mine.supply, need: 0, against: 3 })).toEqual({
      success: false,
      error: "Need must be at least 1",
    });
    expect(await typedNeeds()).toBe(0);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("saveSharedNeed and backToWorkedOut call revalidateTag('stats')", async () => {
    const { id, supply } = await sharing("thread", ones);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 4, against: 3 }));
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    vi.mocked(revalidateTag).mockClear();
    assertSuccess(await backToWorkedOut(id, supply));
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });
});

describe("what she typed goes with the supply's last line", () => {
  const remove = {
    thread: removeProjectThread,
    bead: removeProjectBead,
    specialty: removeProjectSpecialty,
  };
  const add = {
    thread: (projectId: string) => addThreadToProject({ projectId, threadId: supplyIds.thread }),
    bead: (projectId: string) => addBeadToProject({ projectId, beadId: supplyIds.bead }),
    specialty: (projectId: string) =>
      addSpecialtyToProject({ projectId, specialtyItemId: supplyIds.specialty }),
  };

  it.each(KINDS)("when a %s is removed from the last project listing it", async (kind) => {
    const { id, supply, projects } = await sharing(kind, [{}, {}]);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 7, against: 2 }));

    assertSuccess(await remove[kind](projects[0].lineId));
    expect(await row(id)).toMatchObject({ typed: 7 });
    assertSuccess(await remove[kind](projects[1].lineId));
    expect(await typedNeeds()).toBe(0);

    assertSuccess(await add[kind](projects[0].id));
    expect(await row(id)).toMatchObject({ workedOut: 1, typed: null, need: 1 });
  });

  /** Two projects sharing, of which only the first lists the supply. */
  async function listedByOne() {
    const shared = await sharing("thread", [{}, {}]);
    assertSuccess(await removeProjectThread(shared.projects[1].lineId));
    assertSuccess(await saveSharedNeed(shared.id, { ...shared.supply, need: 7, against: 1 }));
    return shared;
  }

  it("when the last project listing it is taken out", async () => {
    const { id, projects } = await listedByOne();
    assertSuccess(await takeOutOfSharedProjects(id, projects[0].id));
    expect(await typedNeeds()).toBe(0);
  });

  it("when the last project listing it is deleted", async () => {
    const { projects } = await listedByOne();
    assertSuccess(await deleteChart(projects[0].chartId));
    expect(await typedNeeds()).toBe(0);
  });

  it("when sharing stops", async () => {
    const { id } = await listedByOne();
    assertSuccess(await stopSharing(id));
    expect(await typedNeeds()).toBe(0);
  });

  it("and not when every project is unticked for it", async () => {
    const { id, supply } = await sharing("thread", ones);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 7, against: 3 }));
    await database.prisma.projectThread.updateMany({ data: { notInUse: true } });
    expect(await row(id)).toMatchObject({ need: 0, typed: 7 });

    await database.prisma.projectThread.updateMany({ data: { notInUse: false } });
    expect(await row(id)).toMatchObject({ need: 7 });
  });
});

describe("a supply added once for them all", () => {
  it.each(KINDS)("puts a %s in use on every project there, needing 1 each", async (kind) => {
    const { id } = await sharing(kind === "thread" ? "bead" : "thread", ones);
    const supply = { kind, supplyId: supplyIds[kind] };

    assertSuccess(await addSharedSupply(id, supply));

    const added = (await getSharedSupplyList("user-1", id)).find((each) => each.kind === kind);
    expect(added).toMatchObject({ usedBy: "All 3", workedOut: 3, need: 3, have: 0, typed: null });
    expect(await haves(kind)).toEqual([0, 0, 0]);
  });

  it("starts with no stitches and no need of her own on each project", async () => {
    const { id } = await sharing("bead", ones);
    assertSuccess(await addSharedSupply(id, { kind: "thread", supplyId: supplyIds.thread }));

    const lines = await database.prisma.projectThread.findMany();
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).toMatchObject({
        stitchCount: 0,
        quantityRequired: 1,
        isNeedOverridden: false,
        notInUse: false,
      });
    }
  });

  it("leaves projects outside them alone", async () => {
    const { id } = await sharing("bead", ones);
    const alone = await project("alone");
    assertSuccess(await addSharedSupply(id, { kind: "thread", supplyId: supplyIds.thread }));
    expect(await database.prisma.projectThread.count({ where: { projectId: alone.id } })).toBe(0);
  });

  it.each([
    ["ticked", {}],
    ["unticked", { notInUse: true }],
  ])("refuses one a single project already lists, %s, and changes nothing", async (_, line) => {
    const { id, supply, projects } = await sharing("thread", [line]);
    const joining = await project("b");
    assertSuccess(await addToSharedProjects(id, { projectIds: [joining.id] }));
    vi.mocked(revalidateTag).mockClear();

    const result = await addSharedSupply(id, supply);

    assertFailure(result);
    expect(result.error).toBe("That is on the shared list already.");
    const lines = await database.prisma.projectThread.findMany();
    expect(lines.map(({ projectId }) => projectId)).toEqual([projects[0].id]);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("refuses another user's, a supply that does not exist, and a kind that is not one", async () => {
    const theirs = await sharing("bead", ones, "user-2");
    const mine = await sharing("bead", ones);
    const thread = { kind: "thread" as const, supplyId: supplyIds.thread };
    vi.spyOn(console, "error").mockImplementation(() => {});

    assertFailure(await addSharedSupply(theirs.id, thread));
    assertFailure(await addSharedSupply(mine.id, { ...thread, supplyId: "gone" }));
    assertFailure(await addSharedSupply(mine.id, unvalidatedPayload({ ...thread, kind: "wool" })));
    expect(await database.prisma.projectThread.count()).toBe(0);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    vi.mocked(console.error).mockRestore();
  });

  it("addSharedSupply calls revalidateTag('stats')", async () => {
    const { id } = await sharing("bead", ones);
    assertSuccess(await addSharedSupply(id, { kind: "thread", supplyId: supplyIds.thread }));
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });
});

describe("a supply removed from the shared list", () => {
  it.each(KINDS)("takes a %s off every project, unticked ones too, with her need", async (kind) => {
    const { id, supply } = await sharing(kind, [{ have: 1 }, {}, { have: 2, notInUse: true }]);
    assertSuccess(await saveSharedNeed(id, { ...supply, need: 7, against: 2 }));

    assertSuccess(await removeSharedSupply(id, supply));
    expect(await haves(kind)).toEqual([]);
    expect(await typedNeeds()).toBe(0);
    expect(await getSharedSupplyList("user-1", id)).toEqual([]);

    assertSuccess(await addSharedSupply(id, supply));
    expect(await row(id)).toMatchObject({ workedOut: 3, typed: null, need: 3, have: 0 });
  });

  it("leaves the other supplies, and the same one on a project outside them", async () => {
    const { id, supply, projects } = await sharing("thread", ones);
    await addLine("bead", projects[0].id);
    const alone = await project("alone");
    await addLine("thread", alone.id, { have: 4 });

    assertSuccess(await removeSharedSupply(id, supply));

    expect(await haves("thread")).toEqual([4]);
    expect(await haves("bead")).toEqual([0]);
  });

  it("refuses another user's, and a supply no longer on the list", async () => {
    const theirs = await sharing("thread", ones, "user-2");
    const mine = await sharing("bead", ones);

    assertFailure(await removeSharedSupply(theirs.id, theirs.supply));
    assertFailure(await removeSharedSupply(mine.id, theirs.supply));
    expect(await haves("thread")).toEqual([0, 0, 0]);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("removeSharedSupply calls revalidateTag('stats')", async () => {
    const { id, supply } = await sharing("thread", ones);
    assertSuccess(await removeSharedSupply(id, supply));
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });
});

describe("getSharedSupplyList", () => {
  it("says what goes with a thread: the projects using it, her stitches, and its parts' ticks", async () => {
    const { id, projects } = await sharing("thread", [{}, {}, { notInUse: true }]);
    expect((await row(id)).removing).toEqual({
      from: ["a", "b"],
      need: true,
      stitches: false,
      parts: false,
    });

    const [{ id: projectId, lineId }] = projects;
    await database.prisma.projectPart.create({
      data: {
        projectId,
        name: "Page 1",
        sortOrder: 1,
        threads: { create: { projectThreadId: lineId } },
      },
    });
    expect((await row(id)).removing).toMatchObject({ stitches: false, parts: true });

    await database.prisma.projectThread.update({
      where: { id: projects[2].lineId },
      data: { stitchCount: 40 },
    });
    expect((await row(id)).removing).toMatchObject({ stitches: true, parts: true });
  });

  it("says a need goes with it when she typed one, for them all or on one project", async () => {
    const goes = async (id: string) => (await row(id)).removing.need;

    const thread = await sharing("bead", ones);
    await database.prisma.projectBead.deleteMany();
    const black = { kind: "thread" as const, supplyId: supplyIds.thread };
    assertSuccess(await addSharedSupply(thread.id, black));
    expect(await goes(thread.id)).toBe(false);
    assertSuccess(await saveSharedNeed(thread.id, { ...black, need: 5, against: 3 }));
    expect(await goes(thread.id)).toBe(true);

    for (const kind of ["bead", "specialty"] as const) {
      expect(await goes((await sharing(kind, ones)).id)).toBe(false);
      expect(await goes((await sharing(kind, [{}, { need: 5, notInUse: true }])).id)).toBe(true);
    }
  });

  it("lists each supply once, thread first, with who uses it", async () => {
    const { id, projects } = await sharing("thread", [{}, {}, { notInUse: true }]);
    for (const { id: projectId } of projects) await addLine("bead", projectId);

    expect(await getSharedSupplyList("user-1", id)).toMatchObject([
      { brand: "DMC", code: "310", name: "Black", hexColor: "#000000", usedBy: "a · b", need: 2 },
      { brand: "Mill Hill", code: "00123", name: "Cream", usedBy: "All 3", need: 3 },
    ]);
  });

  it("names the one project of one, and has nothing for another user's", async () => {
    const { id } = await sharing("thread", [{}]);
    expect(await row(id)).toMatchObject({ usedBy: "a" });

    const theirs = await sharing("bead", ones, "user-2");
    expect(await getSharedSupplyList("user-1", theirs.id)).toEqual([]);
  });
});
