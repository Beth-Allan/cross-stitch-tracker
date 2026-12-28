"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addChartToSeries } from "@/lib/actions/series-actions";
import { searchText } from "@/lib/utils/search-text";
import type { ChartToAdd } from "@/types/series";

interface AddChartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  seriesId: string;
  charts: ChartToAdd[];
}

export function AddChartDialog({ open, onOpenChange, seriesId, charts }: AddChartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">
            Add Chart to Series
          </DialogTitle>
        </DialogHeader>
        <ChartSearch seriesId={seriesId} charts={charts} />
      </DialogContent>
    </Dialog>
  );
}

/** Its own component so that closing the box, which unmounts it, clears the search. */
function ChartSearch({ seriesId, charts }: Pick<AddChartDialogProps, "seriesId" | "charts">) {
  const listRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  // Gone from the list on the click, so the next chart can be picked while this one saves
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());

  const available = charts.filter((chart) => !picked.has(chart.id));
  const query = searchText(search);
  const matches = available.filter((chart) => searchText(chart.name).includes(query));

  async function handleAdd(chart: ChartToAdd) {
    setPicked((prev) => new Set(prev).add(chart.id));
    // The clicked row is about to go, and keyboard focus would go with it. The list, not the
    // search box: focusing that brings an iPad's keyboard up over the charts
    listRef.current?.focus();

    const failure = await saveFailure(chart);
    if (failure === null) {
      toast.success(
        chart.seriesName ? `Moved ${chart.name} from ${chart.seriesName}` : `Added ${chart.name}`,
      );
      return;
    }
    toast.error(failure);
    setPicked((prev) => new Set([...prev].filter((id) => id !== chart.id)));
  }

  async function saveFailure(chart: ChartToAdd): Promise<string | null> {
    try {
      const result = await addChartToSeries(seriesId, chart.id);
      return result.success ? null : result.error;
    } catch (error) {
      console.error("AddChartDialog save failed:", error);
      return "Couldn't add the chart. Please try again.";
    }
  }

  return (
    <div className="space-y-3">
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search charts..."
        aria-label="Search charts"
      />
      <div ref={listRef} tabIndex={-1} className="max-h-72 space-y-1 overflow-y-auto outline-none">
        {matches.map((chart) => (
          <button
            key={chart.id}
            type="button"
            onClick={() => handleAdd(chart)}
            className="hover:bg-muted focus-visible:bg-muted w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors outline-none"
          >
            {chart.name}{" "}
            {chart.seriesName && (
              <span className="text-muted-foreground text-xs">in {chart.seriesName}</span>
            )}
          </button>
        ))}
        {matches.length === 0 && (
          <p className="text-muted-foreground py-4 text-center text-sm">
            {available.length === 0
              ? "Every chart you have is already in this series."
              : "No matching charts found"}
          </p>
        )}
      </div>
    </div>
  );
}
