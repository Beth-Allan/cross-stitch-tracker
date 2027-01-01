"use client";

import { useTransition } from "react";
import { WorkedOutMark } from "@/components/features/supply-table/auto-calc-sparkle";
import { BackToCalculated } from "@/components/features/supply-table/back-to-calculated";
import { Button } from "@/components/ui/button";
import { nameList } from "@/lib/utils/shared-projects";
import type { SharedSupplyRow } from "@/types/shared-projects";

/** Beside a shared need: whether the app worked it out, or the way back from one she typed. */
export function SharedNeedMark({
  supply: { code, need, workedOut, typed, mustChoose },
  unit,
  onUseWorkedOut,
}: {
  supply: Pick<SharedSupplyRow, "code" | "need" | "workedOut" | "typed" | "mustChoose">;
  unit: string;
  onUseWorkedOut: () => void;
}) {
  if (typed === null) {
    return (
      <WorkedOutMark hint={need === null ? "Not calculated yet" : "Added up from the projects"} />
    );
  }
  if (mustChoose || workedOut === null) return null;
  return <BackToCalculated code={code} figure={`${workedOut} ${unit}`} onClick={onUseWorkedOut} />;
}

/** The row under a supply whose worked-out need has risen since she typed hers. */
export function RisenNeedRow({
  supply: { typed, workedOut, mustChoose, joinedSince },
  columns,
  onKeep,
  onUseWorkedOut,
}: {
  supply: Pick<SharedSupplyRow, "typed" | "workedOut" | "mustChoose" | "joinedSince">;
  columns: number;
  onKeep: (typed: number) => Promise<unknown>;
  onUseWorkedOut: () => Promise<unknown>;
}) {
  const [isSaving, startTransition] = useTransition();
  if (!mustChoose || typed === null || workedOut === null) return null;

  return (
    <tr>
      <td colSpan={columns} className="border-muted bg-warning-muted border-b px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-warning-muted-foreground min-w-0 flex-1 basis-56 text-sm">
            {riseInWords(joinedSince, { typed, workedOut })}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={() =>
                startTransition(async () => {
                  await onKeep(typed);
                })
              }
              className="min-h-11 md:min-h-0"
            >
              Keep my {typed}
            </Button>
            <Button
              size="sm"
              disabled={isSaving}
              onClick={() =>
                startTransition(async () => {
                  await onUseWorkedOut();
                })
              }
              className="min-h-11 md:min-h-0"
            >
              Use {workedOut}
            </Button>
          </div>
        </div>
      </td>
    </tr>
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
