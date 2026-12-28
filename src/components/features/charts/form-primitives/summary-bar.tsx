"use client";

import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditableNumber } from "@/components/features/charts/editable-number";

interface SummaryBarProps {
  name: string;
  designerName: string | null;
  statusLabel: string;
  stitchCount: number;
  /** The count is width × height, because none has been entered */
  isEstimated: boolean;
  /** The stitches entered on the chart's colours so far, 0 when none have any */
  coloursTotal: number;
  onStitchCountChange: (stitchCount: number) => void;
  onDetailsClick: () => void;
}

/**
 * Sits flush under the top bar and stays there while the supplies scroll. The negative offsets
 * undo the page frame's own padding (`p-6` on `main`), which a sticky offset is measured from.
 *
 * The background and bottom line are a border image because its outset paints the full width of
 * the page, however wide, without adding anything to scroll sideways.
 */
export function SummaryBar({
  name,
  designerName,
  statusLabel,
  stitchCount,
  isEstimated,
  coloursTotal,
  onStitchCountChange,
  onDetailsClick,
}: SummaryBarProps) {
  const tokens = [name, designerName, statusLabel].filter(Boolean).join(" · ");
  const canUseColoursTotal = coloursTotal > 0 && (isEstimated || coloursTotal !== stitchCount);

  return (
    <div
      role="banner"
      aria-label="Project summary"
      className="sticky -top-6 z-20 -mt-6 [border-image:linear-gradient(var(--card)_calc(100%-1px),var(--border)_0)_fill_0//0_100vw]"
    >
      <div className="mx-auto flex max-w-[720px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
        <button
          type="button"
          onClick={onDetailsClick}
          aria-label="Return to form details"
          className="text-primary flex shrink-0 items-center gap-1 text-sm font-semibold hover:underline"
        >
          <ArrowLeft className="size-4" />
          Details
        </button>
        <p className="text-foreground min-w-40 flex-1 truncate text-sm">{tokens}</p>
        <div className="flex flex-wrap items-center gap-x-2">
          <EditableNumber
            value={stitchCount}
            // Closing the box untouched must not turn an estimate into an entered count
            onSave={(count) => {
              if (count !== stitchCount) onStitchCountChange(count);
            }}
            ariaLabel="Stitch count"
            formatDisplay={(count) =>
              count > 0 ? `${count.toLocaleString()} stitches` : "Add stitch count"
            }
            className="text-foreground min-h-8 font-sans text-sm font-medium underline decoration-dotted underline-offset-4"
          />
          {isEstimated && <span className="text-muted-foreground text-xs">(estimated)</span>}
          {canUseColoursTotal && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onStitchCountChange(coloursTotal)}
            >
              Use colours&apos; total: {coloursTotal.toLocaleString()}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
