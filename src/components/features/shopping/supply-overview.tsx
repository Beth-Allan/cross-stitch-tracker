"use client";

import { useDeferredValue, useMemo } from "react";
import { Search, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "./search-input";
import { QuantityControl } from "./quantity-control";
import type { OnUpdateAcquired, ShoppingFabricLine, ShoppingLine } from "@/types/shopping";
import { hasCeiling, isStillToBuy } from "@/lib/utils/kitting";
import { brandWithLine } from "@/lib/utils/supply-label";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";

interface SupplyOverviewProps {
  threads: ShoppingLine[];
  beads: ShoppingLine[];
  specialty: ShoppingLine[];
  fabrics: ShoppingFabricLine[];
  onUpdateAcquired: OnUpdateAcquired;
  pendingIds: Set<string>;
  failedIds: Set<string>;
  supplySearchQuery: string;
  onSupplySearchChange: (value: string) => void;
}

interface AggregatedSupply {
  supplyId: string;
  brandName: string;
  lineName: string | null;
  code: string;
  colorName: string;
  hexColor: string | null;
  discontinued?: boolean;
  substituteNote?: string | null;
  unit: string;
  /** The sum of the known needs only — an unknown one has no figure to add. */
  totalRequired: number;
  totalAcquired: number;
  /** Lines whose need is unknown (THR-011): while any exists the supply is still to buy. */
  unknownCount: number;
  /** Why the total may still grow, a line for each project whose parts are not all counted. */
  soFar: string[];
  items: [ShoppingLine, ...ShoppingLine[]];
}

function aggregateSupplies(supplies: ShoppingLine[]): AggregatedSupply[] {
  const map = new Map<string, Omit<AggregatedSupply, "soFar">>();

  for (const supply of supplies) {
    const existing = map.get(supply.supplyId);
    const unknown = supply.quantityRequired === null ? 1 : 0;
    if (existing) {
      existing.totalRequired += supply.quantityRequired ?? 0;
      existing.totalAcquired += supply.quantityAcquired;
      existing.unknownCount += unknown;
      existing.items.push(supply);
    } else {
      map.set(supply.supplyId, {
        supplyId: supply.supplyId,
        brandName: supply.brandName,
        lineName: supply.lineName,
        code: supply.code,
        colorName: supply.colorName,
        hexColor: supply.hexColor,
        discontinued: supply.discontinued,
        substituteNote: supply.substituteNote,
        unit: supply.unit,
        totalRequired: supply.quantityRequired ?? 0,
        totalAcquired: supply.quantityAcquired,
        unknownCount: unknown,
        items: [supply],
      });
    }
  }

  return Array.from(map.values(), (supply) => ({ ...supply, soFar: soFarReasons(supply.items) }));
}

/** How many of `removed` each line gives up: what one holds past its known need goes first. */
function takeBack(items: ShoppingLine[], removed: number): Map<ShoppingLine, number> {
  const shares = new Map<ShoppingLine, number>();
  let remaining = removed;
  const take = (item: ShoppingLine, spare: number) => {
    const share = Math.min(spare, remaining);
    if (share <= 0) return;
    shares.set(item, (shares.get(item) ?? 0) + share);
    remaining -= share;
  };
  for (const item of items) {
    if (item.quantityRequired !== null) take(item, item.quantityAcquired - item.quantityRequired);
  }
  for (const item of items) take(item, item.quantityAcquired - (shares.get(item) ?? 0));
  return shares;
}

function soFarReasons(items: ShoppingLine[]): string[] {
  return items.flatMap(({ soFar, projectName, isShared }) => {
    if (!soFar) return [];
    // A shared line's reason names its project already
    return [items.length === 1 || isShared ? soFar : `${projectName}: ${soFar}`];
  });
}

/** Whether the supply still has something to buy, by the rule each of its lines is read by. */
function isStillNeeded(supply: AggregatedSupply): boolean {
  return isStillToBuy({
    quantityRequired: supply.unknownCount > 0 ? null : supply.totalRequired,
    quantityAcquired: supply.totalAcquired,
    soFar: supply.soFar[0],
  });
}

/**
 * How many of `added` each line takes. Every known figure fills first, a so-far one's included; the
 * rest goes to the first line with no ceiling, which would otherwise take every skein and leave a
 * known need short.
 */
function shareOut(items: ShoppingLine[], added: number): Map<ShoppingLine, number> {
  const shares = new Map<ShoppingLine, number>();
  let remaining = added;
  for (const item of items) {
    if (item.quantityRequired === null) continue;
    const share = Math.min(item.quantityRequired - item.quantityAcquired, remaining);
    if (share <= 0) continue;
    shares.set(item, share);
    remaining -= share;
  }
  const open = items.find((item) => !hasCeiling(item));
  if (open && remaining > 0) shares.set(open, (shares.get(open) ?? 0) + remaining);
  return shares;
}

function filterAggregatedSupplies(
  aggregated: AggregatedSupply[],
  searchTerm: string,
): AggregatedSupply[] {
  if (!searchTerm) return aggregated;
  const lower = searchTerm.toLowerCase();
  return aggregated.filter(
    (s) =>
      s.brandName.toLowerCase().includes(lower) ||
      (s.lineName?.toLowerCase().includes(lower) ?? false) ||
      s.code.toLowerCase().includes(lower) ||
      s.colorName.toLowerCase().includes(lower),
  );
}

export function SupplyOverview({
  threads,
  beads,
  specialty,
  fabrics,
  onUpdateAcquired,
  pendingIds,
  failedIds,
  supplySearchQuery,
  onSupplySearchChange,
}: SupplyOverviewProps) {
  const deferredSearch = useDeferredValue(supplySearchQuery);

  const aggregatedThreads = useMemo(() => aggregateSupplies(threads), [threads]);
  const aggregatedBeads = useMemo(() => aggregateSupplies(beads), [beads]);
  const aggregatedSpecialty = useMemo(() => aggregateSupplies(specialty), [specialty]);

  const filteredAggThreads = useMemo(
    () => filterAggregatedSupplies(aggregatedThreads, deferredSearch),
    [aggregatedThreads, deferredSearch],
  );
  const filteredAggBeads = useMemo(
    () => filterAggregatedSupplies(aggregatedBeads, deferredSearch),
    [aggregatedBeads, deferredSearch],
  );
  const filteredAggSpecialty = useMemo(
    () => filterAggregatedSupplies(aggregatedSpecialty, deferredSearch),
    [aggregatedSpecialty, deferredSearch],
  );

  const hasAny =
    threads.length > 0 || beads.length > 0 || specialty.length > 0 || fabrics.length > 0;

  if (!hasAny) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <ShoppingBag className="text-muted-foreground/40 mb-3 h-8 w-8" />
        <p className="text-muted-foreground text-sm">Select projects to see supply needs</p>
      </div>
    );
  }

  const isSupplySearchActive = deferredSearch.length > 0;
  const hasFilteredResults =
    filteredAggThreads.length > 0 ||
    filteredAggBeads.length > 0 ||
    filteredAggSpecialty.length > 0 ||
    (!isSupplySearchActive && fabrics.length > 0);

  return (
    <div className="flex flex-col gap-8">
      <SearchInput
        value={supplySearchQuery}
        onChange={onSupplySearchChange}
        placeholder="Search supplies..."
        ariaLabel="Search supplies"
      />

      {!hasFilteredResults && isSupplySearchActive ? (
        <EmptyState
          icon={Search}
          title="No supplies match your search"
          description="Try a different brand, code, or color name"
        />
      ) : (
        <>
          {filteredAggThreads.length > 0 && (
            <SupplySection
              label="Threads"
              aggregated={filteredAggThreads}
              type="thread"
              onUpdateAcquired={onUpdateAcquired}
              pendingIds={pendingIds}
              failedIds={failedIds}
            />
          )}
          {filteredAggBeads.length > 0 && (
            <SupplySection
              label="Beads"
              aggregated={filteredAggBeads}
              type="bead"
              onUpdateAcquired={onUpdateAcquired}
              pendingIds={pendingIds}
              failedIds={failedIds}
            />
          )}
          {filteredAggSpecialty.length > 0 && (
            <SupplySection
              label="Specialty"
              aggregated={filteredAggSpecialty}
              type="specialty"
              onUpdateAcquired={onUpdateAcquired}
              pendingIds={pendingIds}
              failedIds={failedIds}
            />
          )}
          {fabrics.length > 0 && !isSupplySearchActive && <FabricSection fabrics={fabrics} />}
        </>
      )}
    </div>
  );
}

function SupplySection({
  label,
  aggregated,
  type,
  onUpdateAcquired,
  pendingIds,
  failedIds,
}: {
  label: string;
  aggregated: AggregatedSupply[];
  type: "thread" | "bead" | "specialty";
  onUpdateAcquired: OnUpdateAcquired;
  pendingIds: Set<string>;
  failedIds: Set<string>;
}) {
  const unfulfilled = aggregated.filter(isStillNeeded);
  const fulfilled = aggregated.filter((supply) => !isStillNeeded(supply));

  return (
    <div>
      <h3 className="font-heading text-foreground mb-2 text-base font-semibold">
        {label}
        <span className="text-muted-foreground ml-2 text-sm font-normal">
          ({aggregated.length} type{aggregated.length !== 1 ? "s" : ""}
          {unfulfilled.length > 0 && `, ${unfulfilled.length} still needed`})
        </span>
      </h3>
      <div className="flex flex-col gap-1">
        {unfulfilled.map((supply) => (
          <AggregatedSupplyRow
            key={supply.supplyId}
            supply={supply}
            type={type}
            onUpdateAcquired={onUpdateAcquired}
            pendingIds={pendingIds}
            failedIds={failedIds}
          />
        ))}
        {fulfilled.map((supply) => (
          <AggregatedSupplyRow
            key={supply.supplyId}
            supply={supply}
            type={type}
            onUpdateAcquired={onUpdateAcquired}
            pendingIds={pendingIds}
            failedIds={failedIds}
          />
        ))}
      </div>
    </div>
  );
}

function AggregatedSupplyRow({
  supply,
  type,
  onUpdateAcquired,
  pendingIds,
  failedIds,
}: {
  supply: AggregatedSupply;
  type: "thread" | "bead" | "specialty";
  onUpdateAcquired: OnUpdateAcquired;
  pendingIds: Set<string>;
  failedIds: Set<string>;
}) {
  const isFulfilled = !isStillNeeded(supply);
  const allUnknown = supply.unknownCount === supply.items.length;
  const projectNames = supply.items.map((i) => i.projectName).join(", ");

  return (
    <div
      className={cn(
        "rounded-lg border p-3",
        isFulfilled ? "border-selected-border bg-selected" : "border-border bg-card",
      )}
    >
      <div className="flex items-center gap-3">
        <ColorSwatch hexColor={supply.hexColor} size="sm" />
        <div className="min-w-0 flex-1">
          <span className="text-foreground text-sm font-semibold">
            {brandWithLine(supply.brandName, supply.lineName)} {supply.code}
          </span>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {supply.colorName} · {projectNames}
          </p>
          <DiscontinuedLine
            discontinued={supply.discontinued}
            substituteNote={supply.substituteNote}
          />
        </div>
        <QuantityControl
          acquired={supply.totalAcquired}
          required={allUnknown ? null : supply.totalRequired}
          plusUnknown={supply.unknownCount > 0}
          soFar={supply.soFar.length > 0}
          isPending={supply.items.some((i) => pendingIds.has(i.junctionId))}
          hasError={supply.items.some((i) => failedIds.has(i.junctionId))}
          onChange={(newValue) => {
            if (supply.items.length === 1) {
              onUpdateAcquired(type, supply.items[0].junctionId, newValue);
            } else {
              const remaining = newValue - supply.totalAcquired;
              if (remaining > 0) {
                for (const [item, share] of shareOut(supply.items, remaining)) {
                  onUpdateAcquired(type, item.junctionId, item.quantityAcquired + share);
                }
              } else if (remaining < 0) {
                for (const [item, share] of takeBack(supply.items, -remaining)) {
                  onUpdateAcquired(type, item.junctionId, item.quantityAcquired - share);
                }
              }
            }
          }}
        />
      </div>
      {supply.soFar.map((reason) => (
        <p key={reason} className="text-muted-foreground pl-8 text-xs">
          {reason}
        </p>
      ))}
    </div>
  );
}

function FabricSection({ fabrics }: { fabrics: ShoppingFabricLine[] }) {
  return (
    <div>
      <h3 className="font-heading text-foreground mb-2 text-base font-semibold">
        Fabric
        <span className="text-muted-foreground ml-2 text-sm font-normal">
          ({fabrics.length} need{fabrics.length === 1 ? "s" : ""} fabric)
        </span>
      </h3>
      <div className="flex flex-col gap-1">
        {fabrics.map((fabric) => (
          <div
            key={fabric.projectId}
            className="border-border bg-card flex items-center gap-3 rounded-lg border p-4"
          >
            <div className="min-w-0 flex-1">
              <span className="text-foreground text-sm font-semibold">{fabric.projectName}</span>
              <p className="text-muted-foreground mt-1 text-xs">
                {fabric.stitchesWide} × {fabric.stitchesHigh} stitches
                {fabric.sharedIn && ` · one of ${fabric.sharedIn.name}`}
              </p>
              <p className="text-warning mt-1 text-xs">Needs fabric</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
