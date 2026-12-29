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
import { partSize } from "@/lib/utils/size-category";
import type { PartData } from "@/types/chart";
import { usePartWrite } from "./use-part-write";

interface RemovePartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  part: PartData;
  /** Every part of the project: whether its progress can drop turns on the others too. */
  parts: PartData[];
  fileCount: number;
}

/**
 * What the project loses besides the part. Its sessions then belong to no part, and stitches for no
 * part that had covered it are free again, so either may be what another finished part was topped
 * up by, and that top-up shrinks.
 */
function whatElseChanges(part: PartData, parts: PartData[]): string {
  const covered = part.finishedAt !== null && part.stitched + part.untracked < partSize(part).count;
  const canDropFurther =
    (part.stitched > 0 || covered) &&
    parts.some(({ id, untracked }) => id !== part.id && untracked > 0);
  const because = "since its stitches may then count for another part";

  if (part.untracked > 0) {
    const goes = `Its ${formatNumber(part.untracked)} untracked ${part.untracked === 1 ? "stitch goes" : "stitches go"} with it.`;
    return canDropFurther ? `${goes} The project's progress can drop further, ${because}.` : goes;
  }
  if (canDropFurther) return `The project's progress can drop, ${because}.`;
  return "Everything else on the project stays as it is.";
}

export function RemovePartDialog({
  open,
  onOpenChange,
  projectId,
  part,
  parts,
  fileCount,
}: RemovePartDialogProps) {
  const { error, isPending, run, guardClose } = usePartWrite();
  const handleOpenChange = guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {part.name}?</DialogTitle>
          <DialogDescription>
            This takes the part{part.pictureKey ? ", its size and its picture" : " and its size"}{" "}
            off this project. {whatElseChanges(part, parts)}{" "}
            {fileCount > 0 &&
              `${fileCount === 1 ? "Its file stays" : "Its files stay"} in Working Copies on the Overview. `}
            {part.colourIds.length > 0 &&
              "Its colour ticks go too, and the colours stay on the project's Supplies list. "}
            {Object.keys(part.colourStitches).length > 0 &&
              "The stitches you typed for them go as well, so any skeins worked out from their stitches change. "}
            This cannot be undone.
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
