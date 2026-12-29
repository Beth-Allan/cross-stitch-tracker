import { memo, useEffect, useMemo } from "react";
import { Plus } from "lucide-react";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";
import { numberOrNameHolds } from "@/lib/utils/search-text";
import type { SupplySearchResult } from "./types";

/** The list's id, which its search box names in `aria-controls`. One list is open at a time. */
export const SEARCH_RESULTS_ID = "portal-autocomplete-listbox";

export interface SupplySearchResultsProps {
  /** Every match, each brand's together (`orderByBrand`); `highlightIndex` counts along it. */
  displayItems: SupplySearchResult[];
  /** The supplies on the project already, by their id in the catalogue */
  existingIds: Set<string>;
  /** Set where picking one that is on the project already does something, as ticking it does */
  canPickExisting?: boolean;
  searchText: string;
  highlightIndex: number;
  hasUsedArrowKeys: boolean;
  onSelect: (item: SupplySearchResult) => void;
  onCreateRequest: (searchText: string) => void;
  isLoading?: boolean;
}

interface BrandGroup {
  brandId: string;
  brandName: string;
  items: SupplySearchResult[];
}

function groupByBrand(items: SupplySearchResult[]): BrandGroup[] {
  const groups: BrandGroup[] = [];
  for (const item of items) {
    const current = groups.at(-1);
    if (current?.brandId === item.brandId) current.items.push(item);
    else groups.push({ brandId: item.brandId, brandName: item.brandName, items: [item] });
  }
  return groups;
}

export function optionId(itemId: string): string {
  return `portal-autocomplete-item-${itemId}`;
}

/** What a supply search found, under a heading for each brand, with the offer to make a new one. */
export function SupplySearchResults({
  displayItems,
  existingIds,
  canPickExisting = false,
  searchText,
  highlightIndex,
  hasUsedArrowKeys,
  onSelect,
  onCreateRequest,
  isLoading,
}: SupplySearchResultsProps) {
  const highlightedId = hasUsedArrowKeys ? displayItems[highlightIndex]?.id : undefined;

  useEffect(() => {
    if (!highlightedId) return;
    document.getElementById(optionId(highlightedId))?.scrollIntoView({ block: "nearest" });
  }, [highlightedId]);

  const groups = useMemo(() => groupByBrand(displayItems), [displayItems]);

  const hasSearchText = searchText.trim().length > 0;
  // Matches found word by word may not be the colour meant, so making a new one stays on offer
  const showCreateOption =
    hasSearchText &&
    !isLoading &&
    !displayItems.some((item) => numberOrNameHolds(item, searchText));

  const createOption = showCreateOption && (
    <button
      type="button"
      onClick={() => onCreateRequest(searchText.trim())}
      className="text-primary hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium transition-colors"
    >
      <Plus className="h-4 w-4" />
      Create &quot;{searchText.trim()}&quot;
    </button>
  );

  return (
    <div id={SEARCH_RESULTS_ID} role="listbox" className="max-h-60 overflow-y-auto">
      {isLoading ? (
        <p className="text-muted-foreground px-3 py-4 text-center text-sm">Searching...</p>
      ) : (
        <>
          {groups.map((group) => {
            const headingId = `portal-autocomplete-brand-${group.brandId}`;
            return (
              <div key={group.brandId} role="group" aria-labelledby={headingId}>
                <div
                  id={headingId}
                  className="bg-card text-muted-foreground sticky top-0 z-10 px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider uppercase"
                >
                  {group.brandName}
                </div>
                {group.items.map((item) => {
                  const added = existingIds.has(item.id);
                  return (
                    <ResultRow
                      key={item.id}
                      item={item}
                      added={added}
                      canPick={!added || canPickExisting}
                      highlighted={item.id === highlightedId}
                      onSelect={onSelect}
                    />
                  );
                })}
              </div>
            );
          })}
          {createOption}
        </>
      )}
    </div>
  );
}

/** Memoised because a short search can match over a thousand rows, and each arrow key moves two. */
const ResultRow = memo(function ResultRow({
  item,
  added,
  canPick,
  highlighted,
  onSelect,
}: {
  item: SupplySearchResult;
  added: boolean;
  canPick: boolean;
  highlighted: boolean;
  onSelect: (item: SupplySearchResult) => void;
}) {
  // No hover shade: it would match the arrow keys' row, which is the one Enter picks.
  // The scroll margin keeps a row reached by arrow key clear of the brand heading.
  return (
    <div
      id={optionId(item.id)}
      role="option"
      aria-selected={highlighted}
      aria-disabled={!canPick || undefined}
      data-highlighted={highlighted || undefined}
      onClick={() => {
        if (canPick) onSelect(item);
      }}
      className={`flex w-full scroll-mt-8 items-center gap-3 px-3 py-2 text-left transition-colors ${
        canPick ? `cursor-pointer ${highlighted ? "bg-muted" : ""}` : "cursor-default opacity-50"
      }`}
    >
      <ColorSwatch hexColor={item.hexColor} size="sm" />
      <span className="min-w-0 flex-1">
        {item.lineName && <span className="text-muted-foreground text-xs">{item.lineName} </span>}
        <span className="text-foreground font-mono text-xs font-semibold">{item.code}</span>
        {canPick && item.name && (
          <span className="text-muted-foreground text-xs"> · {item.name}</span>
        )}
        {canPick && (
          <DiscontinuedLine discontinued={item.discontinued} substituteNote={item.substituteNote} />
        )}
      </span>
      {added && (
        <span className="text-muted-foreground shrink-0 text-xs">
          {canPick ? "On the project" : "Added"}
        </span>
      )}
    </div>
  );
});
