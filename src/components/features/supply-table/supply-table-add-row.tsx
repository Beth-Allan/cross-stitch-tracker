"use client";

import { useRef, useEffect, useMemo, useCallback, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Check, X } from "lucide-react";
import { SegmentedTypeToggle } from "./segmented-type-toggle";
import { PortalAutocomplete } from "./portal-autocomplete";
import { InlineCreateDialog } from "./inline-create-dialog";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { AutoCalcSparkle } from "./auto-calc-sparkle";
import { useSupplyTable } from "./use-supply-table";
import { orderByBrand } from "./search-order";
import type { SupplyTableAdapter, CalcParams } from "./types";
import { roundedUp } from "@/lib/utils/rounded-up";
import { brandWithLine } from "@/lib/utils/supply-label";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";

interface SupplyTableAddRowProps {
  adapter: SupplyTableAdapter;
  calcParams: CalcParams;
  existingSupplyIds: Set<string>;
  onRowAdded: (newId?: string) => void;
}

const UNIT_LABELS: Record<string, string> = {
  THREAD: "sk",
  BEAD: "pkg",
  SPECIALTY: "item",
};

export function SupplyTableAddRow({
  adapter,
  calcParams,
  existingSupplyIds,
  onRowAdded,
}: SupplyTableAddRowProps) {
  const {
    supplyType,
    setSupplyType,
    searchText,
    setSearchText,
    searchResults,
    searchedFor,
    isSearching,
    isSearchError,
    selectedItem,
    selectItem,
    stitchCount,
    setStitchCount,
    need,
    setNeedManual,
    isAutoCalc,
    commitRow,
    resetAddRow,
    showCreateDialog,
    setShowCreateDialog,
    createSearchText,
    setCreateSearchText,
    handleCreateSupply,
    getFocusTarget,
    highlightIndex,
    moveHighlight,
    hasUsedArrowKeys,
  } = useSupplyTable(adapter, calcParams, existingSupplyIds);

  // A stable function, so the dialog fetches the brands once per opening, not once per render
  const loadThreadBrands = useCallback(() => adapter.loadThreadBrands(), [adapter]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const stitchesRef = useRef<HTMLInputElement>(null);
  const needRef = useRef<HTMLInputElement>(null);

  // Auto-focus based on focus target when item is selected
  useEffect(() => {
    if (!selectedItem) return;

    const target = getFocusTarget();
    requestAnimationFrame(() => {
      if (target === "stitches") {
        stitchesRef.current?.focus();
      } else if (target === "need") {
        needRef.current?.focus();
        // A script's focus leaves the pre-filled 1 unselected, so typing would join it, not replace it
        needRef.current?.select();
      }
    });
  }, [selectedItem, getFocusTarget]);

  async function handleCommit() {
    try {
      const result = await commitRow();
      if (result.success) {
        onRowAdded(result.newId);
      } else if (result.error) {
        toast.error(result.error);
      }
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    } catch (error) {
      console.error("Supply add commit failed:", error);
      toast.error("Couldn't add supply. Try again.");
    }
  }

  function handleEscape() {
    resetAddRow();
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }

  function handleFieldKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCommit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleEscape();
    }
  }

  // The arrow keys and the list on screen share this one order
  const displayItems = useMemo(
    () => orderByBrand(searchResults, searchedFor, existingSupplyIds),
    [searchResults, searchedFor, existingSupplyIds],
  );

  function handleSearchKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveHighlight(1, displayItems, existingSupplyIds);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveHighlight(-1, displayItems, existingSupplyIds);
    } else if (e.key === "Enter" && highlightIndex >= 0 && displayItems[highlightIndex]) {
      e.preventDefault();
      if (!existingSupplyIds.has(displayItems[highlightIndex].id)) {
        selectItem(displayItems[highlightIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleEscape();
    }
  }

  function handleCreateRequest(text: string) {
    setCreateSearchText(text);
    setShowCreateDialog(true);
  }

  function handleClearSelection() {
    resetAddRow();
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }

  const isAutocompleteOpen =
    !selectedItem &&
    searchText.trim().length > 0 &&
    // An empty list offers to create the colour, so it waits for the answer to what is typed
    (searchResults.length > 0 || (searchedFor === searchText && !isSearching));

  const inputClassName =
    "w-full border border-border rounded px-2 py-1 text-sm bg-card text-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-colors";

  return (
    <>
      <tr
        data-testid="supply-table-add-row"
        className="bg-primary/[0.03] border-primary/20 border-b-2"
      >
        <td className="px-2 py-1.5" style={{ width: "41%" }}>
          {selectedItem ? (
            <>
              <div className="flex items-center gap-2">
                <ColorSwatch hexColor={selectedItem.hexColor} size="sm" />
                {(selectedItem.brandName || selectedItem.lineName) && (
                  <span className="text-muted-foreground text-xs">
                    {brandWithLine(selectedItem.brandName, selectedItem.lineName)}
                  </span>
                )}
                <span className="text-foreground font-mono text-xs font-semibold">
                  {selectedItem.code}
                </span>
                <span className="text-muted-foreground truncate text-xs">{selectedItem.name}</span>
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="text-muted-foreground hover:text-foreground hover:bg-muted ml-auto shrink-0 rounded p-0.5 transition-colors"
                  aria-label="Clear selection"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <DiscontinuedLine
                discontinued={selectedItem.discontinued}
                substituteNote={selectedItem.substituteNote}
              />
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <SegmentedTypeToggle value={supplyType} onChange={setSupplyType} />
              <div className="relative min-w-0">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search by code or name..."
                  className={inputClassName}
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={isAutocompleteOpen}
                  aria-controls="portal-autocomplete-listbox"
                  aria-activedescendant={
                    hasUsedArrowKeys && highlightIndex >= 0 && displayItems[highlightIndex]
                      ? `portal-autocomplete-item-${displayItems[highlightIndex].id}`
                      : undefined
                  }
                  aria-autocomplete="list"
                />
              </div>
            </div>
          )}

          {isSearchError && searchText.trim().length > 0 && !selectedItem && (
            <p className="text-destructive mt-1 text-xs">Search failed. Try again.</p>
          )}

          <PortalAutocomplete
            isOpen={isAutocompleteOpen}
            displayItems={displayItems}
            existingIds={existingSupplyIds}
            searchText={searchText}
            highlightIndex={highlightIndex}
            hasUsedArrowKeys={hasUsedArrowKeys}
            onSelect={selectItem}
            onCreateRequest={handleCreateRequest}
            onClose={() => setSearchText("")}
            anchorRef={searchInputRef}
            isLoading={isSearching}
          />
        </td>

        <td className="px-2 py-1.5" style={{ width: "14%" }}>
          {selectedItem && supplyType === "THREAD" ? (
            <DraftNumberInput
              inputRef={stitchesRef}
              value={stitchCount || null}
              onTyped={(typed) => setStitchCount(roundedUp(typed) || 0)}
              onKeyDown={handleFieldKeyDown}
              min={0}
              placeholder="Stitches"
              label="Stitch count for thread"
              className={inputClassName}
            />
          ) : selectedItem ? (
            <span className="text-muted-foreground text-sm">--</span>
          ) : null}
        </td>

        <td className="px-1 py-1.5" style={{ width: "24px" }}>
          {selectedItem && supplyType === "THREAD" ? (
            <ArrowRight className="text-muted-foreground h-3 w-3" data-testid="arrow-icon" />
          ) : null}
        </td>

        <td className="px-2 py-1.5" style={{ width: "16%" }}>
          {selectedItem ? (
            <div className="flex items-center gap-1">
              <DraftNumberInput
                inputRef={needRef}
                value={need}
                // An empty box counts as 1, which is what it then shows
                onTyped={(typed) => setNeedManual(roundedUp(typed) || 1)}
                onKeyDown={handleFieldKeyDown}
                min={1}
                placeholder={need === null ? "Unknown" : undefined}
                label="Need"
                className={inputClassName}
              />
              <span className="text-muted-foreground shrink-0 text-xs">
                {UNIT_LABELS[supplyType]}
              </span>
              {isAutoCalc && supplyType === "THREAD" && (
                <AutoCalcSparkle stitchCount={stitchCount} need={need} />
              )}
            </div>
          ) : null}
        </td>

        <td className="px-2 py-1.5" style={{ width: "10%" }} />

        <td className="px-2 py-1.5" style={{ width: "6%" }} />

        <td className="px-1 py-1.5" style={{ width: "32px" }}>
          {selectedItem && (
            <button
              type="button"
              onClick={handleCommit}
              className="text-primary hover:bg-primary/10 rounded p-1 transition-colors"
              aria-label="Add supply to table"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
        </td>
      </tr>

      <InlineCreateDialog
        open={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSubmit={handleCreateSupply}
        supplyType={supplyType}
        defaultCode={createSearchText}
        loadThreadBrands={loadThreadBrands}
      />
    </>
  );
}

/**
 * One of the add row's number boxes. It shows what is being typed, an empty box or a part number
 * included, until it is left; then it shows the figure that was read from it.
 */
function DraftNumberInput({
  inputRef,
  value,
  onTyped,
  onKeyDown,
  min,
  placeholder,
  label,
  className,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** null shows the placeholder */
  value: number | null;
  onTyped: (typed: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  min: number;
  placeholder?: string;
  label: string;
  className: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      ref={inputRef}
      type="number"
      min={min}
      value={draft ?? value ?? ""}
      placeholder={placeholder}
      onChange={(e) => {
        setDraft(e.target.value);
        onTyped(e.target.value);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={onKeyDown}
      className={className}
      aria-label={label}
    />
  );
}
