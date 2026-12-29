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
import { removePart } from "@/lib/actions/part-actions";
import { formatNumber } from "@/lib/utils/format-number";
import type { PartData } from "@/types/chart";
import { usePartWrite } from "./use-part-write";

interface RemovePartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  part: PartData;
  /** Every part of the project: whether its progress can drop turns on the others too. */
  parts: PartData[];
}

/**
 * What the project loses besides the part. Its sessions then belong to no part, so they may be the
 * very stitches another finished part was topped up by.
 */
function whatElseChanges(part: PartData, parts: PartData[]): string {
  const others = parts.some(({ id, untracked }) => id !== part.id && untracked > 0);
  const sessionsFreed = part.stitched > 0;
  const because = "since its sessions will belong to no part";

  if (part.untracked > 0) {
    const goes = `Its ${formatNumber(part.untracked)} untracked ${part.untracked === 1 ? "stitch goes" : "stitches go"} with it.`;
    return sessionsFreed ? `${goes} Progress can drop further, ${because}.` : goes;
  }
  if (sessionsFreed && others) return `The project's progress can drop, ${because}.`;
  return "Everything else on the project stays as it is.";
}

export function RemovePartDialog({
  open,
  onOpenChange,
  projectId,
  part,
  parts,
}: RemovePartDialogProps) {
  const { error, isPending, run, guardClose } = usePartWrite();
  const handleOpenChange = guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {part.name}?</DialogTitle>
          <DialogDescription>
            This takes the part and its size off this project. {whatElseChanges(part, parts)} This
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() =>
              run(
                () => removePart(projectId, part.id),
                () => onOpenChange(false),
              )
            }
            disabled={isPending}
          >
            {isPending ? "Removing..." : "Remove part"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
