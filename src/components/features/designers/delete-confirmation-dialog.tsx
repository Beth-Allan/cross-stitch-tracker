"use client";

import { useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { typedStitchesGo } from "@/components/features/supply-table/typed-stitches";
import { brandStillHoldsSupplies } from "@/lib/utils/action-errors";

interface DeleteConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  entityName: string;
  chartCount: number;
  entityType: "designer" | "genre" | "brand" | "supply" | "series";
  /** A supply from its maker's list names that maker, because the next deploy brings it back. */
  catalogueBrand?: string;
  /** A supply that parts of a project use says it goes from them too. */
  usedByParts?: boolean;
  /** The stitches she typed for it on those parts, which go with the ticks */
  stitchesOnParts?: number;
  onConfirm: () => Promise<void>;
}

export function DeleteConfirmationDialog({
  open,
  onOpenChange,
  title,
  entityName,
  chartCount,
  entityType,
  catalogueBrand,
  usedByParts = false,
  stitchesOnParts = 0,
  onConfirm,
}: DeleteConfirmationDialogProps) {
  // The database refuses to delete a brand with supplies under it, so the dialog offers no delete
  const blocked = entityType === "brand" && chartCount > 0;

  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      try {
        await onConfirm();
        onOpenChange(false);
      } catch (error) {
        console.error("Delete confirmation action failed:", error);
        // onConfirm caller handles error reporting (toast);
        // dialog stays open so user can retry
      }
    });
  }

  function getDescription() {
    switch (entityType) {
      case "designer":
        return `This will remove "${entityName}" from your collection. ${chartCount} chart(s) will be unlinked from this designer. Charts will NOT be deleted.`;
      case "genre":
        return `This will remove the "${entityName}" tag from your collection. ${chartCount} chart(s) will lose this genre tag. Charts will NOT be deleted.`;
      case "brand":
        return blocked
          ? brandStillHoldsSupplies(chartCount)
          : `This will remove "${entityName}" from your brands.`;
      case "supply": {
        // A project's supply line goes with its supply, and its parts' ticks with that line: the
        // junction rows cascade
        const goes = `This will permanently delete "${entityName}" from your supply catalog, and from every project that uses it${usedByParts ? ", and from every part it's ticked for" : ""}.`;
        const deleted = stitchesOnParts > 0 ? `${goes} ${typedStitchesGo(stitchesOnParts)}` : goes;
        return catalogueBrand
          ? `${deleted} It's on ${catalogueBrand}'s list, so it comes back at the next app update, but not on those projects${usedByParts ? " or parts" : ""}.`
          : deleted;
      }
      case "series":
        return `This will remove "${entityName}" from your collection. ${chartCount} chart(s) will be unassigned from this series. Charts will NOT be deleted.`;
    }
  }

  const description = getDescription();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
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
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending || blocked}
          >
            {isPending ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
