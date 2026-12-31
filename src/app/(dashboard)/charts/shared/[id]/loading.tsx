import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

export default function SharedProjectsLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="flex min-h-11 items-center justify-between">
          <SkeletonLine className="w-20" />
          <Skeleton className="h-7 w-28 rounded-lg" />
        </div>
        <div className="space-y-2">
          <SkeletonLine className="w-32" />
          <Skeleton className="h-9 w-64 max-w-full rounded-lg" />
          <SkeletonLine className="w-48" />
        </div>
      </div>
      <div>
        <Skeleton className="mb-3 h-5 w-20" />
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
          {["a", "b", "c"].map((card) => (
            <Skeleton key={card} className="h-20 rounded-xl" />
          ))}
        </div>
      </div>
      <div>
        <Skeleton className="mb-3 h-5 w-20" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    </div>
  );
}
