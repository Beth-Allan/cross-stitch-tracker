"use client";

import { ArrowRight, Trash2 } from "lucide-react";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";
import { AutoCalcSparkle } from "./auto-calc-sparkle";
import { BackToCalculated } from "./back-to-calculated";
import { EditableNumber } from "./editable-number";
import { haveOfNeed, StatusDonut } from "./status-donut";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { shownFigures, UNIT_LABELS, type SupplyRow, type SupplyType } from "./types";
import { brandWithLine } from "@/lib/utils/supply-label";
import { RisenNeedRow, SharedNeedMark } from "@/components/features/shared-projects/shared-need";
import { SupplyTick } from "@/components/features/shared-projects/supply-tick";

/** How many columns the table has, for a row that spans them all. */
export const SUPPLY_TABLE_COLUMNS = 7;

interface SupplyTableDataRowProps {
  row: SupplyRow;
  onUpdateQuantity: (
    type: SupplyType,
    junctionId: string,
    field: "stitchCount" | "need" | "have",
    value: number,
  ) => Promise<boolean | number>;
  onDelete: (type: SupplyType, junctionId: string) => void;
  isNew?: boolean;
  /** What "back to calculated" would give this row; null when it has nothing to give. */
  calculatedNeed?: number | null;
  onBackToCalculated?: (row: SupplyRow) => void;
  /** Gives up a need she typed for all the projects that share the row */
  onUseWorkedOut?: (row: SupplyRow) => Promise<void>;
  /** Set where the project shares its supplies: its tick then takes the remove button's place */
  tick?: { projectName: string; onChoose: (row: SupplyRow, isUsed: boolean) => Promise<void> };
}

export function SupplyTableDataRow({
  row,
  onUpdateQuantity,
  onDelete,
  isNew,
  calculatedNeed,
  onBackToCalculated,
  onUseWorkedOut,
  tick,
}: SupplyTableDataRowProps) {
  const showStitches = row.type === "THREAD";
  const { shared } = row;
  const { need, have, soFar } = shownFigures(row);
  const status = { need, have, soFar: soFar[0] };
  const unit = UNIT_LABELS[row.type];
  const showAutoCalc = !shared && row.type === "THREAD" && !row.isNeedOverridden;
  // A need she typed for them all has its own way back, which comes first
  const showBack = calculatedNeed != null && onBackToCalculated && (shared?.typed ?? null) === null;
  // An unknown need is worked out by re-entering the stitch count, even the same number
  const stitchReentryRecalculates = row.need === null;

  return (
    <>
      <tr className={`group ${isNew ? "animate-slide-in" : ""}`}>
        <td className="border-muted border-b px-3 py-[5px]">
          <div className="flex items-center gap-2">
            {tick && (
              <SupplyTick
                supply={row}
                projectName={tick.projectName}
                isUsed
                onChange={(isUsed) => tick.onChoose(row, isUsed)}
              />
            )}
            <ColorSwatch hexColor={row.hexColor} size="sm" />
            {(row.brandName || row.lineName) && (
              <span
                className={`text-muted-foreground text-xs whitespace-nowrap ${tick ? "hidden sm:inline" : ""}`}
              >
                {brandWithLine(row.brandName, row.lineName)}
              </span>
            )}
            <span className="font-mono text-xs font-semibold whitespace-nowrap">{row.code}</span>
            <span className="text-muted-foreground truncate text-xs">{row.name}</span>
          </div>
          <DiscontinuedLine discontinued={row.discontinued} substituteNote={row.substituteNote} />
          {soFar.map((reason) => (
            <p key={reason} className="text-muted-foreground mt-0.5 text-xs">
              {reason}
            </p>
          ))}
        </td>

        <td className="border-muted border-b px-3 py-[5px] [font-variant-numeric:tabular-nums]">
          {showStitches ? (
            <EditableNumber
              value={row.stitchCount}
              onSave={(v) => onUpdateQuantity(row.type, row.id, "stitchCount", v)}
              ariaLabel={`Stitches for ${row.code}`}
              saveUnchanged={stitchReentryRecalculates}
              settlesAt={(count) => count || (row.partsSum ?? 0)}
              roundUp
            />
          ) : (
            <span className="text-muted-foreground">--</span>
          )}
        </td>

        <td className="border-muted w-6 border-b py-[5px]">
          {showStitches && (
            <ArrowRight className="text-muted-foreground h-3 w-3" data-testid="arrow-icon" />
          )}
        </td>

        <td className="border-muted border-b px-3 py-[5px] [font-variant-numeric:tabular-nums]">
          <div className="flex items-center gap-1">
            <EditableNumber
              value={need}
              onSave={(v) => onUpdateQuantity(row.type, row.id, "need", v)}
              ariaLabel={`Need for ${row.code}`}
              min={1}
              roundUp
            />
            <span className="text-muted-foreground text-xs">
              {unit}
              {soFar.length > 0 && need !== null && " so far"}
            </span>
            {showAutoCalc && <AutoCalcSparkle stitchCount={row.stitchCount} need={row.need} />}
            {shared && !showBack && (
              <SharedNeedMark
                supply={shared}
                unit={unit}
                onUseWorkedOut={() => void onUseWorkedOut?.(row)}
              />
            )}
            {showBack && (
              <BackToCalculated
                code={row.code}
                figure={`${calculatedNeed} ${unit}${shared ? " for this project" : ""}`}
                onClick={() => onBackToCalculated(row)}
              />
            )}
          </div>
        </td>

        <td className="border-muted border-b px-3 py-[5px] [font-variant-numeric:tabular-nums]">
          <EditableNumber
            value={have}
            onSave={(v) => onUpdateQuantity(row.type, row.id, "have", v)}
            ariaLabel={`Have for ${row.code}`}
          />
        </td>

        <td className="border-muted border-b px-3 py-[5px]">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <span>
                  <StatusDonut {...status} />
                </span>
              </TooltipTrigger>
              <TooltipContent>{haveOfNeed(status)}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </td>

        <td className="border-muted w-8 border-b py-[5px]">
          {!tick && (
            <button
              onClick={() => onDelete(row.type, row.id)}
              className="hover:text-destructive hover:bg-destructive/8 rounded p-0.5 opacity-0 transition-all group-hover:opacity-100 focus:opacity-100"
              aria-label={`Remove ${row.code}`}
            >
              <Trash2 className="text-muted-foreground h-3.5 w-3.5" />
            </button>
          )}
        </td>
      </tr>
      {shared && (
        <RisenNeedRow
          supply={shared}
          columns={SUPPLY_TABLE_COLUMNS}
          onKeep={(typed) => onUpdateQuantity(row.type, row.id, "need", typed)}
          onUseWorkedOut={async () => onUseWorkedOut?.(row)}
        />
      )}
    </>
  );
}
