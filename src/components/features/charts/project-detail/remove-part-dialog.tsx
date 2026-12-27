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
import { usePartWrite } from "./use-part-write";

interface RemovePartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  part: PartData;
}

export function RemovePartDialog({ open, onOpenChange, projectId, part }: RemovePartDialogProps) {
  const { error, isPending, run, guardClose } = usePartWrite();
  const handleOpenChange = guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {part.name}?</DialogTitle>
          <DialogDescription>
            This takes the part and its size off this project. Everything else on the project stays
            as it is. This cannot be undone.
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
