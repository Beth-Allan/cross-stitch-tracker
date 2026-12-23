import type { ColorFamily } from "@/generated/prisma/client";
import { naturalSortByCode } from "@/lib/utils/natural-sort";
import { brandWithLine, lineNameOf } from "@/lib/utils/supply-label";
import { COLOR_FAMILIES, COLOR_FAMILY_LABELS, UNCLASSIFIED_LABEL } from "@/types/supply";
import type { SupplyTab } from "@/types/supply";

export const SUPPLY_TABS = ["threads", "beads", "specialty"] as const satisfies SupplyTab[];
export const SUPPLY_SORT_FIELDS = ["code", "name", "brand", "family"] as const;
export const SUPPLY_SORT_DIRS = ["asc", "desc"] as const;

/** The filter's choice for threads with no colour family, which have no published colour. */
export const UNCLASSIFIED = "unclassified";
export const FAMILY_FILTERS = [...COLOR_FAMILIES, UNCLASSIFIED] as const;

/** Whole rows of cards at two, three and four across. */
export const SUPPLY_CATALOG_PAGE_SIZE = 60;

/** Which page of the Supplies catalogue: `brand` and `q` are blank, and `family` null, when unset. */
export interface SupplyCatalogQuery {
  tab: SupplyTab;
  brand: string;
  family: (typeof FAMILY_FILTERS)[number] | null;
  q: string;
  sort: (typeof SUPPLY_SORT_FIELDS)[number];
  dir: (typeof SUPPLY_SORT_DIRS)[number];
  page: number;
}

/** What the catalogue searches, filters and orders a supply by, whichever kind it is. */
export interface SupplyKey {
  id: string;
  code: string;
  name: string;
  brandId: string;
  brandName: string;
  lineName: string | null;
  colorFamily: ColorFamily | null;
}

type KeyColumns = { id: string; colorName: string; brandId: string; brand: { name: string } };

/** Each kind of supply read as a `SupplyKey`. */
export const supplyKeys = {
  threads: (
    row: KeyColumns & {
      colorCode: string;
      colorFamily: ColorFamily | null;
      line: { name: string };
    },
  ) => toKey(row, row.colorCode, row.colorFamily, row.line.name),
  beads: (
    row: KeyColumns & { productCode: string; colorFamily: ColorFamily | null; line: string | null },
  ) => toKey(row, row.productCode, row.colorFamily, row.line),
  specialty: (row: KeyColumns & { productCode: string }) => toKey(row, row.productCode, null, null),
};

function toKey(
  row: KeyColumns,
  code: string,
  colorFamily: ColorFamily | null,
  line: string | null,
): SupplyKey {
  return {
    id: row.id,
    code,
    name: row.colorName,
    brandId: row.brandId,
    brandName: row.brand.name,
    lineName: lineNameOf(line),
    colorFamily,
  };
}

function matches(key: SupplyKey, { tab, brand, family, q }: SupplyCatalogQuery): boolean {
  if (brand && key.brandId !== brand) return false;
  // Only the threads tab has this filter
  if (tab === "threads" && family) {
    if (key.colorFamily !== (family === UNCLASSIFIED ? null : family)) return false;
  }
  const needle = q.toLowerCase();
  return key.code.toLowerCase().includes(needle) || key.name.toLowerCase().includes(needle);
}

/** Code order. One code can sit in several lines, so brand, line and id settle a tie. */
function byCode(a: SupplyKey, b: SupplyKey): number {
  return (
    naturalSortByCode(a.code, b.code) ||
    naturalSortByCode(a.brandName, b.brandName) ||
    naturalSortByCode(a.lineName ?? "", b.lineName ?? "") ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

/** The Color Family column's words, blank for a bead with none. The column and its sort share them. */
export function colorFamilyText(tab: SupplyTab, family: ColorFamily | null | undefined): string {
  if (family) return COLOR_FAMILY_LABELS[family];
  return tab === "threads" ? UNCLASSIFIED_LABEL : "";
}

/** What the sorted column shows for a supply, so the order agrees with what is read down it. */
function sortText(key: SupplyKey, { tab, sort }: SupplyCatalogQuery): string {
  switch (sort) {
    case "name":
      return key.name;
    case "brand":
      return brandWithLine(key.brandName, key.lineName);
    case "family":
      if (tab === "specialty") return key.code;
      return colorFamilyText(tab, key.colorFamily);
    default:
      return key.code;
  }
}

/**
 * The ids of one page of the catalogue, in order. It takes every supply on the tab, because a
 * natural code order is not one the database can give: filtering and ordering come before the cut,
 * so a match on any page is found. A page past the end is the last one.
 */
export function supplyCatalogPage(
  keys: SupplyKey[],
  query: SupplyCatalogQuery,
): { ids: string[]; page: number; totalPages: number } {
  const direction = query.dir === "asc" ? 1 : -1;
  const ordered = keys
    .filter((key) => matches(key, query))
    .sort(
      (a, b) =>
        direction * naturalSortByCode(sortText(a, query), sortText(b, query)) || byCode(a, b),
    );

  const totalPages = Math.ceil(ordered.length / SUPPLY_CATALOG_PAGE_SIZE);
  const page = Math.max(1, Math.min(query.page, totalPages));
  const start = (page - 1) * SUPPLY_CATALOG_PAGE_SIZE;
  return {
    ids: ordered.slice(start, start + SUPPLY_CATALOG_PAGE_SIZE).map((key) => key.id),
    page,
    totalPages,
  };
}
