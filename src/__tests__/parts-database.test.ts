import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";

/**
 * What the database itself holds for parts: a split or a colour tick can never cross
 * projects, null sizes mean unknown and 0 is refused, and deleting a part, a session, a supply row
 * or the whole chart takes exactly what it should. A mocked client could not refuse anything.
 */

let database: StatsDatabase;
let threadId: string;
let beadId: string;
let specialtyItemId: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;

  const threadBrand = await prisma.supplyBrand.create({
    data: { name: "Thread brand", supplyType: "THREAD" },
  });
  const line = await prisma.threadLine.create({ data: { brandId: threadBrand.id } });
  threadId = (
    await prisma.thread.create({
      data: { brandId: threadBrand.id, lineId: line.id, colorCode: "310", colorName: "Black" },
    })
  ).id;

  const beadBrand = await prisma.supplyBrand.create({
    data: { name: "Bead brand", supplyType: "BEAD" },
  });
  beadId = (
    await prisma.bead.create({
      data: { brandId: beadBrand.id, productCode: "00123", colorName: "Cream" },
    })
  ).id;

  const specialtyBrand = await prisma.supplyBrand.create({
    data: { name: "Specialty brand", supplyType: "SPECIALTY" },
  });
  specialtyItemId = (
    await prisma.specialtyItem.create({
      data: {
        brandId: specialtyBrand.id,
        productCode: "002",
        colorName: "Gold",
        hexColor: "#d4af37",
      },
    })
  ).id;
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close());

/** A chart and its project, with one part, one session and one of each supply row. */
async function projectWithParts(name: string) {
  const { prisma } = database;
  const chart = await prisma.chart.create({
    data: { name: `Chart ${name}`, project: { create: { userId: "user-1" } } },
    include: { project: true },
  });
  const projectId = chart.project!.id;
  const part = await prisma.projectPart.create({
    data: { projectId, name: "January", sortOrder: 0 },
  });
  const session = await prisma.stitchSession.create({
    data: { projectId, date: new Date("2026-12-01"), stitchCount: 300 },
  });
  const projectThread = await prisma.projectThread.create({ data: { projectId, threadId } });
  const projectBead = await prisma.projectBead.create({ data: { projectId, beadId } });
  const projectSpecialty = await prisma.projectSpecialty.create({
    data: { projectId, specialtyItemId },
  });
  return {
    chartId: chart.id,
    projectId,
    part,
    session,
    projectThread,
    projectBead,
    projectSpecialty,
  };
}

describe("a split or a tick never crosses projects", () => {
  it("refuses a split of one project's session given to another project's part", async () => {
    const mine = await projectWithParts("mine");
    const theirs = await projectWithParts("theirs");

    await expect(
      database.prisma.stitchSessionPart.create({
        data: {
          projectId: mine.projectId,
          sessionId: mine.session.id,
          partId: theirs.part.id,
          stitches: 100,
        },
      }),
    ).rejects.toThrow(/StitchSessionPart_partId_projectId_fkey/);

    await expect(
      database.prisma.stitchSessionPart.create({
        data: {
          projectId: mine.projectId,
          sessionId: theirs.session.id,
          partId: mine.part.id,
          stitches: 100,
        },
      }),
    ).rejects.toThrow(/StitchSessionPart_sessionId_projectId_fkey/);
  });

  it("refuses a part's tick on another project's thread, bead or specialty row", async () => {
    const mine = await projectWithParts("mine");
    const theirs = await projectWithParts("theirs");
    const { prisma } = database;

    await expect(
      prisma.projectPartThread.create({
        data: {
          projectId: mine.projectId,
          partId: mine.part.id,
          projectThreadId: theirs.projectThread.id,
        },
      }),
    ).rejects.toThrow(/ProjectPartThread_projectThreadId_projectId_fkey/);

    await expect(
      prisma.projectPartBead.create({
        data: {
          projectId: mine.projectId,
          partId: mine.part.id,
          projectBeadId: theirs.projectBead.id,
        },
      }),
    ).rejects.toThrow(/ProjectPartBead_projectBeadId_projectId_fkey/);

    await expect(
      prisma.projectPartSpecialty.create({
        data: {
          projectId: mine.projectId,
          partId: mine.part.id,
          projectSpecialtyId: theirs.projectSpecialty.id,
        },
      }),
    ).rejects.toThrow(/ProjectPartSpecialty_projectSpecialtyId_projectId_fkey/);

    await expect(
      prisma.projectPartThread.create({
        data: {
          projectId: theirs.projectId,
          partId: mine.part.id,
          projectThreadId: theirs.projectThread.id,
        },
      }),
    ).rejects.toThrow(/ProjectPartThread_partId_projectId_fkey/);

    await expect(
      prisma.projectPartBead.create({
        data: {
          projectId: theirs.projectId,
          partId: mine.part.id,
          projectBeadId: theirs.projectBead.id,
        },
      }),
    ).rejects.toThrow(/ProjectPartBead_partId_projectId_fkey/);

    await expect(
      prisma.projectPartSpecialty.create({
        data: {
          projectId: theirs.projectId,
          partId: mine.part.id,
          projectSpecialtyId: theirs.projectSpecialty.id,
        },
      }),
    ).rejects.toThrow(/ProjectPartSpecialty_partId_projectId_fkey/);
  });

  it("accepts a split and all three ticks within one project", async () => {
    const mine = await projectWithParts("mine");
    const { prisma } = database;
    const tick = { projectId: mine.projectId, partId: mine.part.id };

    await prisma.stitchSessionPart.create({
      data: { ...tick, sessionId: mine.session.id, stitches: 100 },
    });
    await prisma.projectPartThread.create({
      data: { ...tick, projectThreadId: mine.projectThread.id, stitchCount: 40 },
    });
    await prisma.projectPartBead.create({
      data: { ...tick, projectBeadId: mine.projectBead.id },
    });
    await prisma.projectPartSpecialty.create({
      data: { ...tick, projectSpecialtyId: mine.projectSpecialty.id },
    });

    expect(await prisma.stitchSessionPart.count()).toBe(1);
    expect(await prisma.projectPartThread.count()).toBe(1);
    expect(await prisma.projectPartBead.count()).toBe(1);
    expect(await prisma.projectPartSpecialty.count()).toBe(1);
  });
});

describe("once per pair", () => {
  it("refuses a second split of one session to the same part", async () => {
    const mine = await projectWithParts("mine");
    const split = {
      projectId: mine.projectId,
      sessionId: mine.session.id,
      partId: mine.part.id,
      stitches: 100,
    };
    await database.prisma.stitchSessionPart.create({ data: split });

    await expect(database.prisma.stitchSessionPart.create({ data: split })).rejects.toThrow(
      /StitchSessionPart_sessionId_partId_key/,
    );
  });

  it("refuses a second tick of one colour on the same part", async () => {
    const mine = await projectWithParts("mine");
    const tick = {
      projectId: mine.projectId,
      partId: mine.part.id,
      projectThreadId: mine.projectThread.id,
    };
    await database.prisma.projectPartThread.create({ data: tick });

    await expect(database.prisma.projectPartThread.create({ data: tick })).rejects.toThrow(
      /ProjectPartThread_partId_projectThreadId_key/,
    );
  });

  it("lets two parts share a sort order, so reordering never fights the database", async () => {
    const mine = await projectWithParts("mine");

    await database.prisma.projectPart.create({
      data: { projectId: mine.projectId, name: "February", sortOrder: 0 },
    });

    expect(await database.prisma.projectPart.count({ where: { sortOrder: 0 } })).toBe(2);
  });
});

describe("null is unknown, and 0 or below is refused", () => {
  it("keeps a part with no size at all", async () => {
    const mine = await projectWithParts("mine");

    expect(mine.part).toMatchObject({
      stitchCount: null,
      stitchesWide: null,
      stitchesHigh: null,
      finishedAt: null,
      finishDate: null,
      pictureKey: null,
      thumbnailKey: null,
    });
  });

  it.each([
    ["stitchCount", "ProjectPart_stitchCount_check"],
    ["stitchesWide", "ProjectPart_stitchesWide_check"],
    ["stitchesHigh", "ProjectPart_stitchesHigh_check"],
  ])("refuses a part's %s of 0 or below", async (column, constraint) => {
    const mine = await projectWithParts("mine");

    for (const value of [0, -1]) {
      await expect(
        database.prisma.projectPart.update({
          where: { id: mine.part.id },
          data: { [column]: value },
        }),
      ).rejects.toThrow(new RegExp(constraint));
    }
  });

  it.each([
    ["partsExpected", "Project_partsExpected_check"],
    ["partsSumKept", "Project_partsSumKept_check"],
  ])("refuses a project's %s of 0, and keeps it blank by default", async (column, constraint) => {
    const mine = await projectWithParts("mine");
    const project = await database.prisma.project.findUniqueOrThrow({
      where: { id: mine.projectId },
    });
    expect(project).toMatchObject({ [column]: null });

    await expect(
      database.prisma.project.update({ where: { id: mine.projectId }, data: { [column]: 0 } }),
    ).rejects.toThrow(new RegExp(constraint));
  });

  it("refuses a split of 0 stitches", async () => {
    const mine = await projectWithParts("mine");

    await expect(
      database.prisma.stitchSessionPart.create({
        data: {
          projectId: mine.projectId,
          sessionId: mine.session.id,
          partId: mine.part.id,
          stitches: 0,
        },
      }),
    ).rejects.toThrow(/StitchSessionPart_stitches_check/);
  });

  it("refuses a thread tick's stitch count of 0, and keeps it blank", async () => {
    const mine = await projectWithParts("mine");
    const tick = {
      projectId: mine.projectId,
      partId: mine.part.id,
      projectThreadId: mine.projectThread.id,
    };

    await expect(
      database.prisma.projectPartThread.create({ data: { ...tick, stitchCount: 0 } }),
    ).rejects.toThrow(/ProjectPartThread_stitchCount_check/);
    expect(await database.prisma.projectPartThread.create({ data: tick })).toMatchObject({
      stitchCount: null,
    });
  });
});

describe("what a delete takes", () => {
  /** A project whose part has a split, three ticks and a chart file pointing at it. */
  async function filledPart() {
    const mine = await projectWithParts("mine");
    const { prisma } = database;
    const tick = { projectId: mine.projectId, partId: mine.part.id };
    await prisma.stitchSessionPart.create({
      data: { ...tick, sessionId: mine.session.id, stitches: 100 },
    });
    await prisma.projectPartThread.create({
      data: { ...tick, projectThreadId: mine.projectThread.id },
    });
    await prisma.projectPartBead.create({ data: { ...tick, projectBeadId: mine.projectBead.id } });
    await prisma.projectPartSpecialty.create({
      data: { ...tick, projectSpecialtyId: mine.projectSpecialty.id },
    });
    const file = await prisma.chartFile.create({
      data: {
        chartId: mine.chartId,
        partId: mine.part.id,
        url: "charts/mine/january.pdf",
        filename: "january.pdf",
        mimeType: "application/pdf",
        fileSize: 1000,
      },
    });
    return { ...mine, file };
  }

  it("a part takes its splits and ticks, and keeps the session, the supply rows and the file", async () => {
    const mine = await filledPart();
    const { prisma } = database;

    await prisma.projectPart.delete({ where: { id: mine.part.id } });

    expect(await prisma.stitchSessionPart.count()).toBe(0);
    expect(await prisma.projectPartThread.count()).toBe(0);
    expect(await prisma.projectPartBead.count()).toBe(0);
    expect(await prisma.projectPartSpecialty.count()).toBe(0);
    expect(await prisma.stitchSession.findUnique({ where: { id: mine.session.id } })).toMatchObject(
      { stitchCount: 300 },
    );
    expect(await prisma.projectThread.count()).toBe(1);
    expect(await prisma.projectBead.count()).toBe(1);
    expect(await prisma.projectSpecialty.count()).toBe(1);
    expect(await prisma.chartFile.findUnique({ where: { id: mine.file.id } })).toMatchObject({
      chartId: mine.chartId,
      partId: null,
    });
  });

  it("a supply row takes its ticks and keeps the part", async () => {
    const mine = await filledPart();
    const { prisma } = database;

    await prisma.projectThread.delete({ where: { id: mine.projectThread.id } });
    await prisma.projectBead.delete({ where: { id: mine.projectBead.id } });
    await prisma.projectSpecialty.delete({ where: { id: mine.projectSpecialty.id } });

    expect(await prisma.projectPartThread.count()).toBe(0);
    expect(await prisma.projectPartBead.count()).toBe(0);
    expect(await prisma.projectPartSpecialty.count()).toBe(0);
    expect(await prisma.projectPart.count()).toBe(1);
    expect(await prisma.stitchSessionPart.count()).toBe(1);
  });

  it("a session takes its splits and keeps the part", async () => {
    const mine = await filledPart();
    const { prisma } = database;

    await prisma.stitchSession.delete({ where: { id: mine.session.id } });

    expect(await prisma.stitchSessionPart.count()).toBe(0);
    expect(await prisma.projectPart.count()).toBe(1);
  });

  it("a chart whose part has a file, a split and a tick deletes cleanly", async () => {
    const mine = await filledPart();
    const { prisma } = database;

    await prisma.chart.delete({ where: { id: mine.chartId } });

    expect(await prisma.project.count()).toBe(0);
    expect(await prisma.projectPart.count()).toBe(0);
    expect(await prisma.stitchSession.count()).toBe(0);
    expect(await prisma.stitchSessionPart.count()).toBe(0);
    expect(await prisma.projectThread.count()).toBe(0);
    expect(await prisma.projectPartThread.count()).toBe(0);
    expect(await prisma.projectPartBead.count()).toBe(0);
    expect(await prisma.projectPartSpecialty.count()).toBe(0);
    expect(await prisma.chartFile.count()).toBe(0);
  });
});
