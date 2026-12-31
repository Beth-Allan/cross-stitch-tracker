import { createBead, createSpecialtyItem, createThread } from "@/lib/actions/supply-actions";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";
import { lineNameOf } from "@/lib/utils/supply-label";
import { SupplyCreateRefused } from "./supply-create-refused";
import { skeinLineOf } from "./thread-need";
import type { CreateSupplyData, SupplySearchResult, SupplyType } from "./types";

/**
 * Makes a supply in her catalogue, on no project yet, for a table that adds it afterwards. A refusal
 * is thrown as `SupplyCreateRefused`.
 */
export function buildCreateFn() {
  return async (type: SupplyType, data: CreateSupplyData): Promise<SupplySearchResult> => {
    if (type === "THREAD") {
      if (!data.colorFamily) throw new Error("Color family is required");
      const result = await createThread({
        colorName: data.name,
        colorCode: data.code || "CUSTOM",
        brandId: data.brandId,
        ...(data.lineId ? { lineId: data.lineId } : {}),
        hexColor: data.hexColor ?? DEFAULT_SUPPLY_HEX,
        colorFamily: data.colorFamily,
      });
      if (!result.success) throw new SupplyCreateRefused(result.error);
      return {
        id: result.thread.id,
        type: "THREAD",
        code: result.thread.colorCode,
        name: result.thread.colorName,
        brandName: data.brandName,
        lineName: lineNameOf(result.thread.line.name),
        brandId: data.brandId,
        hexColor: result.thread.hexColor,
        line: skeinLineOf(result.thread.line),
      };
    }
    if (type === "BEAD") {
      if (!data.colorFamily) throw new Error("Color family is required");
      const result = await createBead({
        colorName: data.name,
        productCode: data.code || "CUSTOM",
        brandId: data.brandId,
        hexColor: data.hexColor ?? DEFAULT_SUPPLY_HEX,
        colorFamily: data.colorFamily,
      });
      if (!result.success) throw new SupplyCreateRefused(result.error);
      return {
        id: result.bead.id,
        type: "BEAD",
        code: result.bead.productCode,
        name: result.bead.colorName,
        brandName: data.brandName,
        lineName: lineNameOf(result.bead.line),
        brandId: data.brandId,
        hexColor: result.bead.hexColor,
        line: null,
      };
    }
    const result = await createSpecialtyItem({
      colorName: data.name,
      productCode: data.code || "CUSTOM",
      brandId: data.brandId,
      hexColor: data.hexColor ?? DEFAULT_SUPPLY_HEX,
    });
    if (!result.success) throw new SupplyCreateRefused(result.error);
    return {
      id: result.specialtyItem.id,
      type: "SPECIALTY",
      code: result.specialtyItem.productCode,
      name: result.specialtyItem.colorName,
      brandName: data.brandName,
      lineName: null,
      brandId: data.brandId,
      hexColor: result.specialtyItem.hexColor,
      line: null,
    };
  };
}
