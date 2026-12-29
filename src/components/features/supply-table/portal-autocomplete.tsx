"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { SupplySearchResults, type SupplySearchResultsProps } from "./supply-search-results";

interface PortalAutocompleteProps extends Omit<SupplySearchResultsProps, "canPickExisting"> {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLInputElement | null>;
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

  if (!isOpen) return null;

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
      <SupplySearchResults
        displayItems={displayItems}
        existingIds={existingIds}
        searchText={searchText}
        highlightIndex={highlightIndex}
        hasUsedArrowKeys={hasUsedArrowKeys}
        onSelect={onSelect}
        onCreateRequest={onCreateRequest}
        isLoading={isLoading}
      />
    </div>
  );

  return createPortal(dropdown, document.body);
}
