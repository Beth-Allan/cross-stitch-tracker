import { TitleRowSkeleton } from "@/components/features/shared/page-skeletons";
import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

export default function SeriesLoading() {
  return (
    <div className="space-y-6">
      <TitleRowSkeleton title="w-20" button="w-28" />

      {/* Sort pills */}
      <div className="flex h-6 items-center gap-2">
        <Skeleton className="mr-2 h-3 w-14" />
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-14 rounded-full" />
      </div>

      {/* Series cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="border-border bg-card rounded-xl border p-5">
            <div className="mb-4 grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="aspect-square rounded-lg" />
              ))}
            </div>
            <SkeletonLine className="w-36" />
            <Skeleton className="mt-1 h-3 w-24" />
            <Skeleton className="mt-3 h-2 w-full rounded-full" />
            <div className="mt-2 flex h-5 items-center justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3.5 w-8" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
