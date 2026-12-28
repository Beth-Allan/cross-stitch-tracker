"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { removeChartFromSeries } from "@/lib/actions/series-actions";
import type { SeriesChart } from "@/types/series";

interface RemoveChartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  seriesId: string;
  chart: Pick<SeriesChart, "id" | "name">;
}

export function RemoveChartDialog({ open, onOpenChange, seriesId, chart }: RemoveChartDialogProps) {
  const [isPending, startTransition] = useTransition();

  function handleRemove() {
    startTransition(async () => {
      try {
        const result = await removeChartFromSeries(seriesId, chart.id);
        if (result.success) {
          toast.success(`Removed ${chart.name} from this series`);
          onOpenChange(false);
        } else {
          toast.error(result.error);
        }
      } catch (error) {
        console.error("RemoveChartDialog failed:", error);
        toast.error("Couldn't remove the chart. Please try again.");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isPending) onOpenChange(isOpen);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">
            Remove from Series?
          </DialogTitle>
          <DialogDescription>
            This takes &ldquo;{chart.name}&rdquo; out of this series. The chart itself won&apos;t be
            deleted.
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
          <Button type="button" variant="destructive" onClick={handleRemove} disabled={isPending}>
            {isPending ? "Removing..." : "Remove"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
