import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

export default function SuppliesLoading() {
  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <Skeleton className="h-8 w-44 rounded-lg" />
        <div className="mt-1 max-sm:h-10">
          <SkeletonLine className="w-96 max-w-full" />
        </div>
      </div>

      {/* Threads, Beads, Specialty Items */}
      <div className="border-border flex h-[63px] items-center gap-10 border-b px-4 sm:h-[43px]">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-32 max-sm:hidden" />
      </div>

      {/* Filters + buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-[25px] w-[135px] rounded-md" />
        <Skeleton className="h-[25px] w-[105px] rounded-md" />
        <Skeleton className="h-8 max-w-xs min-w-[200px] flex-1 rounded-lg" />
        <div className="ml-auto flex items-center gap-2">
          <Skeleton className="h-[34px] w-[66px] rounded-lg" />
          <Skeleton className="h-7 w-[119px] rounded-lg" />
          <Skeleton className="h-8 w-[110px] rounded-lg" />
        </div>
      </div>

      {/* Supply cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
        {Array.from({ length: 16 }).map((_, i) => (
          <div
            key={i}
            className="border-border bg-card flex h-[158px] flex-col items-center gap-3 rounded-xl border p-4 shadow-sm"
          >
            <Skeleton className="size-12 rounded-lg" />
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}
