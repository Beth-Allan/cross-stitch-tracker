import { useState, useEffect, useCallback, useRef, useTransition } from "react";
import { toast } from "sonner";
import { tooBigToSave } from "@/lib/validations/fields";
import { threadNeed } from "./thread-need";
import { SupplyCreateRefused } from "./supply-create-refused";
import type {
  SupplyType,
  SupplyTableAdapter,
  SupplySearchResult,
  CalcParams,
  CreateSupplyData,
  Result,
} from "./types";

const DEBOUNCE_MS = 150;

/**
 * Custom hook managing the add-row state machine for the supply table.
 *
 * Handles: type selection, debounced search, item selection with focus hints,
 * auto-calculation from the selected thread's own line, commit with correct adapter call,
 * and reset with sticky type toggle.
 */
export function useSupplyTable(
  adapter: SupplyTableAdapter,
  calcParams: CalcParams,
  existingSupplyIds: Set<string>,
) {
  const [supplyType, setSupplyType] = useState<SupplyType>("THREAD");
  const [searchText, setSearchTextRaw] = useState("");
  const [searchResults, setSearchResults] = useState<SupplySearchResult[]>([]);
  // What the results answer, which the box has moved on from while the next search is on its way
  const [searchedFor, setSearchedFor] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [selectedItem, setSelectedItem] = useState<SupplySearchResult | null>(null);
  const [stitchCount, setStitchCountRaw] = useState(0);
  const [need, setNeed] = useState<number | null>(1);
  const [isAutoCalc, setIsAutoCalc] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [createSearchText, setCreateSearchText] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [hasUsedArrowKeys, setHasUsedArrowKeys] = useState(false);
  const [isSearchError, setIsSearchError] = useState(false);

  // useTransition for non-blocking search state updates
  const [, startTransition] = useTransition();

  // Refs for debounce cleanup
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  // Using useEffect with searchText + supplyType as dependencies.
  // The 150ms debounce prevents excessive adapter.searchSupplies calls.
  useEffect(() => {
    // Clear previous timer
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Empty search text clears results immediately
    if (!searchText.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    cancelledRef.current = false;
    setIsSearchError(false);
    startTransition(() => {
      setIsSearching(true);
    });

    debounceRef.current = setTimeout(async () => {
      try {
        const results = await adapter.searchSupplies(supplyType, searchText);
        if (!cancelledRef.current) {
          setSearchResults(results);
          setSearchedFor(searchText);
        }
      } catch (error) {
        if (!cancelledRef.current) {
          console.error("Supply search failed:", error);
          setSearchResults([]);
          setIsSearchError(true);
        }
      } finally {
        if (!cancelledRef.current) {
          setIsSearching(false);
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelledRef.current = true;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [searchText, supplyType, adapter]);

  useEffect(() => {
    setHighlightIndex(-1);
    setHasUsedArrowKeys(false);
  }, [searchResults]);

  const moveHighlight = useCallback(
    (direction: 1 | -1, displayItems: SupplySearchResult[], existingIds: Set<string>) => {
      setHasUsedArrowKeys(true);
      setHighlightIndex((prev) => {
        if (direction === 1 && prev < 0) {
          // Find first addable item
          for (let i = 0; i < displayItems.length; i++) {
            if (!existingIds.has(displayItems[i].id)) return i;
          }
          return prev;
        }
        if (direction === -1 && prev < 0) return prev;
        let idx = prev + direction;
        while (idx >= 0 && idx < displayItems.length) {
          if (!existingIds.has(displayItems[idx].id)) return idx;
          idx += direction;
        }
        return prev;
      });
    },
    [],
  );

  const setSearchText = useCallback((text: string) => {
    setSearchTextRaw(text);
    if (!text.trim()) {
      setSearchResults([]);
    }
  }, []);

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

  const selectItem = useCallback((item: SupplySearchResult) => {
    setSelectedItem(item);
    setSearchTextRaw("");
    setSearchResults([]);
    // Reset qty fields to defaults
    setStitchCountRaw(0);
    setNeed(1);
    setIsAutoCalc(true);
  }, []);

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
      setSearchTextRaw("");
      setStitchCountRaw(0);
      setNeed(1);
      setIsAutoCalc(true);
      return { success: true, focusTarget: "search", newId: result.id };
    }

    return { success: false, focusTarget: "search", error: result.error };
  }, [selectedItem, stitchCount, need, isAutoCalc, supplyType, adapter]);

  const resetAddRow = useCallback(() => {
    setSelectedItem(null);
    setSearchTextRaw("");
    setSearchResults([]);
    setStitchCountRaw(0);
    setNeed(1);
    setIsAutoCalc(true);
  }, []);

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
    // Type
    supplyType,
    setSupplyType,
    // Search
    searchText,
    setSearchText,
    searchResults,
    searchedFor,
    isSearching,
    isSearchError,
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
    highlightIndex,
    setHighlightIndex,
    moveHighlight,
    hasUsedArrowKeys,
  };
}
