import { useState, useEffect, useCallback, useTransition } from "react";
import type { SupplyType, SupplyTableAdapter, SupplySearchResult } from "./types";

export type SupplySearch = ReturnType<typeof useSupplySearch>;

/** The supply search: its kind, its text, the matches as each letter is typed, and the arrow keys. */
export function useSupplySearch(
  adapter: Pick<SupplyTableAdapter, "prepareSearch" | "searchSupplies">,
) {
  const [supplyType, setSupplyType] = useState<SupplyType>("THREAD");
  const [searchText, setSearchTextRaw] = useState("");
  const [searchResults, setSearchResults] = useState<SupplySearchResult[]>([]);
  // What the results answer, which the box has moved on from while the next search is on its way
  const [searchedFor, setSearchedFor] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [hasUsedArrowKeys, setHasUsedArrowKeys] = useState(false);
  const [isSearchError, setIsSearchError] = useState(false);

  // useTransition for non-blocking search state updates
  const [, startTransition] = useTransition();

  useEffect(() => {
    const prepare = () => adapter.prepareSearch();
    prepare();
    // A supply may have been added or changed in another tab in the meantime
    window.addEventListener("focus", prepare);
    document.addEventListener("visibilitychange", prepare);
    return () => {
      window.removeEventListener("focus", prepare);
      document.removeEventListener("visibilitychange", prepare);
    };
  }, [adapter]);

  useEffect(() => {
    // Empty search text clears results immediately
    if (!searchText.trim()) {
      setSearchResults([]);
      setSearchedFor("");
      setIsSearching(false);
      return;
    }

    // Each search has its own flag: a slow answer must not land over a later search's
    let cancelled = false;
    setIsSearchError(false);
    startTransition(() => {
      setIsSearching(true);
    });

    async function search() {
      let results: SupplySearchResult[] = [];
      let failed = false;
      try {
        results = await adapter.searchSupplies(supplyType, searchText);
      } catch (error) {
        if (!cancelled) console.error("Supply search failed:", error);
        failed = true;
      }
      if (cancelled) return;
      setSearchResults(results);
      setSearchedFor(searchText);
      setIsSearchError(failed);
      setIsSearching(false);
    }
    void search();

    return () => {
      cancelled = true;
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

  const hasAnswer =
    searchText.trim().length > 0 &&
    // A search that failed says nothing about what she has, so it must not offer to make another
    !isSearchError &&
    // An empty list offers to create the colour, so it waits for the answer to what is typed
    (searchResults.length > 0 || (searchedFor === searchText && !isSearching));

  return {
    supplyType,
    setSupplyType,
    searchText,
    setSearchText,
    searchResults,
    searchedFor,
    isSearching,
    isSearchError,
    /** Whether there is a list to show for what is typed */
    hasAnswer,
    highlightIndex,
    setHighlightIndex,
    moveHighlight,
    hasUsedArrowKeys,
  };
}
