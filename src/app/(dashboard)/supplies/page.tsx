import { getSupplyBrands } from "@/lib/actions/supply-actions";
import { getSupplyCatalogPage } from "@/lib/queries/supply-catalog";
import { SupplyCatalog } from "@/components/features/supplies/supply-catalog";
import { suppliesSearchParamsCache } from "./search-params";

export default async function SuppliesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { view, ...query } = await suppliesSearchParamsCache.parse(searchParams);
  const [{ list, counts }, brands] = await Promise.all([
    getSupplyCatalogPage(query),
    getSupplyBrands(),
  ]);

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
