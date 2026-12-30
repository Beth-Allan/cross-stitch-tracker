import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess } from "@/__tests__/mocks";

/**
 * Which of the project's colours a part uses, written by the real actions and read back as the
 * project's page reads it. A mocked client would agree with whatever the actions asked it, a tick on
 * another project's colour included.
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

const { addPart, changePartColours, removePart, updatePart } =
  await import("@/lib/actions/part-actions");
const { addThreadToProject, getProjectSupplies } = await import("@/lib/actions/supply-actions");
const { getChart } = await import("@/lib/actions/chart-actions");
const { getSupplyCatalogPage } = await import("@/lib/queries/supply-catalog");
const { getShoppingCartData } = await import("@/lib/actions/shopping-cart-actions");

const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };
const GONE = "A colour has gone. Reload the page and pick again.";

let catalogue: { black: string; red: string; bead: string; charm: string };

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;

  const threads = await prisma.supplyBrand.create({ data: { name: "DMC", supplyType: "THREAD" } });
  const line = await prisma.threadLine.create({ data: { brandId: threads.id } });
  const thread = (colorCode: string, colorName: string) =>
    prisma.thread.create({
      data: { brandId: threads.id, lineId: line.id, colorCode, colorName },
      select: { id: true },
    });
  const beads = await prisma.supplyBrand.create({
    data: { name: "Mill Hill", supplyType: "BEAD" },
  });
  const other = await prisma.supplyBrand.create({
    data: { name: "Charms Co", supplyType: "SPECIALTY" },
  });
  catalogue = {
    black: (await thread("310", "Black")).id,
    red: (await thread("321", "Red")).id,
    bead: (
      await prisma.bead.create({
        data: { brandId: beads.id, productCode: "00123", colorName: "Cream" },
      })
    ).id,
    charm: (
      await prisma.specialtyItem.create({
        data: { brandId: other.id, productCode: "C1", colorName: "Bee", hexColor: "#000000" },
      })
    ).id,
  };
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

/** A project with parts, found by name, and one of each supply: two threads, a bead and a charm. */
async function projectWith(names: string[], userId = "user-1") {
  const { prisma } = database;
  const { project, ...chart } = await prisma.chart.create({
    data: {
      name: "Sampler",
      project: {
        create: {
          userId,
          parts: { create: names.map((name, sortOrder) => ({ name, sortOrder })) },
          projectThreads: {
            create: [{ threadId: catalogue.black }, { threadId: catalogue.red }],
          },
          projectBeads: { create: [{ beadId: catalogue.bead }] },
          projectSpecialty: { create: [{ specialtyItemId: catalogue.charm }] },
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
  const threadRow = (threadId: string) =>
    projectThreads.find((row) => row.threadId === threadId)!.id;
  const colour = {
    black: threadRow(catalogue.black),
    red: threadRow(catalogue.red),
    bead: projectBeads[0].id,
    charm: projectSpecialty[0].id,
  };
  const nameOf = Object.fromEntries(Object.entries(colour).map(([name, id]) => [id, name]));

  return {
    projectId,
    colour,
    part: Object.fromEntries(parts.map(({ name, id }) => [name, id])),
    /** Each part's colours as the project's page is given them */
    ticks: async () => {
      const page = await getChart(chart.id);
      return Object.fromEntries(
        page!.project.parts.map(({ name, colourIds }) => [
          name,
          colourIds.map((id) => nameOf[id] ?? id).sort(),
        ]),
      );
    },
  };
}

describe("ticking a part's colours", () => {
  it("ticks a thread, a bead and a specialty item, on that part alone", async () => {
    const { projectId, part, colour, ticks } = await projectWith(["January", "February"]);

    assertSuccess(
      await changePartColours(projectId, part.January, {
        colourIds: [colour.black, colour.bead, colour.charm],
      }),
    );

    expect(await ticks()).toEqual({ January: ["bead", "black", "charm"], February: [] });
  });

  it("unticks some and ticks others in one save", async () => {
    const { projectId, part, colour, ticks } = await projectWith(["January", "February"]);
    const both = { colourIds: [colour.black, colour.bead, colour.charm] };
    await changePartColours(projectId, part.January, both);
    await changePartColours(projectId, part.February, both);

    assertSuccess(
      await changePartColours(projectId, part.January, {
        colourIds: [colour.red],
        untickedColourIds: [colour.black, colour.bead, colour.charm],
      }),
    );

    expect(await ticks()).toEqual({ January: ["red"], February: ["bead", "black", "charm"] });
  });

  it("leaves a colour already ticked as it was, its stitches included", async () => {
    const { projectId, part, colour, ticks } = await projectWith(["January"]);
    await changePartColours(projectId, part.January, { colourIds: [colour.black] });
    await database.prisma.projectPartThread.updateMany({ data: { stitchCount: 420 } });

    assertSuccess(
      await changePartColours(projectId, part.January, { colourIds: [colour.black, colour.red] }),
    );

    expect(await ticks()).toEqual({ January: ["black", "red"] });
    const kept = await database.prisma.projectPartThread.findFirst({
      where: { projectThreadId: colour.black },
    });
    expect(kept?.stitchCount).toBe(420);
  });

  it("refuses another project's colour, and ticks and unticks none of those sent with it", async () => {
    const mine = await projectWith(["January"]);
    const other = await projectWith(["X"]);
    await changePartColours(mine.projectId, mine.part.January, { colourIds: [mine.colour.red] });

    for (const stranger of [other.colour.black, other.colour.bead, other.colour.charm]) {
      const result = await changePartColours(mine.projectId, mine.part.January, {
        colourIds: [mine.colour.black, stranger],
        untickedColourIds: [mine.colour.red],
      });
      assertFailure(result);
      expect(result.error).toBe(GONE);
    }

    expect(await mine.ticks()).toEqual({ January: ["red"] });
    expect(await other.ticks()).toEqual({ X: [] });
  });

  it("refuses another project's part, and someone else's", async () => {
    const mine = await projectWith(["January"]);
    const other = await projectWith(["X"]);
    const theirs = await projectWith(["Y"], "user-2");

    const crossed = await changePartColours(mine.projectId, other.part.X, {
      colourIds: [mine.colour.black],
    });
    const stolen = await changePartColours(theirs.projectId, theirs.part.Y, {
      colourIds: [theirs.colour.black],
    });

    assertFailure(crossed);
    expect(crossed.error).toBe("Part not found");
    assertFailure(stolen);
    expect(stolen.error).toBe("Part not found");
    expect(await database.prisma.projectPartThread.count()).toBe(0);
  });

  it("keeps a colour used in six parts as one line to buy", async () => {
    const names = ["One", "Two", "Three", "Four", "Five", "Six"];
    const { projectId, part, colour, ticks } = await projectWith(names);

    for (const name of names) {
      assertSuccess(await changePartColours(projectId, part[name], { colourIds: [colour.black] }));
    }

    expect(await ticks()).toEqual(Object.fromEntries(names.map((name) => [name, ["black"]])));
    const { threads } = await getShoppingCartData();
    expect(threads.map(({ code }) => code).sort()).toEqual(["310", "321"]);
  });
});

describe("colours saved with the rest of a part", () => {
  it("adds a part with its colours", async () => {
    const { projectId, colour, ticks } = await projectWith(["January"]);

    assertSuccess(
      await addPart(projectId, {
        name: "February",
        ...NO_SIZE,
        colourIds: [colour.black, colour.charm],
      }),
    );

    expect(await ticks()).toEqual({ January: [], February: ["black", "charm"] });
  });

  it("adds no part when one of its colours is another project's", async () => {
    const mine = await projectWith(["January"]);
    const other = await projectWith(["X"]);

    const result = await addPart(mine.projectId, {
      name: "February",
      ...NO_SIZE,
      colourIds: [other.colour.black],
    });

    assertFailure(result);
    expect(result.error).toBe(GONE);
    expect(await mine.ticks()).toEqual({ January: [] });
  });

  it("saves an edit's name and colours together, or neither", async () => {
    const mine = await projectWith(["January"]);
    const other = await projectWith(["X"]);
    const { projectId, part, colour, ticks } = mine;
    await changePartColours(projectId, part.January, { colourIds: [colour.black] });

    const refused = await updatePart(projectId, part.January, {
      name: "Jan",
      ...NO_SIZE,
      colourIds: [other.colour.red],
      untickedColourIds: [colour.black],
    });
    assertFailure(refused);
    expect(refused.error).toBe(GONE);
    expect(await ticks()).toEqual({ January: ["black"] });

    assertSuccess(
      await updatePart(projectId, part.January, {
        name: "Jan",
        ...NO_SIZE,
        colourIds: [colour.red],
        untickedColourIds: [colour.black],
      }),
    );
    expect(await ticks()).toEqual({ Jan: ["red"] });
  });

  it("leaves the project's own list alone when the part is removed", async () => {
    const { projectId, part, colour, ticks } = await projectWith(["January", "February"]);
    await changePartColours(projectId, part.January, { colourIds: [colour.black] });

    assertSuccess(await removePart(projectId, part.January));

    expect(await ticks()).toEqual({ February: [] });
    expect(await database.prisma.projectThread.count({ where: { projectId } })).toBe(2);
  });
});

describe("a colour added from a part", () => {
  it("is on the project's Supplies list once, and ticked on the part", async () => {
    const { prisma } = database;
    const { projectId, part, ticks } = await projectWith(["January"]);
    const { brandId, lineId } = await prisma.thread.findUniqueOrThrow({
      where: { id: catalogue.black },
    });
    const gray = await prisma.thread.create({
      data: { brandId, lineId, colorCode: `415-${projectId}`, colorName: "Pearl Gray" },
    });
    const add = { projectId, threadId: gray.id, stitchCount: 0, quantityRequired: 1 };

    const first = await addThreadToProject(add);
    assertSuccess(first);
    assertFailure(await addThreadToProject(add));
    assertSuccess(
      await changePartColours(projectId, part.January, { colourIds: [first.record.id] }),
    );

    const { threads } = await getProjectSupplies(projectId);
    expect(threads.filter(({ threadId }) => threadId === gray.id)).toHaveLength(1);
    expect(await ticks()).toEqual({ January: [first.record.id] });
  });
});

describe("what the Supplies page knows of parts", () => {
  /** The supplies on a tab that some part has ticked, as the page is given them */
  async function listOf(tab: "threads" | "beads" | "specialty") {
    const { list } = await getSupplyCatalogPage({
      tab,
      brand: "",
      family: null,
      q: "",
      sort: "code",
      dir: "asc",
      page: 1,
    });
    return list;
  }
  const usedByParts = async (tab: "threads" | "beads" | "specialty") =>
    (await listOf(tab)).usedByParts;

  it("adds up the stitches typed for a thread on every part, on any project", async () => {
    const one = await projectWith(["January", "February"]);
    const two = await projectWith(["March"]);
    const typed = (colourId: string, stitchCount: number) => ({
      colourIds: [colourId],
      stitches: [{ colourId, stitchCount }],
    });
    await changePartColours(one.projectId, one.part.January, typed(one.colour.black, 420));
    await changePartColours(one.projectId, one.part.February, { colourIds: [one.colour.red] });
    await changePartColours(two.projectId, two.part.March, typed(two.colour.black, 260));

    expect(await listOf("threads")).toMatchObject({
      usedByParts: expect.arrayContaining([catalogue.black, catalogue.red]),
      stitchesOnParts: { [catalogue.black]: 680, [catalogue.red]: 0 },
    });
  });

  it("names a supply of each kind once a part has ticked it, and none that is only on a project", async () => {
    const { projectId, part, colour } = await projectWith(["January", "February"]);
    expect(await usedByParts("threads")).toEqual([]);
    expect(await usedByParts("beads")).toEqual([]);
    expect(await usedByParts("specialty")).toEqual([]);

    const ticked = { colourIds: [colour.black, colour.bead, colour.charm] };
    await changePartColours(projectId, part.January, ticked);
    await changePartColours(projectId, part.February, ticked);

    expect(await usedByParts("threads")).toEqual([catalogue.black]);
    expect(await usedByParts("beads")).toEqual([catalogue.bead]);
    expect(await usedByParts("specialty")).toEqual([catalogue.charm]);
  });
});
