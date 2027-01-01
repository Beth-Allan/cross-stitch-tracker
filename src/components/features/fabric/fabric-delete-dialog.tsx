"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { nameList } from "@/lib/utils/shared-projects";
import type { Fabric } from "@/types/fabric";

interface FabricDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fabric: Fabric | null;
  onConfirm: () => Promise<void>;
}

/** Asks before a piece is deleted, naming every project that loses it. */
export function FabricDeleteDialog({
  open,
  onOpenChange,
  fabric,
  onConfirm,
}: FabricDeleteDialogProps) {
  const [isPending, startTransition] = useTransition();
  const projects = nameList(fabric?.linkedProjects.map(({ chart }) => chart.name) ?? []);

  function handleConfirm() {
    startTransition(async () => {
      try {
        await onConfirm();
        onOpenChange(false);
      } catch (error) {
        console.error("Delete fabric confirmation failed:", error);
        // caller handles error via toast
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">Delete Fabric?</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {`Delete "${fabric?.name ?? ""}"?`}
            {projects && ` This will unlink it from ${projects}.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={handleConfirm} disabled={isPending}>
            {isPending ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
