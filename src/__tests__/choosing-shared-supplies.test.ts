import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { assertFailure, assertSuccess, unvalidatedPayload } from "@/__tests__/mocks";
import {
  addOneOfEachSupply,
  sharedSupplyFixtures,
  type Kind,
} from "@/__tests__/shared-supply-fixtures";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";

/**
 * Which shared supplies one project uses, on the real database: a tick is the project's own line,
 * and what the shared need and have come to follows from every project's.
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

const { chooseSharedSupplies } = await import("@/lib/actions/shared-supply-actions");
const { addToSharedProjects } = await import("@/lib/actions/shared-project-actions");
const { addBeadToProject, addSpecialtyToProject, addThreadToProject } =
  await import("@/lib/actions/supply-actions");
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

/** The one supply on the shared list. */
async function row(sharedProjectsId: string) {
  const list = await getSharedSupplyList("user-1", sharedProjectsId);
  expect(list).toHaveLength(1);
  return list[0];
}

describe("the shared supplies one project uses", () => {
  const add = {
    thread: (projectId: string) => addThreadToProject({ projectId, threadId: supplyIds.thread }),
    bead: (projectId: string) => addBeadToProject({ projectId, beadId: supplyIds.bead }),
    specialty: (projectId: string) =>
      addSpecialtyToProject({ projectId, specialtyItemId: supplyIds.specialty }),
  };
  const choose = (
    { id, supply }: Pick<Awaited<ReturnType<typeof sharing>>, "id" | "supply">,
    projectId: string,
    isUsed: boolean,
  ) => chooseSharedSupplies(id, { projectId, supplies: [supply], isUsed });
  const threadOf = (projectId: string) =>
    database.prisma.projectThread.findFirstOrThrow({ where: { projectId } });

  it.each(KINDS)("makes a line for a %s the project has none for, and needs more", async (kind) => {
    const shared = await sharing(kind, [{ need: 2 }]);
    const joining = await project("b");
    assertSuccess(await addToSharedProjects(shared.id, { projectIds: [joining.id] }));
    expect(await row(shared.id)).toMatchObject({ need: 2, usedBy: "a" });

    assertSuccess(await choose(shared, joining.id, true));

    expect(await row(shared.id)).toMatchObject({ need: 3, usedBy: "All 2" });
  });

  it.each(KINDS)("keeps an unticked %s's line, with its need and what is in hand", async (kind) => {
    const shared = await sharing(kind, [{ need: 2, have: 1 }, { need: 3 }]);
    const [first] = shared.projects;

    assertSuccess(await choose(shared, first.id, false));
    expect(await haves(kind)).toEqual([1, 0]);
    expect(await row(shared.id)).toMatchObject({ need: 3, have: 1, usedBy: "b" });

    assertSuccess(await choose(shared, first.id, true));
    expect(await haves(kind)).toEqual([1, 0]);
    expect(await row(shared.id)).toMatchObject({ need: 5, have: 1, usedBy: "All 2" });
  });

  it("brings a thread's stitches back when it is ticked again", async () => {
    const shared = await sharing("thread", [{}, {}, {}]);
    const { id, lineId } = shared.projects[0];
    await database.prisma.projectThread.update({
      where: { id: lineId },
      data: { stitchCount: 500, isNeedOverridden: false },
    });

    assertSuccess(await choose(shared, id, false));
    expect(await threadOf(id)).toMatchObject({ id: lineId, notInUse: true, stitchCount: 500 });
    assertSuccess(await choose(shared, id, true));
    expect(await threadOf(id)).toMatchObject({ id: lineId, notInUse: false, stitchCount: 500 });
  });

  it("keeps a supply on the shared list when its last project is unticked", async () => {
    const shared = await sharing("thread", [{ have: 1 }]);

    assertSuccess(await choose(shared, shared.projects[0].id, false));

    expect(await row(shared.id)).toMatchObject({ isUsed: false, need: 0, have: 1 });
  });

  it("ticks and unticks several at once, on that project alone", async () => {
    const shared = await sharing("thread", [{}, {}]);
    const [first, second] = shared.projects;
    for (const kind of ["bead", "specialty"] as const) await addLine(kind, second.id);
    const supplies = KINDS.map((kind) => ({ kind, supplyId: supplyIds[kind] }));
    const usedBy = async () =>
      (await getSharedSupplyList("user-1", shared.id)).map((supply) => supply.usedBy);

    assertSuccess(
      await chooseSharedSupplies(shared.id, { projectId: first.id, supplies, isUsed: true }),
    );
    expect(await usedBy()).toEqual(["All 2", "All 2", "All 2"]);
    assertSuccess(
      await chooseSharedSupplies(shared.id, { projectId: first.id, supplies, isUsed: false }),
    );
    expect(await usedBy()).toEqual(["b", "b", "b"]);
  });

  it("counts a colour added on one project's tab for that project only", async () => {
    const { id, projects, supply } = await sharing("bead", [{}, {}]);
    assertSuccess(await add.thread(projects[0].id));

    const list = await getSharedSupplyList("user-1", id);
    expect(list.map(({ kind, usedBy }) => [kind, usedBy])).toEqual([
      ["thread", "a"],
      [supply.kind, "All 2"],
    ]);
  });

  it.each(KINDS)("ticks an unticked %s added again, with what it held", async (kind) => {
    const shared = await sharing(kind, [{ need: 4, have: 1, notInUse: true }, {}]);

    assertSuccess(await add[kind](shared.projects[0].id));

    expect(await row(shared.id)).toMatchObject({ need: 5, have: 1, usedBy: "All 2" });
    assertFailure(await add[kind](shared.projects[0].id));
  });

  it("takes the stitches she types with a colour added again over the ones it kept", async () => {
    const shared = await sharing("thread", [{ need: 4, have: 1, notInUse: true }]);
    const [{ id, lineId }] = shared.projects;

    assertSuccess(
      await addThreadToProject({
        projectId: id,
        threadId: supplyIds.thread,
        stitchCount: 900,
        quantityRequired: 1,
      }),
    );

    expect(await threadOf(id)).toMatchObject({
      id: lineId,
      notInUse: false,
      stitchCount: 900,
      quantityRequired: 1,
      isNeedOverridden: false,
      quantityAcquired: 1,
    });
  });

  it("ticks a colour she made here and unticked, once its stitches are added", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([])),
    );
    const shared = await sharing("bead", [{}]);
    const [{ id }] = shared.projects;
    const tab = new SharedSuppliesAdapter(id, () => {}, shared.id);
    const { brandId } = await database.prisma.thread.findFirstOrThrow();
    const made = await tab.createSupply("THREAD", {
      name: "Moss",
      code: "9999",
      brandId,
      brandName: "DMC",
      colorFamily: "GREEN",
    });

    assertSuccess(await tab.choose([{ kind: "thread", supplyId: made.id }], false));
    assertSuccess(await tab.addThread(made.id, 500, 1));

    expect(await threadOf(id)).toMatchObject({ notInUse: false, stitchCount: 500 });
    vi.unstubAllGlobals();
  });

  it("refuses another user's, a project outside these, and a supply off the list", async () => {
    const theirs = await sharing("thread", [{}], "user-2");
    const mine = await sharing("thread", [{}]);
    const outside = await project("z");
    const bead = { kind: "bead" as const, supplyId: supplyIds.bead };

    assertFailure(await choose(theirs, theirs.projects[0].id, false));
    assertFailure(await choose(mine, theirs.projects[0].id, false));
    assertFailure(await choose(mine, outside.id, true));
    assertFailure(
      await chooseSharedSupplies(mine.id, {
        projectId: mine.projects[0].id,
        supplies: [mine.supply, bead],
        isUsed: true,
      }),
    );
    assertFailure(
      await chooseSharedSupplies(
        mine.id,
        unvalidatedPayload({ projectId: mine.projects[0].id, supplies: [], isUsed: true }),
      ),
    );

    expect(await database.prisma.projectThread.count({ where: { notInUse: true } })).toBe(0);
    expect(await database.prisma.projectThread.count()).toBe(2);
    expect(await database.prisma.projectBead.count()).toBe(0);
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("chooseSharedSupplies calls revalidateTag('stats')", async () => {
    const shared = await sharing("thread", [{}]);
    assertSuccess(await choose(shared, shared.projects[0].id, false));
    expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
  });
});
