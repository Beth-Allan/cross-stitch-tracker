"use client";

import { ShoppingBag } from "lucide-react";
import { setKitUpFirst } from "@/lib/actions/chart-actions";
import { ChartMarkButton, FILLED_BAG, type ChartMarkProps } from "./chart-mark-button";

/** Marks a chart to be kitted ahead of the others. */
export function KitUpFirstBag({ chartId, chartName, ...props }: ChartMarkProps) {
  return (
    <ChartMarkButton
      {...props}
      icon={ShoppingBag}
      filledClassName={FILLED_BAG}
      label="Kit up first"
      accessibleName={`Kit up ${chartName} first`}
      messages={{
        marked: `${chartName} is marked to kit up first`,
        cleared: `${chartName} is no longer marked to kit up first`,
        failed: "Couldn't save the mark. Please try again.",
      }}
      save={(want) => setKitUpFirst(chartId, want)}
    />
  );
}
