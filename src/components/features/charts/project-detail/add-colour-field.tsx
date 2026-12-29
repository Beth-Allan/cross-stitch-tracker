"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  ServerActionAdapter,
  type CreateSupplyData,
  type SupplySearchResult,
} from "@/components/features/supply-table";
import { InlineCreateDialog } from "@/components/features/supply-table/inline-create-dialog";
import { orderByBrand } from "@/components/features/supply-table/search-order";
import { SegmentedTypeToggle } from "@/components/features/supply-table/segmented-type-toggle";
import { SupplyCreateRefused } from "@/components/features/supply-table/supply-create-refused";
import { SupplySearchInput } from "@/components/features/supply-table/supply-search-input";
import { SupplySearchResults } from "@/components/features/supply-table/supply-search-results";
import { useSupplySearch } from "@/components/features/supply-table/use-supply-search";
import { FormField } from "../form-primitives/form-field";
import type { ProjectColour } from "./part-colours";
import type { PartWrite } from "./use-part-write";

const NONE_SKIPPED = new Set<string>();

interface AddColourFieldProps {
  projectId: string;
  colours: ProjectColour[];
  /** The box's own, so that it stays open, and its ticks wait, until an add has answered */
  write: PartWrite;
  /** Told the colour's row on the project's list, new or already there */
  onTick: (colourId: string) => void;
  disabled: boolean;
}

/**
 * The project's supply search, inside a part's colours box. A colour she picks joins the project at
 * once, before "Done", because the box can only tick what is on the project's list.
 */
export function AddColourField({
  projectId,
  colours,
  write,
  onTick,
  disabled,
}: AddColourFieldProps) {
  const id = useId();
  const router = useRouter();
  const [adapter] = useState(() => new ServerActionAdapter(projectId, () => router.refresh()));
  const search = useSupplySearch(adapter);
  const [creating, setCreating] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const { error, isPending, run, guardClose } = write;

  const onProject = useMemo(() => new Map(colours.map((c) => [c.supplyId, c.id])), [colours]);
  const onProjectIds = useMemo(() => new Set(onProject.keys()), [onProject]);
  const displayItems = useMemo(
    () => orderByBrand(search.searchResults, search.searchedFor, onProjectIds),
    [search.searchResults, search.searchedFor, onProjectIds],
  );
  const isOpen = search.hasAnswer && !isPending && !disabled;

  // The search sits low in the box, so its list and its answer can land behind the foot
  useEffect(() => {
    if (isOpen) resultsRef.current?.scrollIntoView({ block: "nearest" });
  }, [isOpen, displayItems]);
  useEffect(() => {
    if (said || error) answerRef.current?.scrollIntoView({ block: "nearest" });
  }, [said, error]);

  function addToProject({ type, id: supplyId }: SupplySearchResult) {
    switch (type) {
      case "THREAD":
        return adapter.addThread(supplyId, 0, 1);
      case "BEAD":
        return adapter.addBead(supplyId, 1);
      case "SPECIALTY":
        return adapter.addSpecialty(supplyId, 1);
    }
  }

  async function add(item: SupplySearchResult) {
    const result = await addToProject(item);
    if (result.success) {
      if (result.id) onTick(result.id);
      setSaid(`${labelOf(item)} is on the project's Supplies list now, and ticked here.`);
    } else {
      // It may be there already, added in another tab: the fresh list then has it to tick
      router.refresh();
    }
    return result;
  }

  function pick(item: SupplySearchResult) {
    setSaid("");
    search.setSearchText("");
    inputRef.current?.focus();
    const colourId = onProject.get(item.id);
    run(
      async () => (colourId ? { success: true } : add(item)),
      () => {
        if (!colourId) return;
        onTick(colourId);
        setSaid(`${labelOf(item)} was on the project already. It's ticked here.`);
      },
    );
  }

  function create(data: CreateSupplyData) {
    if (isPending) return;
    setSaid("");
    run(
      async () => {
        let created: SupplySearchResult;
        try {
          created = await adapter.createSupply(search.supplyType, data);
        } catch (refusal) {
          if (!(refusal instanceof SupplyCreateRefused)) throw refusal;
          return { success: false, error: refusal.message };
        }
        setCreating(null);
        search.setSearchText("");
        return add(created);
      },
      () => {},
    );
  }

  return (
    <div className="space-y-2">
      <FormField
        label="A colour not on the project yet"
        htmlFor={id}
        hint="It joins the project's Supplies list too, so you never enter a colour twice."
      >
        <div className="space-y-1.5">
          <div className="[&_button]:min-h-11 md:[&_button]:min-h-0">
            <SegmentedTypeToggle value={search.supplyType} onChange={search.setSupplyType} />
          </div>
          <div className="relative">
            <Search
              className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <SupplySearchInput
              id={id}
              ref={inputRef}
              search={search}
              isOpen={isOpen}
              displayItems={displayItems}
              skippedIds={NONE_SKIPPED}
              onPick={(item) => {
                if (isOpen) pick(item);
              }}
              onEscape={(e) => {
                if (search.searchText === "") return;
                // The first Escape is the search's; the box takes the next one
                e.stopPropagation();
                search.setSearchText("");
              }}
              placeholder="Search by number or name"
              aria-describedby={`${id}-hint`}
              className="pl-8"
            />
          </div>
          {isOpen && (
            <div
              ref={resultsRef}
              className="border-border bg-card scroll-mb-24 overflow-hidden rounded-lg border"
            >
              <SupplySearchResults
                displayItems={displayItems}
                existingIds={onProjectIds}
                canPickExisting
                searchText={search.searchText}
                highlightIndex={search.highlightIndex}
                hasUsedArrowKeys={search.hasUsedArrowKeys}
                onSelect={pick}
                onCreateRequest={setCreating}
                isLoading={search.isSearching}
              />
            </div>
          )}
        </div>
      </FormField>
      <div ref={answerRef} className="scroll-mb-24">
        {search.isSearchError && search.searchText.trim() !== "" && (
          <p role="alert" className="text-destructive text-sm">
            Search failed. Try again.
          </p>
        )}
        {error && creating === null && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <p role="status" className="text-foreground text-sm empty:hidden">
          {isPending ? "Adding..." : said}
        </p>
      </div>
      <InlineCreateDialog
        open={creating !== null}
        onClose={() => guardClose(() => setCreating(null))(false)}
        onSubmit={create}
        supplyType={search.supplyType}
        defaultCode={creating ?? ""}
        loadThreadBrands={adapter.loadThreadBrands}
        addsTo="the project"
        refusal={error}
      />
    </div>
  );
}

const labelOf = ({ code, name }: SupplySearchResult) => [code, name].filter(Boolean).join(" ");
