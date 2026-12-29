import { Input } from "@/components/ui/input";
import type { SupplySearchResult } from "./types";
import { optionId, SEARCH_RESULTS_ID } from "./supply-search-results";
import type { SupplySearch } from "./use-supply-search";

interface SupplySearchInputProps extends Pick<
  React.ComponentProps<"input">,
  "ref" | "id" | "placeholder" | "className" | "aria-describedby"
> {
  /** The app's form box, or a bare one that `className` dresses */
  as?: typeof Input | "input";
  search: SupplySearch;
  isOpen: boolean;
  /** The list as shown, which the arrow keys move along */
  displayItems: SupplySearchResult[];
  /** Those the arrow keys pass over, because they cannot be picked */
  skippedIds: Set<string>;
  onPick: (item: SupplySearchResult) => void;
  onEscape: (e: React.KeyboardEvent) => void;
}

/** The supply search's text box, with the keys that move along its list (`SupplySearchResults`). */
export function SupplySearchInput({
  as: Box = Input,
  search,
  isOpen,
  displayItems,
  skippedIds,
  onPick,
  onEscape,
  ...rest
}: SupplySearchInputProps) {
  const { searchText, setSearchText, highlightIndex, moveHighlight, hasUsedArrowKeys } = search;
  const highlighted: SupplySearchResult | undefined = displayItems[highlightIndex];

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveHighlight(1, displayItems, skippedIds);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveHighlight(-1, displayItems, skippedIds);
    } else if (e.key === "Enter" && highlighted) {
      e.preventDefault();
      if (!skippedIds.has(highlighted.id)) onPick(highlighted);
    } else if (e.key === "Escape") {
      onEscape(e);
    }
  }

  return (
    <Box
      {...rest}
      type="text"
      value={searchText}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchText(e.target.value)}
      onKeyDown={handleKeyDown}
      autoComplete="off"
      role="combobox"
      aria-expanded={isOpen}
      aria-controls={SEARCH_RESULTS_ID}
      aria-activedescendant={hasUsedArrowKeys && highlighted ? optionId(highlighted.id) : undefined}
      aria-autocomplete="list"
    />
  );
}
