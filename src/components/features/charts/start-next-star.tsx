"use client";

import { Star } from "lucide-react";
import { setWantToStartNext } from "@/lib/actions/chart-actions";
import { ChartMarkButton, type ChartMarkProps } from "./chart-mark-button";

/** Marks a chart "Want to start next". */
export function StartNextStar({ chartId, chartName, ...props }: ChartMarkProps) {
  return (
    <ChartMarkButton
      {...props}
      icon={Star}
      label="Want to start next"
      accessibleName={`Want to start ${chartName} next`}
      messages={{
        marked: `${chartName} is marked to start next`,
        cleared: `${chartName} is no longer marked to start next`,
        failed: "Couldn't save the star. Please try again.",
      }}
      save={(want) => setWantToStartNext(chartId, want)}
    />
  );
}
