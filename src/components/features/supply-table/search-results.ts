import { lineNameOf } from "@/lib/utils/supply-label";
import type { BeadWithBrand, SpecialtyItemWithBrand, ThreadWithBrand } from "@/types/supply";
import { skeinLineOf } from "./thread-need";
import type { SupplySearchResult } from "./types";

/**
 * A catalogue row as the pickers show it. Shared by the project tab's adapter and the chart form,
 * which search the same three actions, so a field added here reaches both pickers at once.
 */
export function threadSearchResult(t: ThreadWithBrand): SupplySearchResult {
  return {
    id: t.id,
    type: "THREAD",
    code: t.colorCode,
    name: t.colorName,
    brandName: t.brand.name,
    lineName: lineNameOf(t.line.name),
    brandId: t.brandId,
    hexColor: t.hexColor,
    line: skeinLineOf(t.line),
    discontinued: t.discontinued,
    substituteNote: t.substituteNote,
  };
}

export function beadSearchResult(b: BeadWithBrand): SupplySearchResult {
  return {
    id: b.id,
    type: "BEAD",
    code: b.productCode,
    name: b.colorName,
    brandName: b.brand.name,
    lineName: lineNameOf(b.line),
    brandId: b.brandId,
    hexColor: b.hexColor,
    line: null,
    discontinued: b.discontinued,
    substituteNote: b.substituteNote,
  };
}

export function specialtySearchResult(s: SpecialtyItemWithBrand): SupplySearchResult {
  return {
    id: s.id,
    type: "SPECIALTY",
    code: s.productCode,
    name: s.colorName,
    brandName: s.brand.name,
    lineName: null,
    brandId: s.brandId,
    hexColor: s.hexColor,
    line: null,
  };
}
