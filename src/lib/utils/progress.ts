/**
 * Progress towards a total as a whole-number percentage for display: stitches here, and the items
 * of a kit through `calculateKittingPercent`.
 *
 * Clamped to 0–100 on purpose: logging past a project's total stitch count is
 * allowed (Beth's ruling, 2026-08-17 — a chart's own total is often the figure
 * that is wrong), but a progress display that reads 137% is a bug, not
 * information. Every surface that shows "% complete" goes through here so the
 * same project cannot read 100% on one screen and 137% on another.
 *
 * 100 means finished: a figure that only rounds up to it stops at 99 while anything is left.
 *
 * **For stitches, the denominator is `chartTotalStitches(chart, project)`, on every screen**
 * (SES-003): 0, for unknown, while only some of a project's parts are counted. This helper
 * guarantees the arithmetic; passing the raw `chart.stitchCount` instead would read 0% for a chart
 * sized by its dimensions or its parts.
 *
 * @param completed how much is done — the stitches logged against the project
 * @param total the whole — the chart's total; 0 or less means "unknown", which shows 0%
 */
export function calculateProgressPercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  if (completed >= total) return 100;
  return Math.min(99, Math.max(0, Math.round((completed / total) * 100)));
}
