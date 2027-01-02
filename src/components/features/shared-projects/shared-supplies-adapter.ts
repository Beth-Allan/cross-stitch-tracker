"use client";

import { ServerActionAdapter } from "@/components/features/supply-table/server-action-adapter";
import type { Result, SupplyType } from "@/components/features/supply-table/types";
import {
  backToWorkedOut,
  chooseSharedSupplies,
  saveSharedHave,
  saveSharedNeed,
} from "@/lib/actions/shared-supply-actions";
import type { SharedLine, SharedSupplyRow } from "@/types/shared-projects";

/**
 * A project's supplies while it shares them: a need or a have typed on its tab is saved for all the
 * projects, and everything else, its stitches among it, on its own lines.
 */
export class SharedSuppliesAdapter extends ServerActionAdapter {
  constructor(
    projectId: string,
    refreshFn: () => void,
    private sharedProjectsId: string,
  ) {
    super(projectId, refreshFn);
  }

  async updateQuantity(
    type: SupplyType,
    junctionId: string,
    field: "stitchCount" | "need" | "have",
    value: number,
  ): Promise<Result> {
    if (field === "stitchCount") return super.updateQuantity(type, junctionId, field, value);

    return this.saveFor(junctionId, ({ kind, supplyId, workedOut }) => {
      const supply = { kind, supplyId, projectId: this.projectId };
      return field === "have"
        ? saveSharedHave(this.sharedProjectsId, { ...supply, have: value })
        : saveSharedNeed(this.sharedProjectsId, { ...supply, need: value, against: workedOut });
    });
  }

  backToWorkedOut(junctionId: string): Promise<Result> {
    return this.saveFor(junctionId, ({ kind, supplyId }) =>
      backToWorkedOut(this.sharedProjectsId, { kind, supplyId, projectId: this.projectId }),
    );
  }

  async choose(
    supplies: Pick<SharedLine, "kind" | "supplyId">[],
    isUsed: boolean,
  ): Promise<Result> {
    const choice = { projectId: this.projectId, supplies, isUsed };
    const result = await chooseSharedSupplies(this.sharedProjectsId, choice);
    if (!result.success) return result;
    if (!isUsed) {
      // Stitches typed for it next must tick it again, which filling in its link would not
      for (const { kind, supplyId } of supplies) {
        this.forgetCreatedLink(kind.toUpperCase() as SupplyType, supplyId);
      }
    }
    this.refreshFn();
    return result;
  }

  private async saveFor(
    junctionId: string,
    write: (shared: SharedSupplyRow) => Promise<Result>,
  ): Promise<Result> {
    const shared = this.rows.find(({ id }) => id === junctionId)?.shared;
    if (!shared) {
      return { success: false, error: "That is no longer on the shared list. Reload the page." };
    }
    const result = await write(shared);
    if (result.success) this.refreshFn();
    return result;
  }
}
