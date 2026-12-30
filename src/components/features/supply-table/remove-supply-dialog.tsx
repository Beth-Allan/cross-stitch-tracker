"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { brandWithLine } from "@/lib/utils/supply-label";
import { typedStitchesGo } from "./typed-stitches";
import type { PartUsing, SupplyRow } from "./types";

interface RemoveSupplyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: SupplyRow;
  /** The parts that use it, which lose it too; at least one. */
  parts: PartUsing[];
  onConfirm: () => void;
}

/** Asked only when parts use the supply: they lose it with the project's row, and it is not undone. */
export function RemoveSupplyDialog({
  open,
  onOpenChange,
  row,
  parts,
  onConfirm,
}: RemoveSupplyDialogProps) {
  const names = new Intl.ListFormat("en").format(parts.map(({ name }) => name));
  const typed = parts.reduce((sum, { stitches }) => sum + stitches, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Remove {brandWithLine(row.brandName, row.lineName)} {row.code}?
          </DialogTitle>
          <DialogDescription>
            This takes it off the project, and off the{" "}
            {parts.length === 1 ? "part that uses it" : "parts that use it"}: {names}.{" "}
            {typedStitchesGo(typed)} This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-h-11 md:min-h-0"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onOpenChange(false);
              onConfirm();
            }}
            className="min-h-11 md:min-h-0"
          >
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
