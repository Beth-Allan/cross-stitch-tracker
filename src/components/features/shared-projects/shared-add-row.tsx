"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { usePartWrite } from "@/components/features/charts/project-detail/use-part-write";
import {
  InlineCreateDialog,
  orderByBrand,
  SegmentedTypeToggle,
  SupplyCreateRefused,
  SupplySearchInput,
  useSupplySearch,
  type CreateSupplyData,
  type SupplySearchResult,
} from "@/components/features/supply-table";
import { buildCreateFn } from "@/components/features/supply-table/create-supply";
import { PortalAutocomplete } from "@/components/features/supply-table/portal-autocomplete";
import { SupplySearchList } from "@/components/features/supply-table/supply-search-list";
import { loadThreadBrands } from "@/components/features/supply-table/thread-brands";
import type { SupplyType } from "@/components/features/supply-table/types";
import { addSharedSupply } from "@/lib/actions/shared-supply-actions";
import type { SharedLine } from "@/types/shared-projects";

const KIND_OF: Record<SupplyType, SharedLine["kind"]> = {
  THREAD: "thread",
  BEAD: "bead",
  SPECIALTY: "specialty",
};

const createSupply = buildCreateFn();

function searchOf(list: SupplySearchList) {
  return {
    prepareSearch: () => list.prepare(),
    searchSupplies: (type: SupplyType, query: string) => list.search(type, query),
  };
}

/**
 * The shared list's search row. What she picks goes on the list at once, in use on every project:
 * stitches are each project's own, so there is nothing to ask for here.
 */
export function SharedAddRow({
  sharedProjects,
  listedIds,
  columns,
}: {
  sharedProjects: { id: string; name: string };
  /** The supplies on the shared list already, ticked or not */
  listedIds: Set<string>;
  columns: number;
}) {
  const router = useRouter();
  const [list] = useState(() => new SupplySearchList());
  const [adapter] = useState(() => searchOf(list));
  const search = useSupplySearch(adapter);
  const [creating, setCreating] = useState<string | null>(null);
  const [added, setAdded] = useState<SupplySearchResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { error, isPending, run, guardClose } = usePartWrite();

  const displayItems = useMemo(
    () => orderByBrand(search.searchResults, search.searchedFor, listedIds),
    [search.searchResults, search.searchedFor, listedIds],
  );

  async function add(item: SupplySearchResult) {
    setAdded(null);
    try {
      const supply = { kind: KIND_OF[item.type], supplyId: item.id };
      const result = await addSharedSupply(sharedProjects.id, supply);
      if (result.success) {
        setAdded(item);
        return;
      }
      toast.error(result.error);
      // It may be there already, added in another tab: the fresh list then shows it
      router.refresh();
    } catch (failure) {
      console.error("Adding a shared supply failed:", failure);
      toast.error("Couldn't add supply. Try again.");
    }
  }

  function pick(item: SupplySearchResult) {
    search.setSearchText("");
    inputRef.current?.focus();
    void add(item);
  }

  function create(data: CreateSupplyData) {
    if (isPending) return;
    run(
      async () => {
        let created: SupplySearchResult;
        try {
          created = await createSupply(search.supplyType, data);
        } catch (refusal) {
          if (!(refusal instanceof SupplyCreateRefused)) throw refusal;
          return { success: false, error: refusal.message };
        }
        // Made by now, so if the add fails the search still finds it
        list.add(created);
        await add(created);
        return { success: true };
      },
      () => {
        setCreating(null);
        search.setSearchText("");
      },
    );
  }

  return (
    <tr className="bg-primary/[0.03] border-primary/20 border-b-2">
      <td className="px-2 py-1.5" colSpan={columns}>
        <div className="flex max-w-sm flex-col gap-1.5">
          <div className="[&_button]:min-h-11 md:[&_button]:min-h-0">
            <SegmentedTypeToggle value={search.supplyType} onChange={search.setSupplyType} />
          </div>
          <SupplySearchInput
            as="input"
            ref={inputRef}
            search={search}
            isOpen={search.hasAnswer}
            displayItems={displayItems}
            skippedIds={listedIds}
            onPick={pick}
            onEscape={(e) => {
              e.preventDefault();
              search.setSearchText("");
            }}
            placeholder="Search by code or name..."
            className="border-border bg-card text-foreground focus:border-primary focus:ring-primary/15 min-h-11 w-full rounded border px-2 py-1 text-base transition-colors focus:ring-2 focus:outline-none md:min-h-0 md:text-sm"
          />
          {search.isSearchError && search.searchText.trim() !== "" && (
            <p role="alert" className="text-destructive text-xs">
              Search failed. Try again.
            </p>
          )}
          <p role="status" className="text-muted-foreground text-xs empty:hidden">
            {added && listedIds.has(added.id) && `${labelOf(added)} is on the shared list.`}
          </p>
        </div>
        <PortalAutocomplete
          isOpen={search.hasAnswer}
          displayItems={displayItems}
          existingIds={listedIds}
          searchText={search.searchText}
          highlightIndex={search.highlightIndex}
          hasUsedArrowKeys={search.hasUsedArrowKeys}
          onSelect={pick}
          onCreateRequest={(text) => guardClose(() => setCreating(text))(true)}
          onClose={() => search.setSearchText("")}
          anchorRef={inputRef}
          isLoading={search.isSearching}
        />
        <InlineCreateDialog
          open={creating !== null}
          onClose={() => guardClose(() => setCreating(null))(false)}
          onSubmit={create}
          supplyType={search.supplyType}
          defaultCode={creating ?? ""}
          loadThreadBrands={loadThreadBrands}
          addsTo={sharedProjects.name}
          refusal={error}
        />
      </td>
    </tr>
  );
}

const labelOf = ({ code, name }: SupplySearchResult) => [code, name].filter(Boolean).join(" ");
