"use client";

import { useCallback } from "react";
import { Link2 } from "lucide-react";
import { SearchableSelect } from "./searchable-select";
import { EditableNumber } from "@/components/features/charts/editable-number";
import { type CalcParams, type FabricOption } from "@/components/features/supply-table/types";
import { countFor } from "@/components/features/supply-table/thread-need";
import { isStrandCount } from "@/types/supply";
import { FABRIC_COUNTS } from "@/types/fabric";
import { FIT_NOT_CHECKED, sizeOnSharedPiece } from "@/lib/utils/shared-fabric";
import { formatSize, stitchedSize, type DesignToSize } from "@/lib/utils/stitched-size";

export interface CalculatorCardProps {
  calcParams: CalcParams;
  onCalcParamsChange: (params: CalcParams) => void;
  fabricId: string | null;
  onFabricChange: (fabricId: string | null, fabricCount?: number) => void;
  /** null when the fabric query failed -- [] means there is genuinely no unassigned fabric */
  fabricOptions: FabricOption[] | null;
  /** The project's own count, which the figures go back to when the fabric is cleared. */
  plannedFabricCount: number | null;
  /** The design that goes on the fabric. Width and height are 0 when not recorded. */
  design: Omit<DesignToSize, "overCount"> & { name: string };
}

function sizeOn(fabricCount: number, design: DesignToSize & { name: string }): string {
  const size = stitchedSize(design, fabricCount);
  return size
    ? sizeOnSharedPiece(design.name, `${formatSize(size)} on it`)
    : `${design.name} has no width and height recorded, so there is no size to show. ${FIT_NOT_CHECKED}`;
}

export function CalculatorCard({
  calcParams,
  onCalcParamsChange,
  fabricId,
  onFabricChange,
  fabricOptions,
  plannedFabricCount,
  design,
}: CalculatorCardProps) {
  const picked = fabricOptions?.find(({ value }) => value === fabricId);

  const handleFabricSelect = useCallback(
    (value: string | null) => {
      // Clearing must hand back a count too, or the cleared piece's count stays on screen and
      // every thread figure is worked at it until a reload shows the no-fabric count.
      const count =
        value === null
          ? countFor({ fabricCount: undefined, plannedFabricCount })
          : fabricOptions?.find((f) => f.value === value)?.count;
      onFabricChange(value, count);
    },
    [fabricOptions, onFabricChange, plannedFabricCount],
  );

  const handleOverChange = useCallback(
    (over: 1 | 2) => {
      onCalcParamsChange({ ...calcParams, overCount: over });
    },
    [calcParams, onCalcParamsChange],
  );

  const handleStrandsChange = useCallback(
    (value: number) => {
      if (isStrandCount(value)) {
        onCalcParamsChange({ ...calcParams, strandCount: value });
      }
    },
    [calcParams, onCalcParamsChange],
  );

  const handleWasteChange = useCallback(
    (value: number) => {
      onCalcParamsChange({ ...calcParams, wastePercent: value });
    },
    [calcParams, onCalcParamsChange],
  );

  const handleFabricCountChange = useCallback(
    (value: string) => {
      const count = FABRIC_COUNTS.find((c) => String(c) === value);
      if (count !== undefined) onCalcParamsChange({ ...calcParams, fabricCount: count });
    },
    [calcParams, onCalcParamsChange],
  );

  return (
    <div
      role="group"
      aria-label="Skein calculator settings"
      className="border-border bg-card rounded-lg border p-4"
    >
      <h3 className="text-foreground mb-3 text-sm font-semibold">Skein Calculator</h3>

      <div className="mb-3">
        <SearchableSelect
          options={(fabricOptions ?? []).map((f) => ({
            value: f.value,
            label: f.label,
            note: f.sharedNote ? { icon: Link2, text: f.sharedNote } : undefined,
          }))}
          value={fabricId}
          onChange={handleFabricSelect}
          placeholder={fabricOptions === null ? "Couldn't load your fabric" : "Select fabric..."}
          emptyMessage={
            fabricOptions === null
              ? "Couldn't load your fabric. Try refreshing the page."
              : undefined
          }
        />
        {picked?.sharedNote && (
          <div className="text-muted-foreground mt-2 space-y-1 text-xs wrap-anywhere">
            <p className="flex gap-1.5">
              <Link2 aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
              <span>{picked.sharedNote}</span>
            </p>
            <p>{sizeOn(picked.count, { ...design, overCount: calcParams.overCount })}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
            STRANDS
          </span>
          <EditableNumber
            value={calcParams.strandCount}
            onSave={handleStrandsChange}
            ariaLabel="Strand count"
            min={1}
            max={6}
            className="text-foreground text-sm font-medium"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
            OVER
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => handleOverChange(1)}
              aria-pressed={calcParams.overCount === 1}
              aria-label="Stitch over 1 thread"
              className={`min-h-8 min-w-8 rounded px-2 py-1 text-sm font-medium transition-colors ${
                calcParams.overCount === 1
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground hover:bg-accent"
              }`}
            >
              1
            </button>
            <button
              type="button"
              onClick={() => handleOverChange(2)}
              aria-pressed={calcParams.overCount === 2}
              aria-label="Stitch over 2 threads"
              className={`min-h-8 min-w-8 rounded px-2 py-1 text-sm font-medium transition-colors ${
                calcParams.overCount === 2
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground hover:bg-accent"
              }`}
            >
              2
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
            COUNT
          </span>
          {fabricId === null ? (
            <select
              aria-label="Fabric count"
              value={calcParams.fabricCount}
              onChange={(e) => handleFabricCountChange(e.target.value)}
              className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 rounded-lg border px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3"
            >
              {FABRIC_COUNTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            // A linked fabric's count is the one in use, so it is changed by picking other fabric.
            <span className="text-foreground text-sm font-medium" title="From the linked fabric">
              {calcParams.fabricCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
            WASTE
          </span>
          <EditableNumber
            value={calcParams.wastePercent}
            onSave={handleWasteChange}
            ariaLabel="Waste percentage"
            min={0}
            max={50}
            formatDisplay={(v) => `${v}%`}
            className="text-foreground text-sm font-medium"
          />
        </div>
      </div>
    </div>
  );
}
