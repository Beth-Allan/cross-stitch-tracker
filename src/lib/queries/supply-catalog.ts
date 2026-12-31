import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import {
  supplyCatalogPage,
  supplyKeys,
  type SupplyCatalogQuery,
} from "@/lib/utils/supply-catalog-page";
import type { SupplyCatalogCounts, SupplyCatalogList } from "@/types/supply";

const KEY_COLUMNS = {
  id: true,
  colorName: true,
  brandId: true,
  brand: { select: { name: true } },
} as const;

/** The rows named by `ids`, in that order. One deleted between the two reads is left out. */
function inOrder<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/**
 * One tab's page: first the few columns that decide which supplies are on it, for the whole tab,
 * then the full rows for that page alone, and which of them a part uses. That counts every project's
 * parts, on lines not in use too, because deleting a supply takes it off them all.
 */
async function getList(query: SupplyCatalogQuery): Promise<SupplyCatalogList> {
  switch (query.tab) {
    case "threads": {
      const rows = await prisma.thread.findMany({
        select: {
          ...KEY_COLUMNS,
          colorCode: true,
          colorFamily: true,
          line: { select: { name: true } },
        },
      });
      const { ids, ...position } = supplyCatalogPage(rows.map(supplyKeys.threads), query);
      const [items, ticks] = await Promise.all([
        prisma.thread.findMany({
          where: { id: { in: ids } },
          include: { brand: true, line: true },
        }),
        prisma.projectPartThread.findMany({
          where: { projectThread: { threadId: { in: ids } } },
          select: { stitchCount: true, projectThread: { select: { threadId: true } } },
        }),
      ]);
      const stitchesOnParts: Record<string, number> = {};
      for (const { stitchCount, projectThread } of ticks) {
        const { threadId } = projectThread;
        stitchesOnParts[threadId] = (stitchesOnParts[threadId] ?? 0) + (stitchCount ?? 0);
      }
      return {
        tab: "threads",
        items: inOrder(items, ids),
        usedByParts: Object.keys(stitchesOnParts),
        stitchesOnParts,
        ...position,
      };
    }
    case "beads": {
      const rows = await prisma.bead.findMany({
        select: { ...KEY_COLUMNS, productCode: true, colorFamily: true, line: true },
      });
      const { ids, ...position } = supplyCatalogPage(rows.map(supplyKeys.beads), query);
      const [items, ticks] = await Promise.all([
        prisma.bead.findMany({
          where: { id: { in: ids } },
          include: { brand: true },
        }),
        prisma.projectPartBead.findMany({
          where: { projectBead: { beadId: { in: ids } } },
          select: { projectBead: { select: { beadId: true } } },
        }),
      ]);
      const usedByParts = [...new Set(ticks.map((tick) => tick.projectBead.beadId))];
      return { tab: "beads", items: inOrder(items, ids), usedByParts, ...position };
    }
    case "specialty": {
      const rows = await prisma.specialtyItem.findMany({
        select: { ...KEY_COLUMNS, productCode: true },
      });
      const { ids, ...position } = supplyCatalogPage(rows.map(supplyKeys.specialty), query);
      const [items, ticks] = await Promise.all([
        prisma.specialtyItem.findMany({
          where: { id: { in: ids } },
          include: { brand: true },
        }),
        prisma.projectPartSpecialty.findMany({
          where: { projectSpecialty: { specialtyItemId: { in: ids } } },
          select: { projectSpecialty: { select: { specialtyItemId: true } } },
        }),
      ]);
      const usedByParts = [...new Set(ticks.map((tick) => tick.projectSpecialty.specialtyItemId))];
      return { tab: "specialty", items: inOrder(items, ids), usedByParts, ...position };
    }
  }
}

/** One page of the Supplies catalogue, with how many supplies each tab holds in all. */
export async function getSupplyCatalogPage(
  query: SupplyCatalogQuery,
): Promise<{ list: SupplyCatalogList; counts: SupplyCatalogCounts }> {
  await requireAuth();

  const [list, threads, beads, specialty] = await Promise.all([
    getList(query),
    prisma.thread.count(),
    prisma.bead.count(),
    prisma.specialtyItem.count(),
  ]);
  return { list, counts: { threads, beads, specialty } };
}
