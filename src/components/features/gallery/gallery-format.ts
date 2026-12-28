import { seriesLabel } from "@/lib/utils/series-label";
import type { GalleryCardData } from "./gallery-types";
import type { SizeCategory } from "@/lib/utils/size-category";

export const SIZE_TOOLTIP_TEXT: Record<SizeCategory, string> = {
  Mini: "Mini: Under 1,000 stitches",
  Small: "Small: 1,000 – 4,999 stitches",
  Medium: "Medium: 5,000 – 24,999 stitches",
  Large: "Large: 25,000 – 49,999 stitches",
  BAP: "BAP: 50,000+ stitches",
};

/**
 * Formats a real timestamp (a moment, e.g. `dateAdded`) in the viewer's own timezone.
 * Calendar dates -- finish, FFO, session dates -- use `formatCalendarDate` instead.
 */
export function formatTimestamp(date: Date | string): string {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Who a chart is by and the series it belongs to: "Jane Designer (Mini Bottles series)". */
export function formatDesignerAndSeries(
  card: Pick<GalleryCardData, "designerName" | "seriesName">,
): string {
  return card.seriesName
    ? `${card.designerName} (${seriesLabel(card.seriesName)})`
    : card.designerName;
}
