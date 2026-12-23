import { getSupplyBrands } from "@/lib/actions/supply-actions";
import type { SupplyBrandWithLines } from "@/types/supply";

/** The thread brands with their lines, oldest line first, for quick-add's brand and line pickers. */
export async function loadThreadBrands(): Promise<SupplyBrandWithLines[]> {
  const brands = await getSupplyBrands();
  return brands.filter((b) => b.supplyType === "THREAD").map(({ _count: _, ...brand }) => brand);
}
