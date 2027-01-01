import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";

/**
 * The move of a project's fabric link from the piece onto the project: every old link is copied and
 * none invented, and the code still deployed while the migration runs goes on writing the old
 * column, so what it writes has to arrive too. Those writes are SQL here: the client has no name for
 * the old column.
 */

let database: StatsDatabase;

const CHARTS = ["sampler", "garden", "castle"];

beforeAll(async () => {
  database = await startStatsDatabase({
    migration: "20270101180000_project_fabric",
    sql: [
      `INSERT INTO "FabricBrand" ("id", "name", "updatedAt") VALUES ('zweigart', 'Zweigart', now())`,
      ...CHARTS.flatMap((name) => [
        `INSERT INTO "Chart" ("id", "name", "updatedAt") VALUES ('${name}-chart', '${name}', now())`,
        `INSERT INTO "Project" ("id", "chartId", "userId", "updatedAt")
         VALUES ('${name}', '${name}-chart', 'user-1', now())`,
      ]),
      oldInsert("aida", "sampler"),
      oldInsert("linen", "castle"),
      oldInsert("spare", null),
    ],
  });
}, 60_000);

afterAll(() => database?.close(), 60_000);

function oldInsert(id: string, projectId: string | null) {
  return `INSERT INTO "Fabric"
      ("id", "name", "brandId", "count", "type", "colorFamily", "colorType", "linkedProjectId", "updatedAt")
    VALUES ('${id}', '${id}', 'zweigart', 14, 'Aida', 'White', 'White', ${projectId ? `'${projectId}'` : "NULL"}, now())`;
}

const run = (sql: string) => database.prisma.$executeRawUnsafe(sql);

const oldLink = (fabricId: string, projectId: string | null) =>
  run(
    `UPDATE "Fabric" SET "linkedProjectId" = ${projectId ? `'${projectId}'` : "NULL"} WHERE "id" = '${fabricId}'`,
  );

const newLink = (projectId: string, fabricId: string | null) =>
  database.prisma.project.update({ where: { id: projectId }, data: { fabricId } });

/** Which piece each project is on, by the new link. */
async function links() {
  const projects = await database.prisma.project.findMany({ select: { id: true, fabricId: true } });
  return Object.fromEntries(projects.map(({ id, fabricId }) => [id, fabricId]));
}

describe("the links there before the move", () => {
  it("copies every old link and invents none", async () => {
    expect(await links()).toEqual({ sampler: "aida", garden: null, castle: "linen" });
  });
});

describe("a link the older code writes after the move", () => {
  beforeEach(async () => {
    await run(`DELETE FROM "Fabric"`);
    await run(`DELETE FROM "Chart"`);
    for (const id of CHARTS) {
      await database.prisma.chart.create({
        data: { id: `${id}-chart`, name: id, project: { create: { id, userId: "user-1" } } },
      });
    }
    for (const id of ["aida", "linen"]) await run(oldInsert(id, null));
  });

  it("arrives when a piece is added on a project", async () => {
    await run(oldInsert("evenweave", "garden"));
    expect(await links()).toEqual({ sampler: null, garden: "evenweave", castle: null });
  });

  it("arrives when a piece is linked, moved to another project, and taken off", async () => {
    await oldLink("aida", "sampler");
    expect(await links()).toEqual({ sampler: "aida", garden: null, castle: null });

    await oldLink("aida", "garden");
    expect(await links()).toEqual({ sampler: null, garden: "aida", castle: null });

    await oldLink("aida", null);
    expect(await links()).toEqual({ sampler: null, garden: null, castle: null });
  });

  it("arrives when a project's piece is swapped for another", async () => {
    await oldLink("aida", "sampler");
    await database.prisma.$transaction([
      database.prisma.$executeRaw`UPDATE "Fabric" SET "linkedProjectId" = NULL WHERE "id" = 'aida'`,
      database.prisma
        .$executeRaw`UPDATE "Fabric" SET "linkedProjectId" = 'sampler' WHERE "id" = 'linen'`,
    ]);
    expect(await links()).toEqual({ sampler: "linen", garden: null, castle: null });
  });

  it("takes the piece off the project the newer code had moved it to, never leaving it on two", async () => {
    await oldLink("aida", "sampler");
    await newLink("sampler", null);
    await newLink("garden", "aida");

    await oldLink("aida", "castle");

    expect(await links()).toEqual({ sampler: null, garden: null, castle: "aida" });
  });

  it("leaves a link the newer code made when the old column's own project is deleted", async () => {
    await oldLink("aida", "sampler");
    await newLink("sampler", null);
    await newLink("garden", "aida");

    await database.prisma.chart.delete({ where: { id: "sampler-chart" } });

    expect(await links()).toEqual({ garden: "aida", castle: null });
  });

  it("leaves a link the newer code made when the old one is saved again unchanged", async () => {
    await oldLink("aida", "sampler");
    await newLink("sampler", null);
    await newLink("garden", "aida");

    await oldLink("aida", "sampler");

    expect(await links()).toEqual({ sampler: null, garden: "aida", castle: null });
  });
});

describe("the new link", () => {
  it("goes when its piece is deleted, and the project stays", async () => {
    await newLink("sampler", "aida");
    await database.prisma.fabric.delete({ where: { id: "aida" } });
    expect(await links()).toMatchObject({ sampler: null });
  });
});
