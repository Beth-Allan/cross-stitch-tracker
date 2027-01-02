import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";

/**
 * What the database itself holds for shared projects: a project only ever joins its own owner's
 * group, deleting the group frees its projects whole, and a need typed for a group is there once,
 * is 1 or more, and goes with the group or the catalogue colour. A mocked client could not refuse
 * anything.
 */

const MIGRATION = "20261231182353_shared_projects";
const CLEARS_JOIN_TIMES = "20270102180000_clear_stray_join_times";

let database: StatsDatabase;

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(async () => {
  const { prisma } = database;
  await database.reset();
  await prisma.thread.deleteMany();
  await prisma.bead.deleteMany();
  await prisma.specialtyItem.deleteMany();
  await prisma.threadLine.deleteMany({ where: { brand: { name: "Thread brand" } } });
  await prisma.supplyBrand.deleteMany({ where: { name: { endsWith: " brand" } } });
});

afterAll(() => database?.close());

async function project(userId = "user-1") {
  const chart = await database.prisma.chart.create({
    data: { name: "Chart", project: { create: { userId } } },
    include: { project: true },
  });
  return chart.project!;
}

function group(userId = "user-1") {
  return database.prisma.projectGroup.create({ data: { userId, name: "Trio" } });
}

/** One thread, one bead and one specialty item in the catalogue. */
async function catalogue() {
  const { prisma } = database;
  const threadBrand = await prisma.supplyBrand.create({
    data: { name: "Thread brand", supplyType: "THREAD" },
  });
  const line = await prisma.threadLine.create({ data: { brandId: threadBrand.id } });
  const thread = await prisma.thread.create({
    data: { brandId: threadBrand.id, lineId: line.id, colorCode: "310", colorName: "Black" },
  });
  const beadBrand = await prisma.supplyBrand.create({
    data: { name: "Bead brand", supplyType: "BEAD" },
  });
  const bead = await prisma.bead.create({
    data: { brandId: beadBrand.id, productCode: "00123", colorName: "Cream" },
  });
  const specialtyBrand = await prisma.supplyBrand.create({
    data: { name: "Specialty brand", supplyType: "SPECIALTY" },
  });
  const specialtyItem = await prisma.specialtyItem.create({
    data: {
      brandId: specialtyBrand.id,
      productCode: "002",
      colorName: "Gold",
      hexColor: "#d4af37",
    },
  });
  return { threadId: thread.id, beadId: bead.id, specialtyItemId: specialtyItem.id };
}

const JOINED = new Date("2026-12-31T18:00:00Z");

/** What a write that joins a project to a group sets. */
function joining(groupId: string) {
  return { groupId, groupJoinedAt: JOINED };
}

type Needs = { typedNeed: number; workedOutNeed?: number | null };

/** The three tables a typed need can be in, each written the same way. */
const TABLES = [
  {
    table: "ProjectGroupThread",
    supply: "threadId",
    create: (groupId: string, ids: Awaited<ReturnType<typeof catalogue>>, needs: Needs) =>
      database.prisma.projectGroupThread.create({
        data: { groupId, threadId: ids.threadId, ...needs },
      }),
    count: () => database.prisma.projectGroupThread.count(),
    deleteSupply: () => database.prisma.thread.deleteMany(),
  },
  {
    table: "ProjectGroupBead",
    supply: "beadId",
    create: (groupId: string, ids: Awaited<ReturnType<typeof catalogue>>, needs: Needs) =>
      database.prisma.projectGroupBead.create({
        data: { groupId, beadId: ids.beadId, ...needs },
      }),
    count: () => database.prisma.projectGroupBead.count(),
    deleteSupply: () => database.prisma.bead.deleteMany(),
  },
  {
    table: "ProjectGroupSpecialty",
    supply: "specialtyItemId",
    create: (groupId: string, ids: Awaited<ReturnType<typeof catalogue>>, needs: Needs) =>
      database.prisma.projectGroupSpecialty.create({
        data: { groupId, specialtyItemId: ids.specialtyItemId, ...needs },
      }),
    count: () => database.prisma.projectGroupSpecialty.count(),
    deleteSupply: () => database.prisma.specialtyItem.deleteMany(),
  },
];

describe("a project and its group have one owner", () => {
  it("joins a project to its owner's group", async () => {
    const mine = await project();
    const trio = await group();
    expect(mine.groupId).toBeNull();

    await database.prisma.project.update({
      where: { id: mine.id },
      data: joining(trio.id),
    });

    const members = await database.prisma.project.findMany({ where: { groupId: trio.id } });
    expect(members.map(({ id }) => id)).toEqual([mine.id]);
  });

  it("refuses a project in another user's group", async () => {
    const mine = await project();
    const theirs = await group("user-2");

    await expect(
      database.prisma.project.update({ where: { id: mine.id }, data: joining(theirs.id) }),
    ).rejects.toThrow(/Project_groupId_userId_fkey/);
  });

  it("refuses to hand a group with projects in it to another user", async () => {
    const mine = await project();
    const trio = await group();
    await database.prisma.project.update({ where: { id: mine.id }, data: joining(trio.id) });

    await expect(
      database.prisma.projectGroup.update({
        where: { id: trio.id },
        data: { userId: "user-2" },
      }),
    ).rejects.toThrow(/Project_groupId_userId_fkey/);
  });

  it("refuses to join a project without saying when", async () => {
    const mine = await project();
    const trio = await group();

    await expect(
      database.prisma.project.update({ where: { id: mine.id }, data: { groupId: trio.id } }),
    ).rejects.toThrow(/Project_groupJoinedAt_check/);
  });
});

describe("deleting a group", () => {
  it("frees its projects, which keep their owner and their supply lines", async () => {
    const { prisma } = database;
    const { threadId } = await catalogue();
    const trio = await group();
    const members = [await project(), await project()];
    await prisma.project.updateMany({ data: joining(trio.id) });
    await prisma.projectThread.create({
      data: { projectId: members[0].id, threadId, quantityAcquired: 2 },
    });

    await prisma.projectGroup.delete({ where: { id: trio.id } });

    const freed = await prisma.project.findMany({ select: { groupId: true, userId: true } });
    expect(freed).toEqual([
      { groupId: null, userId: "user-1" },
      { groupId: null, userId: "user-1" },
    ]);
    expect(await prisma.projectThread.findMany()).toMatchObject([{ quantityAcquired: 2 }]);
  });
});

describe.each(TABLES)("a need typed for a group, in $table", (kind) => {
  it("is refused a second time for one group and supply, and allowed in another group", async () => {
    const ids = await catalogue();
    const trio = await group();
    await kind.create(trio.id, ids, { typedNeed: 3, workedOutNeed: 4 });

    await expect(kind.create(trio.id, ids, { typedNeed: 5 })).rejects.toThrow(
      new RegExp(`${kind.table}_groupId_${kind.supply}_key`),
    );

    await kind.create((await group()).id, ids, { typedNeed: 5 });
    expect(await kind.count()).toBe(2);
  });

  it("is refused at 0 and below", async () => {
    const ids = await catalogue();
    const trio = await group();

    for (const typedNeed of [0, -1]) {
      await expect(kind.create(trio.id, ids, { typedNeed })).rejects.toThrow(
        new RegExp(`${kind.table}_typedNeed_check`),
      );
    }
  });

  it("keeps the worked-out figure blank when unknown, takes 0, and refuses less", async () => {
    const ids = await catalogue();

    expect(await kind.create((await group()).id, ids, { typedNeed: 1 })).toMatchObject({
      workedOutNeed: null,
    });
    expect(
      await kind.create((await group()).id, ids, { typedNeed: 1, workedOutNeed: 0 }),
    ).toMatchObject({ workedOutNeed: 0 });
    await expect(
      kind.create((await group()).id, ids, { typedNeed: 1, workedOutNeed: -1 }),
    ).rejects.toThrow(new RegExp(`${kind.table}_workedOutNeed_check`));
  });

  it("goes with its group", async () => {
    const ids = await catalogue();
    const trio = await group();
    await kind.create(trio.id, ids, { typedNeed: 3 });

    await database.prisma.projectGroup.delete({ where: { id: trio.id } });

    expect(await kind.count()).toBe(0);
  });

  it("goes with the catalogue colour, and the group stays", async () => {
    const ids = await catalogue();
    await kind.create((await group()).id, ids, { typedNeed: 3 });

    await kind.deleteSupply();

    expect(await kind.count()).toBe(0);
    expect(await database.prisma.projectGroup.count()).toBe(1);
  });
});

describe("a join time left from before stopping cleared it", () => {
  it("is cleared by the migration, which leaves every project that shares as it was", async () => {
    const before = await startStatsDatabase({
      migration: CLEARS_JOIN_TIMES,
      sql: [
        `INSERT INTO "ProjectGroup" ("id", "userId", "name", "updatedAt")
         VALUES ('g', 'user-1', 'Trio', now())`,
        `INSERT INTO "Chart" ("id", "name", "updatedAt")
         VALUES ('c1', 'Stopped', now()), ('c2', 'Sharing', now()), ('c3', 'Never shared', now())`,
        `INSERT INTO "Project" ("id", "chartId", "userId", "groupId", "groupJoinedAt", "updatedAt")
         VALUES ('stopped', 'c1', 'user-1', NULL, '2026-12-31 18:00:00', '2026-12-31 19:00:00'),
                ('sharing', 'c2', 'user-1', 'g', '2026-12-31 18:00:00', '2026-12-31 19:00:00'),
                ('never', 'c3', 'user-1', NULL, NULL, '2026-12-31 19:00:00')`,
      ],
    });
    try {
      const projects = await before.prisma.project.findMany({
        orderBy: { id: "asc" },
        select: { id: true, groupId: true, groupJoinedAt: true, updatedAt: true },
      });

      const updatedAt = new Date("2026-12-31T19:00:00Z");
      expect(projects).toEqual([
        { id: "never", groupId: null, groupJoinedAt: null, updatedAt },
        { id: "sharing", groupId: "g", groupJoinedAt: JOINED, updatedAt },
        { id: "stopped", groupId: null, groupJoinedAt: null, updatedAt },
      ]);
    } finally {
      await before.close();
    }
  }, 60_000);
});

describe("a supply line is in use unless it is marked otherwise", () => {
  it("reads in use when it is new", async () => {
    const { prisma } = database;
    const { threadId, beadId, specialtyItemId } = await catalogue();
    const { id: projectId } = await project();

    const lines = [
      await prisma.projectThread.create({ data: { projectId, threadId } }),
      await prisma.projectBead.create({ data: { projectId, beadId } }),
      await prisma.projectSpecialty.create({ data: { projectId, specialtyItemId } }),
    ];

    expect(lines.map(({ notInUse }) => notInUse)).toEqual([false, false, false]);
  });

  it("reads in use when it was there before the migration, and keeps its figures", async () => {
    const before = await startStatsDatabase({
      migration: MIGRATION,
      sql: [
        `INSERT INTO "Chart" ("id", "name", "updatedAt") VALUES ('c', 'Old chart', now())`,
        `INSERT INTO "Project" ("id", "chartId", "userId", "updatedAt")
         VALUES ('p', 'c', 'user-1', now())`,
        `INSERT INTO "SupplyBrand" ("id", "name", "supplyType", "updatedAt")
         VALUES ('tb', 'Old threads', 'THREAD', now()), ('bb', 'Old beads', 'BEAD', now()),
                ('sb', 'Old specialty', 'SPECIALTY', now())`,
        `INSERT INTO "ThreadLine" ("id", "brandId", "updatedAt") VALUES ('l', 'tb', now())`,
        `INSERT INTO "Thread" ("id", "brandId", "lineId", "colorCode", "colorName", "updatedAt")
         VALUES ('t', 'tb', 'l', '310', 'Black', now())`,
        `INSERT INTO "Bead" ("id", "brandId", "productCode", "colorName", "updatedAt")
         VALUES ('b', 'bb', '00123', 'Cream', now())`,
        `INSERT INTO "SpecialtyItem"
           ("id", "brandId", "productCode", "colorName", "hexColor", "updatedAt")
         VALUES ('s', 'sb', '002', 'Gold', '#d4af37', now())`,
        `INSERT INTO "ProjectThread"
           ("id", "projectId", "threadId", "quantityRequired", "quantityAcquired", "updatedAt")
         VALUES ('pt', 'p', 't', 3, 2, now())`,
        `INSERT INTO "ProjectBead"
           ("id", "projectId", "beadId", "quantityRequired", "quantityAcquired", "updatedAt")
         VALUES ('pb', 'p', 'b', 3, 2, now())`,
        `INSERT INTO "ProjectSpecialty"
           ("id", "projectId", "specialtyItemId", "quantityRequired", "quantityAcquired", "updatedAt")
         VALUES ('ps', 'p', 's', 3, 2, now())`,
      ],
    });
    try {
      const { prisma } = before;
      const inUse = [{ notInUse: false, quantityRequired: 3, quantityAcquired: 2 }];

      expect(await prisma.projectThread.findMany()).toMatchObject(inUse);
      expect(await prisma.projectBead.findMany()).toMatchObject(inUse);
      expect(await prisma.projectSpecialty.findMany()).toMatchObject(inUse);
      expect(await prisma.project.findMany()).toMatchObject([{ userId: "user-1", groupId: null }]);
    } finally {
      await before.close();
    }
  }, 60_000);
});
