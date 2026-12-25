import { getSupplyBrands } from "@/lib/actions/supply-actions";
import { getSupplyCatalogPage } from "@/lib/queries/supply-catalog";
import { SupplyCatalog } from "@/components/features/supplies/supply-catalog";
import type { SupplyTab, SupplyType } from "@/types/supply";
import { suppliesSearchParamsCache } from "../search-params";

const TAB_TYPES: Record<SupplyTab, SupplyType> = {
  threads: "THREAD",
  beads: "BEAD",
  specialty: "SPECIALTY",
};

export default async function SuppliesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { view, ...query } = await suppliesSearchParamsCache.parse(searchParams);
  const brands = await getSupplyBrands();
  // The address can outlive the brand it names. The filter would read "All Brands" over an empty
  // list, so a brand this tab does not offer is no filter.
  const offered = brands.some((b) => b.id === query.brand && b.supplyType === TAB_TYPES[query.tab]);
  const { list, counts } = await getSupplyCatalogPage({
    ...query,
    brand: offered ? query.brand : "",
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Supply Catalog</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Browse and manage your thread, bead, and specialty item collections.
        </p>
      </div>

      <SupplyCatalog list={list} counts={counts} brands={brands} initialView={view ?? undefined} />
    </div>
  );
}
