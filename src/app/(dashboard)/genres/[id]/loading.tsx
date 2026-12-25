import { ChartGroupSkeleton, FiguresSkeleton } from "@/components/features/shared/page-skeletons";

export default function GenreLoading() {
  return (
    <ChartGroupSkeleton>
      <FiguresSkeleton count={1} />
    </ChartGroupSkeleton>
  );
}
