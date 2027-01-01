import { DMC_LINE } from "@/__tests__/mocks";
import type { StatsDatabase } from "@/__tests__/stats-database";

/** Projects sharing one supply of any kind, on the real database, for the tests of what they share. */

export type Kind = "thread" | "bead" | "specialty";
export const KINDS: Kind[] = ["thread", "bead", "specialty"];

interface Line {
  need?: number | null;
  have?: number;
  notInUse?: boolean;
}

/** One supply of each kind in the catalogue, by its id. */
export async function addOneOfEachSupply(database: StatsDatabase): Promise<Record<Kind, string>> {
  const { prisma } = database;
  const dmc = await prisma.supplyBrand.create({
    data: { name: "DMC", supplyType: "THREAD", threadLines: { create: DMC_LINE } },
    include: { threadLines: true },
  });
  const black = await prisma.thread.create({
    data: {
      brandId: dmc.id,
      lineId: dmc.threadLines[0].id,
      colorCode: "310",
      colorName: "Black",
      hexColor: "#000000",
    },
  });
  const cream = await prisma.bead.create({
    data: {
      productCode: "00123",
      colorName: "Cream",
      brand: { create: { name: "Mill Hill", supplyType: "BEAD" } },
    },
  });
  const gold = await prisma.specialtyItem.create({
    data: {
      productCode: "002",
      colorName: "Gold",
      hexColor: "#d4af37",
      brand: { create: { name: "Gold brand", supplyType: "SPECIALTY" } },
    },
  });
  return { thread: black.id, bead: cream.id, specialty: gold.id };
}

/** `database` is asked for at each use: it starts only once a file's tests do. */
export function sharedSupplyFixtures(database: () => StatsDatabase) {
  /** Filled in by the file, from `addOneOfEachSupply`, once its database has started */
  const supplyIds = {} as Record<Kind, string>;

  async function addLine(
    kind: Kind,
    projectId: string,
    { need = 1, have = 0, notInUse }: Line = {},
  ) {
    const line = { projectId, quantityAcquired: have, notInUse };
    const { prisma } = database();
    if (kind === "thread") {
      return prisma.projectThread.create({
        data: {
          ...line,
          threadId: supplyIds.thread,
          quantityRequired: need,
          isNeedOverridden: true,
        },
      });
    }
    const data = { ...line, quantityRequired: need ?? undefined };
    return kind === "bead"
      ? prisma.projectBead.create({ data: { ...data, beadId: supplyIds.bead } })
      : prisma.projectSpecialty.create({ data: { ...data, specialtyItemId: supplyIds.specialty } });
  }

  async function project(name: string, userId = "user-1") {
    const chart = await database().prisma.chart.create({
      data: { name, project: { create: { userId } } },
      include: { project: true },
    });
    return { chartId: chart.id, id: chart.project!.id };
  }

  /** Shared projects with a line each for the supply, in order: "a", "b", "c". */
  async function sharing(kind: Kind, lines: Line[], userId = "user-1") {
    const { id } = await database().prisma.projectGroup.create({ data: { userId, name: "Trio" } });
    const projects = [];
    for (const [index, line] of lines.entries()) {
      const made = await project("abc"[index], userId);
      await database().prisma.project.update({
        where: { id: made.id },
        data: { groupId: id, groupJoinedAt: new Date(1_000 + index) },
      });
      projects.push({ ...made, lineId: (await addLine(kind, made.id, line)).id });
    }
    return { id, projects, supply: { kind, supplyId: supplyIds[kind] } };
  }

  async function haves(kind: Kind) {
    const read = {
      select: { quantityAcquired: true },
      orderBy: { project: { chart: { name: "asc" } } },
    } as const;
    const { prisma } = database();
    const rows =
      kind === "thread"
        ? await prisma.projectThread.findMany(read)
        : kind === "bead"
          ? await prisma.projectBead.findMany(read)
          : await prisma.projectSpecialty.findMany(read);
    return rows.map(({ quantityAcquired }) => quantityAcquired);
  }

  return { supplyIds, addLine, project, sharing, haves };
}
