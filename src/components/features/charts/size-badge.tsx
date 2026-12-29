import {
  calculateSizeCategory,
  SIZE_COLORS,
  measurableStitches,
  type StitchTotal,
} from "@/lib/utils/size-category";

export function SizeBadge({ total }: { total: StitchTotal }) {
  const count = measurableStitches(total);

  if (count === 0) return null;

  const category = calculateSizeCategory(count);
  const colors = SIZE_COLORS[category];

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold tracking-wider uppercase ${colors.bg} ${colors.text}`}
    >
      {category}
    </span>
  );
}
