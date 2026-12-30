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
import type { PartData } from "@/types/chart";
import { removePartChanges, type PartFigures } from "./remove-part-changes";
import { usePartWrite } from "./use-part-write";

interface RemovePartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  part: PartData;
  /** Every part of the project: what changes turns on the others too. */
  parts: PartData[];
  figures: PartFigures;
  fileCount: number;
}

export function RemovePartDialog({
  open,
  onOpenChange,
  projectId,
  part,
  parts,
  figures,
  fileCount,
}: RemovePartDialogProps) {
  const { error, isPending, run, guardClose } = usePartWrite();
  const handleOpenChange = guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Remove {part.name}?</DialogTitle>
          <DialogDescription>
            This takes the part{part.pictureKey ? ", its size and its picture" : " and its size"}{" "}
            off this project. {removePartChanges(part, parts, figures).join(" ")}{" "}
            {fileCount > 0 &&
              `${fileCount === 1 ? "Its file stays" : "Its files stay"} in Working Copies on the Overview. `}
            This cannot be undone.
          </DialogDescription>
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
                () => removePart(projectId, part.id),
                () => onOpenChange(false),
              )
            }
            disabled={isPending}
            className="min-h-11 md:min-h-0"
          >
            {isPending ? "Removing..." : "Remove part"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
