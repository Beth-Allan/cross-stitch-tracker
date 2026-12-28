"use client";

import { useState } from "react";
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
  // The list as it was when the box opened. The page drops a chart once it is added, and a row
  // that left would slide the next one under the pointer, for a double-click to add as well
  const [listed] = useState(charts);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Record<string, "Adding..." | "Added">>({});

  const query = searchText(search);
  const matches = listed.filter((chart) => searchText(chart.name).includes(query));

  async function handleAdd(chart: ChartToAdd) {
    if (picked[chart.id]) return;
    setPicked((prev) => ({ ...prev, [chart.id]: "Adding..." }));

    const failure = await saveFailure(chart);
    if (failure === null) {
      setPicked((prev) => ({ ...prev, [chart.id]: "Added" }));
      toast.success(
        chart.seriesName ? `Moved ${chart.name} from ${chart.seriesName}` : `Added ${chart.name}`,
      );
      return;
    }
    toast.error(failure);
    setPicked(({ [chart.id]: _failed, ...others }) => others);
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
      <div className="max-h-72 space-y-1 overflow-y-auto">
        {matches.map((chart) => {
          const note = picked[chart.id] ?? (chart.seriesName && `in ${chart.seriesName}`);
          return (
            <button
              key={chart.id}
              type="button"
              // Not `disabled`, which would drop keyboard focus out of the list
              aria-disabled={chart.id in picked}
              onClick={() => handleAdd(chart)}
              className="hover:bg-muted focus-visible:bg-muted aria-disabled:text-muted-foreground w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors outline-none aria-disabled:cursor-default aria-disabled:hover:bg-transparent"
            >
              {chart.name} {note && <span className="text-muted-foreground text-xs">{note}</span>}
            </button>
          );
        })}
        {matches.length === 0 && (
          <p className="text-muted-foreground py-4 text-center text-sm">
            {listed.length === 0
              ? "Every chart you have is already in this series."
              : "No matching charts found"}
          </p>
        )}
      </div>
    </div>
  );
}
