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
 * then the full rows for that page alone.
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
      const items = await prisma.thread.findMany({
        where: { id: { in: ids } },
        include: { brand: true, line: true },
      });
      return { tab: "threads", items: inOrder(items, ids), ...position };
    }
    case "beads": {
      const rows = await prisma.bead.findMany({
        select: { ...KEY_COLUMNS, productCode: true, colorFamily: true, line: true },
      });
      const { ids, ...position } = supplyCatalogPage(rows.map(supplyKeys.beads), query);
      const items = await prisma.bead.findMany({
        where: { id: { in: ids } },
        include: { brand: true },
      });
      return { tab: "beads", items: inOrder(items, ids), ...position };
    }
    case "specialty": {
      const rows = await prisma.specialtyItem.findMany({
        select: { ...KEY_COLUMNS, productCode: true },
      });
      const { ids, ...position } = supplyCatalogPage(rows.map(supplyKeys.specialty), query);
      const items = await prisma.specialtyItem.findMany({
        where: { id: { in: ids } },
        include: { brand: true },
      });
      return { tab: "specialty", items: inOrder(items, ids), ...position };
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
