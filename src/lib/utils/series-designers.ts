import type { SeriesDesigner } from "@/types/series";

const NAMED_IN_FULL = 3;

/** Who designed the charts in a series, each once: most charts first, then by name. */
export function designersOfCharts(charts: { designer: SeriesDesigner | null }[]): SeriesDesigner[] {
  const tally = new Map<string, { designer: SeriesDesigner; charts: number }>();
  for (const { designer } of charts) {
    if (!designer) continue;
    tally.set(designer.id, { designer, charts: (tally.get(designer.id)?.charts ?? 0) + 1 });
  }
  return [...tally.values()]
    .sort((a, b) => b.charts - a.charts || a.designer.name.localeCompare(b.designer.name))
    .map(({ designer }) => designer);
}

/** The designers in a line short enough for a card: "Nora Corbett, HAED and 4 more". */
export function shortDesignerNames(designers: SeriesDesigner[]): string {
  const names = designers.map((designer) => designer.name);
  const parts =
    names.length > NAMED_IN_FULL
      ? [...names.slice(0, NAMED_IN_FULL - 1), `${names.length - NAMED_IN_FULL + 1} more`]
      : names;
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts.join();
}
