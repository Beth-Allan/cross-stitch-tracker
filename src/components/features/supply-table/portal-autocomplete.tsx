"use client";

import { memo, useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Plus } from "lucide-react";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";
import { numberOrNameHolds } from "@/lib/utils/search-text";
import type { SupplySearchResult } from "./types";

interface PortalAutocompleteProps {
  isOpen: boolean;
  /** Every match, each brand's together (`orderByBrand`); `highlightIndex` counts along it. */
  displayItems: SupplySearchResult[];
  existingIds: Set<string>;
  searchText: string;
  highlightIndex: number;
  hasUsedArrowKeys: boolean;
  onSelect: (item: SupplySearchResult) => void;
  onCreateRequest: (searchText: string) => void;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLInputElement | null>;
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

function optionId(itemId: string): string {
  return `portal-autocomplete-item-${itemId}`;
}

export function PortalAutocomplete({
  isOpen,
  displayItems,
  existingIds,
  searchText,
  highlightIndex,
  hasUsedArrowKeys,
  onSelect,
  onCreateRequest,
  onClose,
  anchorRef,
  isLoading,
}: PortalAutocompleteProps) {
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Calculate position from anchor element, recalculate on scroll/resize
  useEffect(() => {
    if (!isOpen || !anchorRef.current) return;
    function updatePosition() {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      const next = { top: rect.bottom + 4, left: rect.left, width: Math.max(320, rect.width) };
      // Scrolling the list itself lands here too, and moves nothing
      setCoords((prev) =>
        prev.top === next.top && prev.left === next.left && prev.width === next.width ? prev : next,
      );
    }
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, anchorRef]);

  // Click-outside to dismiss dropdown (skip clicks inside the portal dropdown itself)
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        anchorRef.current &&
        !anchorRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, anchorRef, onClose]);

  const highlightedId = hasUsedArrowKeys ? displayItems[highlightIndex]?.id : undefined;

  useEffect(() => {
    if (!isOpen || !highlightedId) return;
    document.getElementById(optionId(highlightedId))?.scrollIntoView({ block: "nearest" });
  }, [isOpen, highlightedId]);

  const groups = useMemo(() => groupByBrand(displayItems), [displayItems]);

  if (!isOpen) return null;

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

  const dropdown = (
    <div
      ref={dropdownRef}
      style={{
        position: "fixed",
        top: coords.top,
        left: coords.left,
        width: coords.width,
        zIndex: 9000,
      }}
      className="border-border bg-card overflow-hidden rounded-lg border shadow-lg"
    >
      <div id="portal-autocomplete-listbox" role="listbox" className="max-h-60 overflow-y-auto">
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
                  {group.items.map((item) => (
                    <ResultRow
                      key={item.id}
                      item={item}
                      added={existingIds.has(item.id)}
                      highlighted={item.id === highlightedId}
                      onSelect={onSelect}
                    />
                  ))}
                </div>
              );
            })}
            {createOption}
          </>
        )}
      </div>
    </div>
  );

  return createPortal(dropdown, document.body);
}

/** Memoised because a short search can match over a thousand rows, and each arrow key moves two. */
const ResultRow = memo(function ResultRow({
  item,
  added,
  highlighted,
  onSelect,
}: {
  item: SupplySearchResult;
  added: boolean;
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
      aria-disabled={added || undefined}
      data-highlighted={highlighted || undefined}
      onClick={() => {
        if (!added) onSelect(item);
      }}
      className={`flex w-full scroll-mt-8 items-center gap-3 px-3 py-2 text-left transition-colors ${
        added ? "cursor-default opacity-50" : `cursor-pointer ${highlighted ? "bg-muted" : ""}`
      }`}
    >
      <ColorSwatch hexColor={item.hexColor} size="sm" />
      <span className="min-w-0 flex-1">
        {item.lineName && <span className="text-muted-foreground text-xs">{item.lineName} </span>}
        <span className="text-foreground font-mono text-xs font-semibold">{item.code}</span>
        {!added && item.name && (
          <span className="text-muted-foreground text-xs"> · {item.name}</span>
        )}
        {!added && (
          <DiscontinuedLine discontinued={item.discontinued} substituteNote={item.substituteNote} />
        )}
      </span>
      {added && <span className="text-muted-foreground shrink-0 text-xs">Added</span>}
    </div>
  );
});
