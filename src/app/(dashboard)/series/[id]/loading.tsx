import { ChartGroupSkeleton } from "@/components/features/shared/page-skeletons";
import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

export default function OneSeriesLoading() {
  return (
    <ChartGroupSkeleton byline>
      <div className="space-y-2">
        <div className="flex h-5 items-center gap-3">
          <Skeleton className="h-2 flex-1 rounded-full" />
          <Skeleton className="h-3 w-20" />
        </div>
        <SkeletonLine className="w-24" />
      </div>
    </ChartGroupSkeleton>
  );
}
