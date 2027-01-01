import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { DMC_LINE, UNKNOWN_LINE } from "@/__tests__/mocks";
import type { ProjectStatus } from "@/generated/prisma/client";

/**
 * What shared projects need and have of each supply, read from the real database: which rows are
 * counted, and that each line is worked out at its own project's settings.
 *
 * At 14 count, 2 strands and 20% waste a skein does 1,592.5 stitches.
 */

let database: StatsDatabase;

vi.mock("@/lib/db", () => ({
  get prisma() {
    return database.prisma;
  },
}));

const { getSharedFigures } = await import("@/lib/queries/shared-figures");
// Kept whole, because the client it holds is only there once the database has started
const db = await import("@/lib/db");

let black: string;
let unknownThread: string;
let bead: string;
let gold: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;
  const thread = async (name: string, line: typeof DMC_LINE) => {
    const brand = await prisma.supplyBrand.create({
      data: { name, supplyType: "THREAD", threadLines: { create: line } },
      include: { threadLines: true },
    });
    const { id } = await prisma.thread.create({
      data: {
        brandId: brand.id,
        lineId: brand.threadLines[0].id,
        colorCode: "310",
        colorName: "Black",
      },
    });
    return id;
  };
  black = await thread("Known brand", DMC_LINE);
  unknownThread = await thread("Unknown brand", UNKNOWN_LINE);
  bead = (
    await prisma.bead.create({
      data: {
        productCode: "00123",
        colorName: "Cream",
        brand: { create: { name: "Bead brand", supplyType: "BEAD" } },
      },
    })
  ).id;
  gold = (
    await prisma.specialtyItem.create({
      data: {
        productCode: "002",
        colorName: "Gold",
        hexColor: "#d4af37",
        brand: { create: { name: "Specialty brand", supplyType: "SPECIALTY" } },
      },
    })
  ).id;
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

async function group(userId = "user-1") {
  const { id } = await database.prisma.projectGroup.create({ data: { userId, name: "Trio" } });
  return id;
}

async function member(
  groupId: string,
  settings: {
    userId?: string;
    status?: ProjectStatus;
    strandCount?: number;
    overCount?: number;
    wastePercent?: number;
    plannedFabricCount?: number;
    partsExpected?: number;
  } = {},
) {
  const { project } = await database.prisma.chart.create({
    data: {
      name: "Chart",
      project: { create: { userId: "user-1", groupId, groupJoinedAt: new Date(), ...settings } },
    },
    include: { project: true },
  });
  return project!.id;
}

const threadLine = (
  projectId: string,
  data: {
    threadId?: string;
    stitchCount?: number;
    quantityRequired?: number | null;
    quantityAcquired?: number;
    isNeedOverridden?: boolean;
    notInUse?: boolean;
  },
) => database.prisma.projectThread.create({ data: { threadId: black, projectId, ...data } });

/** The figures of the one supply these shared projects list. */
async function only(groupId: string) {
  const supplies = (await getSharedFigures(db.prisma, "user-1", [groupId])).get(groupId);
  expect(supplies).toHaveLength(1);
  return supplies![0];
}

describe("getSharedFigures", () => {
  it("adds stitches before rounding and every have, a finished project's included", async () => {
    const id = await group();
    for (const status of ["UNSTARTED", "IN_PROGRESS", "FINISHED"] as const) {
      const project = await member(id, { status });
      await threadLine(project, { stitchCount: 500, quantityAcquired: 1 });
    }

    // 1,500 stitches: 0.942 of a skein. With the finished one left out the have would be 2
    expect(await only(id)).toEqual({
      kind: "thread",
      supplyId: black,
      workedOut: 1,
      typed: null,
      need: 1,
      mustChoose: false,
      have: 3,
      soFar: [],
      joinedSince: [],
    });
  });

  it("works each line at its own project's strands, over-count, waste and fabric", async () => {
    const id = await group();
    // 1,592 × 2 × 1.2 / (14 × 273) = 0.9997
    await threadLine(await member(id), { stitchCount: 1592 });
    // 1,000 × 3 × 1.0 / (9 × 273) = 1.221 on its 18-count fabric, not the 28 it had planned
    const other = await member(id, {
      strandCount: 3,
      overCount: 2,
      wastePercent: 0,
      plannedFabricCount: 28,
    });
    await threadLine(other, { stitchCount: 1000 });
    await database.prisma.fabric.create({
      data: {
        name: "Aida",
        count: 18,
        type: "Aida",
        colorFamily: "White",
        colorType: "White",
        linkedProjects: { connect: { id: other } },
        brand: { connectOrCreate: { where: { name: "Fabric" }, create: { name: "Fabric" } } },
      },
    });

    // 2.22 together; on 28 count it would be 1.78, and at the first's settings 1.63
    expect((await only(id)).need).toBe(3);

    // 1,400 × 2 × 1.5 / (14 × 273) = 1.099 at its own 50% waste; at the usual 20% it would be 0.879
    const wasteful = await group();
    await threadLine(await member(wasteful, { wastePercent: 50 }), { stitchCount: 1400 });
    expect((await only(wasteful)).need).toBe(2);
  });

  it("takes a need typed on a project, and one with no stitches, as that project's own number", async () => {
    const id = await group();
    await threadLine(await member(id), { stitchCount: 500 });
    await threadLine(await member(id), {
      stitchCount: 500,
      quantityRequired: 2,
      isNeedOverridden: true,
    });
    await threadLine(await member(id), { quantityRequired: 1 });

    expect((await only(id)).need).toBe(4);
  });

  it("counts a colour's stitches from its parts, so far until every part is in", async () => {
    const id = await group();
    const project = await member(id, { partsExpected: 3 });
    const line = await threadLine(project, {});
    for (const [name, stitchCount] of [
      ["January", 1000],
      ["February", 900],
    ] as const) {
      await database.prisma.projectPart.create({
        data: {
          projectId: project,
          name,
          sortOrder: stitchCount,
          threads: { create: { projectThreadId: line.id, stitchCount } },
        },
      });
    }

    // 1,900 stitches: 1.19 skeins
    expect(await only(id)).toMatchObject({
      need: 2,
      soFar: [{ projectId: project, reason: "2 of 3 parts in. More may be needed." }],
    });
  });

  it("is unknown for a thread whose skein nobody has measured, unless a need was typed for it", async () => {
    const id = await group();
    await threadLine(await member(id), {
      threadId: unknownThread,
      stitchCount: 500,
      quantityRequired: null,
    });
    expect(await only(id)).toMatchObject({ workedOut: null, need: null });

    await database.prisma.projectGroupThread.create({
      data: { groupId: id, threadId: unknownThread, typedNeed: 2, workedOutNeed: null },
    });
    expect(await only(id)).toMatchObject({ workedOut: null, typed: 2, need: 2 });
  });

  it("keeps the number a project shows for a thread the calculator cannot read", async () => {
    const id = await group();
    await threadLine(await member(id), {
      threadId: unknownThread,
      stitchCount: 500,
      quantityRequired: 2,
    });
    expect((await only(id)).need).toBe(2);
  });

  it("counts an unticked line in the have alone, and needs nothing once every line is unticked", async () => {
    const id = await group();
    const ticked = await threadLine(await member(id), { quantityRequired: 2, quantityAcquired: 1 });
    await threadLine(await member(id), {
      quantityRequired: 4,
      quantityAcquired: 3,
      notInUse: true,
    });
    await database.prisma.projectGroupThread.create({
      data: { groupId: id, threadId: black, typedNeed: 5, workedOutNeed: 2 },
    });
    expect(await only(id)).toMatchObject({ workedOut: 2, need: 5, have: 4 });

    const tick = (notInUse: boolean) =>
      database.prisma.projectThread.update({ where: { id: ticked.id }, data: { notInUse } });
    await tick(true);
    expect(await only(id)).toMatchObject({ workedOut: 0, need: 0, have: 4 });
    await tick(false);
    expect(await only(id)).toMatchObject({ need: 5, have: 4 });
  });

  it("adds up beads and specialty items, each against the need typed for it", async () => {
    const { prisma } = database;
    const id = await group();
    for (const [quantityRequired, quantityAcquired, notInUse] of [
      [2, 1, false],
      [3, 0, false],
      [9, 4, true],
    ] as const) {
      const projectId = await member(id);
      const data = { projectId, quantityRequired, quantityAcquired, notInUse };
      await prisma.projectBead.create({ data: { ...data, beadId: bead } });
      await prisma.projectSpecialty.create({ data: { ...data, specialtyItemId: gold } });
    }
    await prisma.projectGroupBead.create({
      data: { groupId: id, beadId: bead, typedNeed: 4, workedOutNeed: 5 },
    });
    await prisma.projectGroupSpecialty.create({
      data: { groupId: id, specialtyItemId: gold, typedNeed: 1, workedOutNeed: 2 },
    });

    const supplies = (await getSharedFigures(db.prisma, "user-1", [id])).get(id);
    expect(supplies).toEqual([
      expect.objectContaining({ kind: "bead", supplyId: bead, workedOut: 5, need: 4, have: 5 }),
      expect.objectContaining({
        kind: "specialty",
        supplyId: gold,
        workedOut: 5,
        typed: 1,
        need: 5,
        mustChoose: true,
        have: 5,
      }),
    ]);
  });

  it("keeps two lots of shared projects apart, and never reads another user's", async () => {
    const [mine, alsoMine, theirs] = [await group(), await group(), await group("user-2")];
    await threadLine(await member(mine), { quantityRequired: 1 });
    await threadLine(await member(alsoMine), { quantityRequired: 2 });
    await threadLine(await member(theirs, { userId: "user-2" }), { quantityRequired: 4 });

    const figures = await getSharedFigures(db.prisma, "user-1", [mine, alsoMine, theirs]);
    expect([...figures.keys()].sort()).toEqual([mine, alsoMine].sort());
    expect(figures.get(mine)).toMatchObject([{ need: 1 }]);
    expect(figures.get(alsoMine)).toMatchObject([{ need: 2 }]);
  });
});
