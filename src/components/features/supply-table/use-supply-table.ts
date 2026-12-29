import { useState, useCallback } from "react";
import { toast } from "sonner";
import { tooBigToSave } from "@/lib/validations/fields";
import { threadNeed } from "./thread-need";
import { SupplyCreateRefused } from "./supply-create-refused";
import { useSupplySearch } from "./use-supply-search";
import type {
  SupplyTableAdapter,
  SupplySearchResult,
  CalcParams,
  CreateSupplyData,
  Result,
} from "./types";

/**
 * Custom hook managing the add-row state machine for the supply table.
 *
 * Handles: type selection and search (`useSupplySearch`), item selection with focus hints,
 * auto-calculation from the selected thread's own line, commit with correct adapter call,
 * and reset with sticky type toggle.
 */
export function useSupplyTable(
  adapter: SupplyTableAdapter,
  calcParams: CalcParams,
  existingSupplyIds: Set<string>,
) {
  const search = useSupplySearch(adapter);
  const { supplyType, setSearchText } = search;
  const [selectedItem, setSelectedItem] = useState<SupplySearchResult | null>(null);
  const [stitchCount, setStitchCountRaw] = useState(0);
  const [need, setNeed] = useState<number | null>(1);
  const [isAutoCalc, setIsAutoCalc] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createSearchText, setCreateSearchText] = useState("");

  const setStitchCount = useCallback(
    (value: number) => {
      const safeValue = Math.max(0, value);
      setStitchCountRaw(safeValue);

      if (supplyType === "THREAD" && isAutoCalc) {
        if (safeValue > 0) {
          setNeed(threadNeed(safeValue, calcParams, selectedItem?.line ?? null));
        } else {
          // With no stitch count there is nothing for the need to be unknown about
          setNeed((current) => current ?? 1);
        }
      }
    },
    [supplyType, isAutoCalc, calcParams, selectedItem],
  );

  const setNeedManual = useCallback((value: number) => {
    setNeed(Math.max(1, value));
    setIsAutoCalc(false);
  }, []);

  const selectItem = useCallback(
    (item: SupplySearchResult) => {
      setSelectedItem(item);
      setSearchText("");
      // Reset qty fields to defaults
      setStitchCountRaw(0);
      setNeed(1);
      setIsAutoCalc(true);
    },
    [setSearchText],
  );

  const commitRow = useCallback(async (): Promise<{
    success: boolean;
    focusTarget: "search";
    newId?: string;
    error?: string;
  }> => {
    if (!selectedItem) {
      return { success: false, focusTarget: "search" };
    }

    // Validate inputs before adapter calls
    const safeStitchCount = Math.max(0, stitchCount);
    // Only a thread's need can be unknown; a bead or specialty item always needs a number
    const effectiveNeed = need !== null && need > 0 ? need : 1;

    // Said here rather than by the server: a new chart sends its supplies only at Create, by
    // which time nothing would say which row the figure is in
    const tooBig =
      tooBigToSave("Stitch count", safeStitchCount) ?? tooBigToSave("Need", effectiveNeed);
    if (tooBig) return { success: false, focusTarget: "search", error: tooBig };

    let result: Result;

    switch (supplyType) {
      case "THREAD":
        result = await adapter.addThread(
          selectedItem.id,
          safeStitchCount,
          need === null ? null : effectiveNeed,
          !isAutoCalc,
        );
        break;
      case "BEAD":
        result = await adapter.addBead(selectedItem.id, effectiveNeed);
        break;
      case "SPECIALTY":
        result = await adapter.addSpecialty(selectedItem.id, effectiveNeed);
        break;
    }

    if (result.success) {
      // Reset for next add -- type stays sticky (SUPTBL-02)
      setSelectedItem(null);
      setSearchText("");
      setStitchCountRaw(0);
      setNeed(1);
      setIsAutoCalc(true);
      return { success: true, focusTarget: "search", newId: result.id };
    }

    return { success: false, focusTarget: "search", error: result.error };
  }, [selectedItem, stitchCount, need, isAutoCalc, supplyType, adapter, setSearchText]);

  const resetAddRow = useCallback(() => {
    setSelectedItem(null);
    setSearchText("");
    setStitchCountRaw(0);
    setNeed(1);
    setIsAutoCalc(true);
  }, [setSearchText]);

  const handleCreateSupply = useCallback(
    async (data: CreateSupplyData): Promise<void> => {
      try {
        const created = await adapter.createSupply(supplyType, data);
        selectItem(created);
        setShowCreateDialog(false);
      } catch (error) {
        if (error instanceof SupplyCreateRefused) {
          toast.error(error.message);
          return;
        }
        console.error("Supply create failed:", error);
        toast.error("Couldn't create supply. Try again.");
      }
    },
    [adapter, supplyType, selectItem],
  );

  const getFocusTarget = useCallback((): "search" | "stitches" | "need" => {
    if (!selectedItem) return "search";
    return supplyType === "THREAD" ? "stitches" : "need";
  }, [selectedItem, supplyType]);

  return {
    // Type and search
    ...search,
    // Selection
    selectedItem,
    selectItem,
    // Quantity
    stitchCount,
    setStitchCount,
    need,
    setNeedManual,
    isAutoCalc,
    // Commit / reset
    commitRow,
    resetAddRow,
    // Create dialog
    showCreateDialog,
    setShowCreateDialog,
    createSearchText,
    setCreateSearchText,
    handleCreateSupply,
    // Focus
    getFocusTarget,
    // Existing IDs passthrough for autocomplete
    existingSupplyIds,
  };
}
