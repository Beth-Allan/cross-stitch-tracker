"use client";

import { CircleDot, Gem, Sparkles, Trash2 } from "lucide-react";
import { Fragment, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";
import { WorkedOutMark } from "@/components/features/supply-table/auto-calc-sparkle";
import { BackToCalculated } from "@/components/features/supply-table/back-to-calculated";
import { EditableNumber } from "@/components/features/supply-table/editable-number";
import { sayIfHeld } from "@/components/features/supply-table/say-if-held";
import { haveOfNeed, StatusDonut } from "@/components/features/supply-table/status-donut";
import { SupplyTableFooter } from "@/components/features/supply-table/supply-table-footer";
import { SupplyTableSectionDivider } from "@/components/features/supply-table/supply-table-section-divider";
import {
  HEADER_CLASS,
  UNIT_LABELS,
  type SupplyType,
} from "@/components/features/supply-table/types";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  backToWorkedOut,
  saveSharedHave,
  saveSharedNeed,
} from "@/lib/actions/shared-supply-actions";
import type { SharedSupplyRow } from "@/types/shared-projects";
import { RemoveSharedSupplyDialog } from "./remove-shared-supply-dialog";
import { SharedAddRow } from "./shared-add-row";
import { nameList } from "./stopping-dialog";

const SECTIONS = [
  { kind: "thread", label: "Thread", icon: CircleDot },
  { kind: "bead", label: "Beads", icon: Gem },
  { kind: "specialty", label: "Specialty", icon: Sparkles },
] as const;

const COLUMNS = [
  { label: "Colour", width: "48%" },
  { label: "Need", width: "20%" },
  { label: "Have", width: "14%" },
  { label: "Status", width: "18%" },
];

const CELL_CLASS = "border-muted border-b px-3 py-[5px]";
const NUMBER_CELL_CLASS = `${CELL_CLASS} [font-variant-numeric:tabular-nums]`;

type Saved = { success: true; have?: number } | { success: false; error: string };

/** Answers with whether it was saved, or the figure it was saved as, for the box she typed in. */
async function save(write: () => Promise<Saved>): Promise<boolean | number> {
  try {
    const result = await write();
    if (result.success) return result.have ?? true;
    toast.error(result.error);
  } catch (error) {
    console.error("Saving a shared supply failed:", error);
    toast.error("Couldn't update value. Try again.");
  }
  return false;
}

/** The one supply list shared projects have: what they need between them, and what she has. */
export function SharedSupplyTable({
  sharedProjects,
  supplies,
}: {
  sharedProjects: { id: string; name: string };
  supplies: SharedSupplyRow[];
}) {
  // The question outlives its closing, so its words stay put while the box fades out
  const [removal, setRemoval] = useState<SharedSupplyRow | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const isRemoval = ({ kind, supplyId }: SharedSupplyRow) =>
    kind === removal?.kind && supplyId === removal.supplyId;
  // A number typed just before the bin is pressed is still saving as the question opens
  const asked = supplies.find(isRemoval) ?? removal;
  const listedIds = useMemo(() => new Set(supplies.map(({ supplyId }) => supplyId)), [supplies]);
  const count = (kind: SharedSupplyRow["kind"]) =>
    supplies.filter((supply) => supply.kind === kind).length;
  const needed = (rows: SharedSupplyRow[]) => rows.reduce((sum, { need }) => sum + (need ?? 0), 0);

  return (
    <div className="border-border bg-card overflow-hidden rounded-lg border">
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="bg-card">
              {COLUMNS.map(({ label, width }) => (
                <th key={label} scope="col" style={{ width }} className={HEADER_CLASS}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <SharedAddRow
              sharedProjects={sharedProjects}
              listedIds={listedIds}
              columns={COLUMNS.length}
            />
            {SECTIONS.map(({ kind, label, icon }) => (
              <Fragment key={kind}>
                <SupplyTableSectionDivider
                  icon={icon}
                  label={label}
                  count={count(kind)}
                  columns={COLUMNS.length}
                  showsNone={kind === "thread" && supplies.length === 0}
                />
                {supplies
                  .filter((supply) => supply.kind === kind)
                  .map((supply) => (
                    <SharedSupplyTableRow
                      key={supply.supplyId}
                      sharedProjectsId={sharedProjects.id}
                      supply={supply}
                      onRemove={() => {
                        setRemoval(supply);
                        setIsAsking(true);
                      }}
                    />
                  ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <SupplyTableFooter
        threadCount={count("thread")}
        beadCount={count("bead")}
        specialtyCount={count("specialty")}
        totalSkeinsNeeded={needed(supplies.filter(({ kind }) => kind === "thread"))}
        totalItemsNeeded={needed(supplies)}
        unknownNeedCount={supplies.filter(({ need }) => need === null).length}
        isSoFar={supplies.some(({ soFar }) => soFar.length > 0)}
        isShared
      />
      {asked && (
        <RemoveSharedSupplyDialog
          open={isAsking}
          onOpenChange={setIsAsking}
          sharedProjects={sharedProjects}
          supply={asked}
        />
      )}
    </div>
  );
}

function SharedSupplyTableRow({
  sharedProjectsId,
  supply,
  onRemove,
}: {
  sharedProjectsId: string;
  supply: SharedSupplyRow;
  onRemove: () => void;
}) {
  const [isSaving, startTransition] = useTransition();
  const { kind, supplyId, code, workedOut, typed, need, have, isUsed, mustChoose, soFar } = supply;
  const key = { kind, supplyId };
  const unit = UNIT_LABELS[kind.toUpperCase() as SupplyType];
  const status = { have, need, soFar: soFar[0] };

  const saveNeed = (value: number) =>
    save(() => saveSharedNeed(sharedProjectsId, { ...key, need: value, against: workedOut }));
  const saveHave = async (value: number) => {
    const saved = await save(() => saveSharedHave(sharedProjectsId, { ...key, have: value }));
    if (typeof saved === "number") sayIfHeld(value, saved);
    return saved;
  };
  const useWorkedOut = () =>
    startTransition(async () => {
      await save(() => backToWorkedOut(sharedProjectsId, key));
    });

  return (
    <>
      <tr>
        <td className={CELL_CLASS}>
          <div className="flex items-center gap-2">
            <ColorSwatch hexColor={supply.hexColor} size="sm" />
            <span className="text-muted-foreground text-xs whitespace-nowrap">{supply.brand}</span>
            <span className="font-mono text-xs font-semibold whitespace-nowrap">{code}</span>
            <span className="text-muted-foreground truncate text-xs">{supply.name}</span>
          </div>
          <p className="text-muted-foreground mt-0.5 pl-7 text-[11px]">{supply.usedBy}</p>
          <DiscontinuedLine
            discontinued={supply.discontinued}
            substituteNote={supply.substituteNote}
          />
          {soFar.map((reason) => (
            <p key={reason} className="text-muted-foreground mt-0.5 text-xs">
              {reason}
            </p>
          ))}
        </td>

        <td className={NUMBER_CELL_CLASS}>
          <div className="flex flex-wrap items-center gap-1">
            {isUsed ? (
              <EditableNumber
                value={need}
                onSave={saveNeed}
                ariaLabel={`Need for ${code}`}
                min={1}
                roundUp
              />
            ) : (
              <span className="px-1.5 py-0.5">0</span>
            )}
            {need !== null && (
              <span className="text-muted-foreground text-xs">
                {unit}
                {soFar.length > 0 && " so far"}
              </span>
            )}
            {isUsed && typed === null && (
              <WorkedOutMark
                hint={need === null ? "Not calculated yet" : "Added up from the projects"}
              />
            )}
            {isUsed && typed !== null && !mustChoose && workedOut !== null && (
              <BackToCalculated
                code={code}
                figure={`${workedOut} ${unit}`}
                onClick={useWorkedOut}
              />
            )}
          </div>
        </td>

        <td className={NUMBER_CELL_CLASS}>
          <EditableNumber value={have} onSave={saveHave} ariaLabel={`Have for ${code}`} />
        </td>

        <td className="border-muted border-b py-0 pl-3">
          <div className="flex items-center justify-between">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger className="flex">
                  <StatusDonut {...status} />
                </TooltipTrigger>
                <TooltipContent>{haveOfNeed(status)}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <button
              type="button"
              onClick={onRemove}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/8 focus-visible:ring-ring flex h-11 w-8 items-center justify-center rounded transition-colors outline-none focus-visible:ring-2 md:mr-2 md:h-8"
              aria-label={`Remove ${code}`}
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        </td>
      </tr>

      {mustChoose && typed !== null && workedOut !== null && (
        <tr>
          <td
            colSpan={COLUMNS.length}
            className="border-muted bg-warning-muted border-b px-3 py-2.5"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="text-warning-muted-foreground min-w-0 flex-1 basis-56 text-sm">
                {riseInWords(supply.joinedSince, { typed, workedOut })}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isSaving}
                  onClick={() =>
                    startTransition(async () => {
                      await saveNeed(typed);
                    })
                  }
                  className="min-h-11 md:min-h-0"
                >
                  Keep my {typed}
                </Button>
                <Button
                  size="sm"
                  disabled={isSaving}
                  onClick={useWorkedOut}
                  className="min-h-11 md:min-h-0"
                >
                  Use {workedOut}
                </Button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/** The larger of the two counts until she chooses, so the last sentence says which that is. */
function riseInWords(
  joinedSince: string[],
  { typed, workedOut }: { typed: number; workedOut: number },
): string {
  const since = joinedSince.length > 0 ? `, since ${nameList(joinedSince)} joined` : "";
  const counting = workedOut > typed ? workedOut : `your ${typed}`;
  return `Your number is ${typed}. The app now works out ${workedOut}${since}. It is counting ${counting} until you choose.`;
}
