"use client";

import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { useSteadyImageUrl } from "@/components/hooks/use-steady-image-url";
import { getObjectPositionStyle } from "@/lib/utils/focal-point";
import type { SeriesCoverChart } from "@/types/series";

function Cover({ chart, url }: { chart: SeriesCoverChart; url: string | null }) {
  const src = useSteadyImageUrl(url);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || src === failedSrc) {
    return (
      <div
        data-testid="cover-placeholder"
        className="flex h-full w-full items-center justify-center"
      >
        <ImageIcon className="text-muted-foreground/40 h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className="h-full w-full object-cover"
      style={getObjectPositionStyle(chart.focalPointX, chart.focalPointY)}
    />
  );
}

interface SeriesCoversProps {
  charts: SeriesCoverChart[];
  ownedCount: number;
  imageUrls: Record<string, string>;
}

/** Decorative: the card's own text already names the series and counts its charts. */
export function SeriesCovers({ charts, ownedCount, imageUrls }: SeriesCoversProps) {
  if (ownedCount === 0) {
    return (
      <div className="relative grid grid-cols-4 gap-2">
        <div className="aspect-square" />
        <p className="text-muted-foreground absolute inset-0 flex items-center text-xs">
          No charts in this series yet
        </p>
      </div>
    );
  }

  const hiddenCount = ownedCount - charts.length;

  return (
    <div className="grid grid-cols-4 gap-2" aria-hidden="true">
      {charts.map((chart, index) => (
        <div key={chart.id} className="bg-muted relative aspect-square overflow-hidden rounded-lg">
          <Cover chart={chart} url={chart.coverKey ? (imageUrls[chart.coverKey] ?? null) : null} />
          {hiddenCount > 0 && index === charts.length - 1 && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
              +{hiddenCount}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
