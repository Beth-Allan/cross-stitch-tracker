"use client";

import type {
  SupplyTableAdapter,
  SupplyType,
  SupplyRow,
  SupplySearchResult,
  CreateSupplyData,
  CalcParams,
  Result,
} from "./types";
import { skeinLineOf, threadNeed } from "./thread-need";
import { SupplySearchList } from "./supply-search-list";
import { lineNameOf } from "@/lib/utils/supply-label";
import { SupplyCreateRefused } from "./supply-create-refused";
import { loadThreadBrands } from "./thread-brands";
import type { SupplyBrandWithLines } from "@/types/supply";
import type { UpdateQuantityInput } from "@/lib/validations/supply";
import {
  addThreadToProject,
  addBeadToProject,
  addSpecialtyToProject,
  updateProjectSupplyQuantity,
  removeProjectThread,
  removeProjectBead,
  removeProjectSpecialty,
  createAndAddThread,
  createAndAddBead,
  createAndAddSpecialty,
} from "@/lib/actions/supply-actions";

/**
 * Server-action adapter for the supply table on project detail.
 *
 * Bridges the SupplyTableAdapter interface to existing supply server actions.
 * Handles field name mapping (UI-friendly -> Prisma-style), type case mapping
 * (THREAD -> "thread"), and router.refresh() on success for data revalidation.
 *
 * Returns junction record IDs on add success for new-row animation wiring.
 *
 * Create & Add links the new supply as it creates it, so the add that follows (Enter, with the
 * figures typed after the dialog closed) saves those figures onto that link rather than adding
 * a second one, which the project's unique key would refuse.
 */
export class ServerActionAdapter implements SupplyTableAdapter {
  readonly reworksNeedsOnServer = true;
  private calcParams: CalcParams | null = null;
  protected rows: SupplyRow[] = [];
  /** Links made by Create & Add whose figures are still to come, keyed by type and supply id. */
  private createdLinks = new Map<string, string>();
  private readonly searchList = new SupplySearchList();

  constructor(
    protected projectId: string,
    protected refreshFn: () => void,
  ) {}

  /**
   * Set calculation parameters for skein recalculation.
   * Called by SupplyTable when mergedCalcParams changes.
   */
  setCalcParams(params: CalcParams): void {
    this.calcParams = params;
  }

  /**
   * Keep adapter informed of current row state for isNeedOverridden lookup.
   * Called by SupplyTable when rows change.
   */
  setRows(rows: SupplyRow[]): void {
    this.rows = rows;
  }

  async addThread(
    threadId: string,
    stitchCount: number,
    need: number | null,
    isNeedOverridden = false,
  ): Promise<Result> {
    const filled = await this.fillCreatedLink("THREAD", threadId, {
      stitchCount,
      quantityRequired: need,
      isNeedOverridden,
    });
    if (filled) return filled;
    const result = await addThreadToProject({
      projectId: this.projectId,
      threadId,
      stitchCount,
      quantityRequired: need,
      quantityAcquired: 0,
      isNeedOverridden,
    });

    if (result.success) {
      this.refreshFn();
      return { success: true, id: result.record.id };
    }
    return { success: false, error: result.error };
  }

  /** The row Create & Add put on the project for a supply it has just made */
  createdLinkId(type: SupplyType, supplyId: string): string | undefined {
    return this.createdLinks.get(createdKey(type, supplyId));
  }

  async addBead(beadId: string, need: number): Promise<Result> {
    const filled = await this.fillCreatedLink("BEAD", beadId, { quantityRequired: need });
    if (filled) return filled;
    const result = await addBeadToProject({
      projectId: this.projectId,
      beadId,
      quantityRequired: need,
      quantityAcquired: 0,
    });

    if (result.success) {
      this.refreshFn();
      return { success: true, id: result.record.id };
    }
    return { success: false, error: result.error };
  }

  async addSpecialty(itemId: string, need: number): Promise<Result> {
    const filled = await this.fillCreatedLink("SPECIALTY", itemId, { quantityRequired: need });
    if (filled) return filled;
    const result = await addSpecialtyToProject({
      projectId: this.projectId,
      specialtyItemId: itemId,
      quantityRequired: need,
      quantityAcquired: 0,
    });

    if (result.success) {
      this.refreshFn();
      return { success: true, id: result.record.id };
    }
    return { success: false, error: result.error };
  }

  /**
   * Saves an add's figures onto the link Create & Add made for this supply. `null` means there is
   * no such link, or it has gone (removed from another tab), so the caller adds as usual.
   */
  private async fillCreatedLink(
    type: SupplyType,
    supplyId: string,
    data: UpdateQuantityInput,
  ): Promise<Result | null> {
    const key = createdKey(type, supplyId);
    const linkId = this.createdLinks.get(key);
    if (!linkId) return null;
    const lowercaseType = type.toLowerCase() as "thread" | "bead" | "specialty";
    const result = await updateProjectSupplyQuantity(linkId, lowercaseType, data);
    if (!result.success) {
      // The action's answer for a link that no longer exists; any other failure keeps it to retry
      if (result.error !== "Supply not found") return { success: false, error: result.error };
      this.createdLinks.delete(key);
      return null;
    }
    this.createdLinks.delete(key);
    this.refreshFn();
    return { success: true, id: linkId };
  }

  async updateQuantity(
    type: SupplyType,
    junctionId: string,
    field: "stitchCount" | "need" | "have",
    value: number,
  ): Promise<Result> {
    const lowercaseType = type.toLowerCase() as "thread" | "bead" | "specialty";

    let mappedData: UpdateQuantityInput;
    switch (field) {
      case "stitchCount": {
        const row = this.rows.find((r) => r.id === junctionId);
        const partsSum = row?.partsSum ?? 0;
        // The parts' own sum entered again asks for the need, not for a count of her own, which
        // would stop following the parts
        const own = row?.isPartsSum && value === partsSum ? 0 : value;
        mappedData = { stitchCount: own };
        if (row && row.type === "THREAD" && !row.isNeedOverridden && this.calcParams) {
          mappedData.quantityRequired = threadNeed(own || partsSum, this.calcParams, row.line);
        }
        break;
      }
      case "need":
        mappedData = { quantityRequired: value };
        if (type === "THREAD") mappedData.isNeedOverridden = true;
        break;
      case "have":
        mappedData = { quantityAcquired: value };
        break;
    }

    const result = await updateProjectSupplyQuantity(junctionId, lowercaseType, mappedData);

    if (result.success) {
      this.refreshFn();
      return { success: true, have: result.have };
    }
    return { success: false, error: result.error };
  }

  async backToCalculated(junctionId: string, need: number): Promise<Result> {
    const result = await updateProjectSupplyQuantity(junctionId, "thread", {
      quantityRequired: need,
      isNeedOverridden: false,
    });

    if (result.success) {
      // A stitch count saved before the refresh lands must follow the calculator too
      this.rows = this.rows.map((r) =>
        r.id === junctionId ? { ...r, need, isNeedOverridden: false } : r,
      );
      this.refreshFn();
      return { success: true };
    }
    return { success: false, error: result.error };
  }

  async remove(type: SupplyType, junctionId: string): Promise<Result> {
    let result: { success: true } | { success: false; error: string };

    switch (type) {
      case "THREAD":
        result = await removeProjectThread(junctionId);
        break;
      case "BEAD":
        result = await removeProjectBead(junctionId);
        break;
      case "SPECIALTY":
        result = await removeProjectSpecialty(junctionId);
        break;
    }

    if (result.success) {
      for (const [key, linkId] of this.createdLinks) {
        if (linkId === junctionId) this.createdLinks.delete(key);
      }
      this.refreshFn();
      return { success: true };
    }
    return { success: false, error: result.error };
  }

  /** The next add of this supply goes the usual way, and not onto the link made with it. */
  protected forgetCreatedLink(type: SupplyType, supplyId: string): void {
    this.createdLinks.delete(createdKey(type, supplyId));
  }

  prepareSearch(): void {
    this.searchList.prepare();
  }

  searchSupplies(type: SupplyType, query: string): Promise<SupplySearchResult[]> {
    return this.searchList.search(type, query);
  }

  loadThreadBrands(): Promise<SupplyBrandWithLines[]> {
    return loadThreadBrands();
  }

  async createSupply(type: SupplyType, data: CreateSupplyData): Promise<SupplySearchResult> {
    const created = await this.createAndLink(type, data);
    this.searchList.add(created);
    return created;
  }

  private async createAndLink(
    type: SupplyType,
    data: CreateSupplyData,
  ): Promise<SupplySearchResult> {
    switch (type) {
      case "THREAD": {
        if (!data.colorFamily) throw new Error("Color family is required");
        const result = await createAndAddThread({
          projectId: this.projectId,
          name: data.name,
          colorCode: data.code,
          hexColor: data.hexColor,
          brandId: data.brandId,
          ...(data.lineId ? { lineId: data.lineId } : {}),
          colorFamily: data.colorFamily,
        });
        if (!result.success) {
          throw new SupplyCreateRefused(result.error);
        }
        this.createdLinks.set(createdKey("THREAD", result.record.thread.id), result.record.link.id);
        this.refreshFn();
        return {
          id: result.record.thread.id,
          type: "THREAD",
          code: result.record.thread.colorCode,
          name: result.record.thread.colorName,
          brandName: result.record.thread.brand.name,
          lineName: lineNameOf(result.record.thread.line.name),
          brandId: result.record.thread.brandId,
          hexColor: result.record.thread.hexColor,
          line: skeinLineOf(result.record.thread.line),
        };
      }
      case "BEAD": {
        if (!data.colorFamily) throw new Error("Color family is required");
        const result = await createAndAddBead({
          projectId: this.projectId,
          name: data.name,
          code: data.code,
          brandId: data.brandId,
          colorFamily: data.colorFamily,
        });
        if (!result.success) {
          throw new SupplyCreateRefused(result.error);
        }
        this.createdLinks.set(createdKey("BEAD", result.record.bead.id), result.record.link.id);
        this.refreshFn();
        return {
          id: result.record.bead.id,
          type: "BEAD",
          code: result.record.bead.productCode,
          name: result.record.bead.colorName,
          brandName: result.record.bead.brand.name,
          lineName: lineNameOf(result.record.bead.line),
          brandId: result.record.bead.brandId,
          hexColor: result.record.bead.hexColor,
          line: null,
        };
      }
      case "SPECIALTY": {
        const result = await createAndAddSpecialty({
          projectId: this.projectId,
          name: data.name,
          code: data.code,
          brandId: data.brandId,
        });
        if (!result.success) {
          throw new SupplyCreateRefused(result.error);
        }
        this.createdLinks.set(
          createdKey("SPECIALTY", result.record.item.id),
          result.record.link.id,
        );
        this.refreshFn();
        return {
          id: result.record.item.id,
          type: "SPECIALTY",
          code: result.record.item.productCode,
          name: result.record.item.colorName,
          brandName: result.record.item.brand.name,
          lineName: null,
          brandId: result.record.item.brandId,
          hexColor: result.record.item.hexColor,
          line: null,
        };
      }
    }
  }
}

const createdKey = (type: SupplyType, supplyId: string) => `${type}:${supplyId}`;
