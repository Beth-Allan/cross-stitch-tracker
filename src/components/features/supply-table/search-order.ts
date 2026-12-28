import { naturalSortByCode } from "@/lib/utils/natural-sort";
import { searchText } from "@/lib/utils/search-text";
import type { SupplySearchResult } from "./types";

/**
 * Every match in the order the pickers list them: one brand after another, so each can sit under
 * its own heading. A brand holding the exact number or name searched for comes first, then the
 * rest alphabetically. Within a brand, colours already added go last, and of the others an exact
 * match leads; otherwise the order the search returned stands.
 */
export function orderByBrand(
  results: SupplySearchResult[],
  searchedFor: string,
  existingIds: Set<string>,
): SupplySearchResult[] {
  const query = searchText(searchedFor);
  const isExact = (item: SupplySearchResult) =>
    searchText(item.code) === query || searchText(item.name) === query;
  const exactBrandIds = new Set(results.filter(isExact).map((item) => item.brandId));

  return [...results].sort(
    (a, b) =>
      Number(exactBrandIds.has(b.brandId)) - Number(exactBrandIds.has(a.brandId)) ||
      naturalSortByCode(a.brandName, b.brandName) ||
      naturalSortByCode(a.brandId, b.brandId) ||
      Number(existingIds.has(a.id)) - Number(existingIds.has(b.id)) ||
      Number(isExact(b)) - Number(isExact(a)),
  );
}
