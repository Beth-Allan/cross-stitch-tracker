"use client";

import { usePartWrite } from "@/components/features/charts/project-detail/use-part-write";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { removeSharedSupply } from "@/lib/actions/shared-supply-actions";
import { formatNumber } from "@/lib/utils/format-number";
import { unitOf } from "@/lib/utils/shared-lines";
import { nameList } from "@/lib/utils/shared-projects";
import type { SharedSupplyRow } from "@/types/shared-projects";

interface RemoveSharedSupplyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sharedProjects: { id: string; name: string };
  supply: SharedSupplyRow;
}

/** Always asked before a supply leaves the shared list, since it leaves every project with it. */
export function RemoveSharedSupplyDialog({
  open,
  onOpenChange,
  sharedProjects,
  supply,
}: RemoveSharedSupplyDialogProps) {
  const { error, isPending, run, guardClose } = usePartWrite();
  const handleOpenChange = guardClose(onOpenChange);
  const { kind, supplyId } = supply;
  const label = [supply.brand, supply.code, supply.name].filter(Boolean).join(" ");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">
            Remove {label} from {sharedProjects.name}?
          </DialogTitle>
          <DialogDescription className="wrap-anywhere">{whatGoes(supply)}</DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isPending}
            className="min-h-11 md:min-h-0"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() =>
              run(
                () => removeSharedSupply(sharedProjects.id, { kind, supplyId }),
                () => onOpenChange(false),
              )
            }
            disabled={isPending}
            className="min-h-11 md:min-h-0"
          >
            {isPending ? "Removing..." : "Remove"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function whatGoes({ kind, have, removing }: SharedSupplyRow): string {
  const { from, need, stitches, parts } = removing;
  const projects = from.length > 0 ? `It comes off ${nameList(from)}` : "No project uses it";
  const unit = unitOf(kind);
  const inHand =
    have === 0
      ? ""
      : `, and the ${formatNumber(have)} ${unit}${have === 1 ? " you have is" : "s you have are"} no longer recorded`;

  const typedToo = [
    ...(need ? ["the need you typed"] : []),
    ...(stitches ? ["the stitches you typed"] : []),
    ...(parts ? ["its ticks on parts"] : []),
  ];
  if (typedToo.length === 0) return `${projects}${inHand}.`;
  const list = nameList(typedToo);
  const isOneNeed = typedToo.length === 1 && need;
  return `${projects}${inHand}. ${list[0].toUpperCase()}${list.slice(1)} ${isOneNeed ? "goes" : "go"} too.`;
}
