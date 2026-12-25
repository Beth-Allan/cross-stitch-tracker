import { ChartGroupSkeleton, FiguresSkeleton } from "@/components/features/shared/page-skeletons";

export default function DesignerLoading() {
  return (
    <ChartGroupSkeleton>
      <FiguresSkeleton count={4} />
    </ChartGroupSkeleton>
  );
}
