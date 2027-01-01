"use client";

import { useState, useCallback, useTransition, useMemo, useEffect, useRef } from "react";
import { CircleDot, Gem, Link2, Sparkles, Package } from "lucide-react";
import { toast } from "sonner";
import { SupplyTableAddRow } from "./supply-table-add-row";
import { SUPPLY_TABLE_COLUMNS, SupplyTableDataRow } from "./supply-table-data-row";
import { SupplyTableSectionDivider } from "./supply-table-section-divider";
import { SupplyTableFooter } from "./supply-table-footer";
import { sayIfHeld } from "./say-if-held";
import { RemoveSupplyDialog } from "./remove-supply-dialog";
import { calculatedNeedFor, threadNeed } from "./thread-need";
import { tooBigToSave } from "@/lib/validations/fields";
import { EmptyState } from "@/components/ui/empty-state";
import { NotInUseRows, TickAllButton } from "@/components/features/shared-projects/supply-tick";
import type { SharedSupplyRow } from "@/types/shared-projects";
import type { PartUsing, SupplyRow, SupplyTableProps, SupplyType } from "./types";
import { DEFAULT_CALC_PARAMS, HEADER_CLASS, shownFigures } from "./types";

interface SupplyTableInternalProps extends SupplyTableProps {
  isLoading?: boolean;
}

interface SentStitchCount {
  count: number;
  saved: Promise<boolean | number>;
  settled: boolean;
}

const NONE_LEFT_OUT: SharedSupplyRow[] = [];

const FIELD_LABELS = { stitchCount: "Stitch count", need: "Need", have: "Have" } as const;

/**
 * Root SupplyTable component composing all sub-components into the complete
 * unified supply table. Consumers (project detail page, supply takeover flow)
 * import this as their single entry point.
 *
 * Renders grouped sections (Thread/Beads/Specialty) with:
 * - Persistent add row with autocomplete search
 * - Data rows with inline editing
 * - Section dividers with count badges
 * - Footer with running totals
 * - Empty state when no supplies exist
 * - Loading skeleton state
 */
export function SupplyTable({
  threads,
  beads,
  specialty,
  adapter,
  calcParams,
  sharing,
  existingSupplyIds,
  partsUsing,
  isLoading,
}: SupplyTableInternalProps) {
  const notInUse = sharing?.notInUse ?? NONE_LEFT_OUT;
  const [newRowIds, setNewRowIds] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();
  // The question outlives its closing, so its words stay put while the box fades out
  const [removal, setRemoval] = useState<{ row: SupplyRow; parts: PartUsing[] } | null>(null);
  const [isAskingRemoval, setIsAskingRemoval] = useState(false);

  const mergedCalcParams = useMemo(() => ({ ...DEFAULT_CALC_PARAMS, ...calcParams }), [calcParams]);

  // Track previous calcParams to detect actual changes (skip initial mount)
  const prevCalcParamsRef = useRef<string | null>(null);

  // Keep adapter's calcParams in sync
  useEffect(() => {
    if (
      "setCalcParams" in adapter &&
      typeof (adapter as Record<string, unknown>).setCalcParams === "function"
    ) {
      (
        adapter as Record<string, unknown> & { setCalcParams: (p: typeof mergedCalcParams) => void }
      ).setCalcParams(mergedCalcParams);
    }
  }, [adapter, mergedCalcParams]);

  // Keep adapter's rows in sync (for ServerActionAdapter's isNeedOverridden lookup)
  const allRows = useMemo(() => [...threads, ...beads, ...specialty], [threads, beads, specialty]);
  useEffect(() => {
    if (
      "setRows" in adapter &&
      typeof (adapter as Record<string, unknown>).setRows === "function"
    ) {
      (adapter as Record<string, unknown> & { setRows: (r: typeof allRows) => void }).setRows(
        allRows,
      );
    }
  }, [adapter, allRows]);

  // Bulk recalculation when calcParams change (not on initial mount), for rows nothing has saved:
  // the creation flow's. A saved project's fabric, count and settings rework its figures on the
  // server inside the same save, which reports its own failure.
  useEffect(() => {
    if (adapter.reworksNeedsOnServer) return;
    const key = JSON.stringify(mergedCalcParams);
    if (prevCalcParamsRef.current === null) {
      // Initial mount — just record, don't recalculate
      prevCalcParamsRef.current = key;
      return;
    }
    if (prevCalcParamsRef.current === key) return;
    prevCalcParamsRef.current = key;

    // Recalculate all non-overridden thread rows with stitchCount > 0. A line the calculator
    // cannot read keeps its figure, as it does on the server: a setting says nothing about it.
    for (const row of threads) {
      if (row.isNeedOverridden || row.stitchCount <= 0) continue;
      if (threadNeed(row.stitchCount, mergedCalcParams, row.line) === null) continue;
      adapter.updateQuantity("THREAD", row.id, "stitchCount", row.stitchCount);
    }
  }, [mergedCalcParams, threads, adapter]);

  // A stitch count reaches the row's props only with the refresh after its save, so leaving the
  // Stitches cell by clicking "back to calculated" would otherwise work the figure out from the
  // old count. Kept until the rows change after its save has answered: rows can change sooner
  // than that, for a sort or another row's refresh.
  const sentStitchCounts = useRef(new Map<string, SentStitchCount>());
  useEffect(() => {
    for (const [junctionId, sent] of sentStitchCounts.current) {
      if (sent.settled) sentStitchCounts.current.delete(junctionId);
    }
  }, [threads]);

  // Derive existing supply IDs from all sections for add-row disabled items
  const existingIds = useMemo(() => {
    if (existingSupplyIds) return existingSupplyIds;
    const ids = new Set<string>();
    for (const row of threads) ids.add(row.supplyId);
    for (const row of beads) ids.add(row.supplyId);
    for (const row of specialty) ids.add(row.supplyId);
    for (const { supplyId } of notInUse) ids.add(supplyId);
    return ids;
  }, [existingSupplyIds, threads, beads, specialty, notInUse]);

  const totalCount = threads.length + beads.length + specialty.length;

  const handleRowAdded = useCallback((newId?: string) => {
    if (newId) {
      setNewRowIds((prev) => new Set(prev).add(newId));
      setTimeout(() => {
        setNewRowIds((prev) => {
          const next = new Set(prev);
          next.delete(newId);
          return next;
        });
      }, 250); // 200ms animation + 50ms buffer
    }
  }, []);

  // Resolves to whether the write landed, so the row can roll its optimistic value back
  // instead of showing a number the server never accepted, or to the have it was held to
  const handleUpdateQuantity = useCallback(
    (
      type: SupplyType,
      junctionId: string,
      field: "stitchCount" | "need" | "have",
      value: number,
    ): Promise<boolean | number> => {
      const tooBig = tooBigToSave(FIELD_LABELS[field], value);
      if (tooBig) {
        toast.error(tooBig);
        return Promise.resolve(false);
      }

      const saved = new Promise<boolean | number>((resolve) => {
        startTransition(async () => {
          try {
            const result = await adapter.updateQuantity(type, junctionId, field, value);
            if (!result.success) {
              toast.error(result.error ?? "Couldn't update value. Try again.");
              resolve(false);
              return;
            }
            sayIfHeld(value, result.have);
            resolve(result.have ?? result.need ?? true);
          } catch (error) {
            console.error("Update supply quantity failed:", error);
            toast.error("Couldn't update value. Try again.");
            resolve(false);
          }
        });
      });

      if (field === "stitchCount") {
        const sent: SentStitchCount = { count: value, saved, settled: false };
        sentStitchCounts.current.set(junctionId, sent);
        void saved.then(() => {
          sent.settled = true;
        });
      }
      return saved;
    },
    [adapter],
  );

  const handleBackToCalculated = useCallback(
    (row: SupplyRow) => {
      startTransition(async () => {
        try {
          // Waiting means a refused count never gives a figure the stitches don't match
          const sent = sentStitchCounts.current.get(row.id);
          const stitchCount =
            sent && (await sent.saved) ? sent.count || (row.partsSum ?? 0) : row.stitchCount;
          const need = calculatedNeedFor({ ...row, stitchCount }, mergedCalcParams);
          if (need === null) return;

          const result = await adapter.backToCalculated(row.id, need);
          if (!result.success) {
            toast.error(result.error ?? "Couldn't update value. Try again.");
          }
        } catch (error) {
          console.error("Back to calculated failed:", error);
          toast.error("Couldn't update value. Try again.");
        }
      });
    },
    [adapter, mergedCalcParams],
  );

  const handleUseWorkedOut = useCallback(
    async (row: SupplyRow) => {
      try {
        const result = await adapter.backToWorkedOut?.(row.id);
        if (result && !result.success) toast.error(result.error);
      } catch (error) {
        console.error("Back to the shared need failed:", error);
        toast.error("Couldn't update value. Try again.");
      }
    },
    [adapter],
  );

  const choose = useCallback(
    async (supplies: SharedSupplyRow[], isUsed: boolean) => {
      try {
        const keys = supplies.map(({ kind, supplyId }) => ({ kind, supplyId }));
        const result = await adapter.choose?.(keys, isUsed);
        if (result && !result.success) toast.error(result.error);
      } catch (error) {
        console.error("Choosing a project's shared supplies failed:", error);
        toast.error("Couldn't save that. Try again.");
      }
    },
    [adapter],
  );
  const chooseRows = (rows: SupplyRow[], isUsed: boolean) =>
    choose(
      rows.flatMap(({ shared }) => shared ?? []),
      isUsed,
    );
  const tick = sharing && {
    projectName: sharing.projectName,
    onChoose: (row: SupplyRow, isUsed: boolean) => chooseRows([row], isUsed),
  };
  const deselectAll = (label: string, rows: SupplyRow[]) =>
    sharing &&
    rows.length > 0 && (
      <TickAllButton onClick={() => chooseRows(rows, false)}>
        Deselect all <span className="sr-only">{label}</span>
      </TickAllButton>
    );

  const removeRow = useCallback(
    (type: SupplyType, junctionId: string) => {
      startTransition(async () => {
        try {
          const result = await adapter.remove(type, junctionId);
          if (!result.success) {
            toast.error(result.error ?? "Couldn't remove supply. Try again.");
          }
        } catch (error) {
          console.error("Remove supply failed:", error);
          toast.error("Couldn't remove supply. Try again.");
        }
      });
    },
    [adapter],
  );

  const handleDelete = useCallback(
    (type: SupplyType, junctionId: string) => {
      const row = allRows.find(({ id }) => id === junctionId);
      const parts = partsUsing?.(junctionId) ?? [];
      if (!row || parts.length === 0) {
        removeRow(type, junctionId);
        return;
      }
      setRemoval({ row, parts });
      setIsAskingRemoval(true);
    },
    [allRows, partsUsing, removeRow],
  );

  const needed = (rows: SupplyRow[]) =>
    rows.reduce((sum, row) => sum + (shownFigures(row).need ?? 0), 0);
  const unknownNeedCount = threads.filter((row) => shownFigures(row).need === null).length;
  const heading = (label: string) =>
    sharing ? (
      <span className="flex items-center gap-1">
        <Link2 role="img" aria-label="Shared" className="hidden size-3 shrink-0 md:block" />
        {label}
      </span>
    ) : (
      label
    );

  return (
    <div className="border-border bg-card overflow-hidden rounded-lg border">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" style={{ tableLayout: "fixed" }}>
          <thead>
            <tr className="bg-card">
              <th scope="col" style={{ width: sharing ? "44%" : "41%" }} className={HEADER_CLASS}>
                Colour
              </th>
              <th scope="col" style={{ width: "14%" }} className={HEADER_CLASS}>
                Stitches
              </th>
              <th scope="col" style={{ width: "24px" }} className={HEADER_CLASS} />
              <th scope="col" style={{ width: "16%" }} className={HEADER_CLASS}>
                {heading("Need")}
              </th>
              <th scope="col" style={{ width: "10%" }} className={HEADER_CLASS}>
                {heading("Have")}
              </th>
              <th scope="col" style={{ width: "6%" }} className={HEADER_CLASS}>
                Status
              </th>
              <th scope="col" style={{ width: "32px" }} className={HEADER_CLASS} />
            </tr>
          </thead>
          <tbody>
            <SupplyTableAddRow
              adapter={adapter}
              calcParams={mergedCalcParams}
              existingSupplyIds={existingIds}
              onRowAdded={handleRowAdded}
            />

            <SupplyTableSectionDivider
              icon={CircleDot}
              label="Thread"
              count={threads.length}
              showsNone={totalCount === 0 && notInUse.length > 0}
              action={deselectAll("Thread", threads)}
            />
            {threads.map((row) => (
              <SupplyTableDataRow
                key={row.id}
                row={row}
                onUpdateQuantity={handleUpdateQuantity}
                onDelete={handleDelete}
                onUseWorkedOut={handleUseWorkedOut}
                tick={tick}
                isNew={newRowIds.has(row.id)}
                calculatedNeed={calculatedNeedFor(row, mergedCalcParams)}
                onBackToCalculated={handleBackToCalculated}
              />
            ))}

            <SupplyTableSectionDivider
              icon={Gem}
              label="Beads"
              count={beads.length}
              action={deselectAll("Beads", beads)}
            />
            {beads.map((row) => (
              <SupplyTableDataRow
                key={row.id}
                row={row}
                onUpdateQuantity={handleUpdateQuantity}
                onDelete={handleDelete}
                onUseWorkedOut={handleUseWorkedOut}
                tick={tick}
                isNew={newRowIds.has(row.id)}
              />
            ))}

            <SupplyTableSectionDivider
              icon={Sparkles}
              label="Specialty"
              count={specialty.length}
              action={deselectAll("Specialty", specialty)}
            />
            {specialty.map((row) => (
              <SupplyTableDataRow
                key={row.id}
                row={row}
                onUpdateQuantity={handleUpdateQuantity}
                onDelete={handleDelete}
                onUseWorkedOut={handleUseWorkedOut}
                tick={tick}
                isNew={newRowIds.has(row.id)}
              />
            ))}

            {sharing && notInUse.length > 0 && (
              <NotInUseRows
                supplies={notInUse}
                projectName={sharing.projectName}
                columns={SUPPLY_TABLE_COLUMNS}
                onChoose={choose}
              />
            )}

            {totalCount === 0 && notInUse.length === 0 && !isLoading && (
              <tr>
                <td colSpan={7}>
                  <EmptyState
                    icon={Package}
                    title="No supplies added yet"
                    description="Start typing a supply code above to add your first colour."
                  />
                </td>
              </tr>
            )}

            {isLoading && (
              <>
                {[1, 2, 3].map((i) => (
                  <tr key={`skeleton-${i}`}>
                    <td className="border-muted border-b px-3 py-[5px]">
                      <div className="flex items-center gap-2">
                        <div className="animate-skeleton-pulse bg-muted h-4 w-4 rounded" />
                        <div className="animate-skeleton-pulse bg-muted h-3 w-12 rounded" />
                        <div className="animate-skeleton-pulse bg-muted h-3 w-20 rounded" />
                      </div>
                    </td>
                    <td className="border-muted border-b px-3 py-[5px]">
                      <div className="animate-skeleton-pulse bg-muted h-3 w-8 rounded" />
                    </td>
                    <td className="border-muted w-6 border-b py-[5px]" />
                    <td className="border-muted border-b px-3 py-[5px]">
                      <div className="animate-skeleton-pulse bg-muted h-3 w-8 rounded" />
                    </td>
                    <td className="border-muted border-b px-3 py-[5px]">
                      <div className="animate-skeleton-pulse bg-muted h-3 w-6 rounded" />
                    </td>
                    <td className="border-muted border-b px-3 py-[5px]">
                      <div className="animate-skeleton-pulse bg-muted h-4 w-4 rounded-full" />
                    </td>
                    <td className="border-muted w-8 border-b py-[5px]" />
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
      <SupplyTableFooter
        threadCount={threads.length}
        beadCount={beads.length}
        specialtyCount={specialty.length}
        totalSkeinsNeeded={needed(threads)}
        totalItemsNeeded={needed(allRows)}
        unknownNeedCount={unknownNeedCount}
        isSoFar={allRows.some((row) => shownFigures(row).soFar.length > 0)}
        sharedList={
          sharing && {
            supplies: totalCount + notInUse.length,
            isMixed:
              beads.length + specialty.length > 0 || notInUse.some(({ kind }) => kind !== "thread"),
          }
        }
      />
      {removal && (
        <RemoveSupplyDialog
          open={isAskingRemoval}
          onOpenChange={setIsAskingRemoval}
          row={removal.row}
          parts={removal.parts}
          onConfirm={() => removeRow(removal.row.type, removal.row.id)}
        />
      )}
    </div>
  );
}
