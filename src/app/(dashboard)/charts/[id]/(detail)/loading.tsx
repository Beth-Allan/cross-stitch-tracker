import { Skeleton, SkeletonLine, SkeletonTabs } from "@/components/ui/skeleton";

function InfoCardSkeleton({ rows }: { rows: number }) {
  return (
    <div className="bg-card border-border overflow-hidden rounded-xl border">
      <div className="border-border flex h-[49px] items-center gap-2 border-b px-5">
        <Skeleton className="size-4" />
        <Skeleton className="h-4 w-28" />
      </div>
      <div className="divide-border/60 divide-y px-5 py-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex h-[41px] items-center justify-between">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ChartLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {/* Cover */}
        <Skeleton className="h-40 w-full rounded-lg md:h-48" />

        {/* Back link + Edit */}
        <div className="flex h-11 items-center justify-between">
          <Skeleton className="h-3.5 w-20" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-16 rounded-lg" />
            <Skeleton className="mx-3.5 h-4 w-4" />
          </div>
        </div>

        {/* Name, designer, status */}
        <Skeleton className="h-8 w-64 rounded-lg lg:h-9" />
        <div className="flex h-6 items-center">
          <Skeleton className="h-4 w-44" />
        </div>
        <div className="flex h-11 items-center gap-3">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      </div>

      <div>
        <SkeletonTabs widths={["w-14", "w-14", "w-14"]} />

        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <InfoCardSkeleton rows={4} />
            <InfoCardSkeleton rows={4} />
            <InfoCardSkeleton rows={2} />
            <InfoCardSkeleton rows={2} />
          </div>

          {/* Working Copies */}
          <div className="bg-card border-border overflow-hidden rounded-xl border">
            <div className="border-border flex h-14 items-center justify-between border-b px-5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-7 w-16 rounded-lg" />
            </div>
            <div className="px-5 py-4">
              <SkeletonLine className="w-56" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
