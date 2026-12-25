"use client";

import { ArrowLeft } from "lucide-react";

interface SummaryBarProps {
  name: string;
  designerName: string | null;
  statusLabel: string;
  stitchCount: number;
  onDetailsClick: () => void;
}

/**
 * Sits flush under the top bar and stays there while the supplies scroll. The negative offsets
 * undo the page frame's own padding (`p-6` on `main`), which a sticky offset is measured from.
 *
 * The background and bottom line are a border image because its outset paints the full width of
 * the page, however wide, without adding anything to scroll sideways.
 */
export function SummaryBar({
  name,
  designerName,
  statusLabel,
  stitchCount,
  onDetailsClick,
}: SummaryBarProps) {
  const tokens = [
    name,
    designerName,
    statusLabel,
    stitchCount > 0 ? `${stitchCount.toLocaleString()} stitches` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="banner"
      aria-label="Project summary"
      className="sticky -top-6 z-[90] -mt-6 [border-image:linear-gradient(var(--card)_calc(100%-1px),var(--border)_0)_fill_0//0_100vw]"
    >
      <div className="mx-auto flex max-w-[720px] items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onDetailsClick}
          aria-label="Return to form details"
          className="text-primary flex shrink-0 items-center gap-1 text-sm font-semibold hover:underline"
        >
          <ArrowLeft className="size-4" />
          Details
        </button>
        <p className="text-foreground truncate text-sm">{tokens}</p>
      </div>
    </div>
  );
}
