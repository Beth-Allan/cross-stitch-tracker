import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

const COLUMNS = "grid grid-cols-[231px_1fr_190px_163px_46px_76px] items-center max-lg:grid-cols-5";

export default function SessionsLoading() {
  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <Skeleton className="h-8 w-28 rounded-lg" />
        <div className="mt-1">
          <SkeletonLine className="w-72" />
        </div>
      </div>

      <div>
        {/* Count + Log Session */}
        <div className="mb-3 flex h-7 items-center justify-between">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-7 w-28 rounded-lg" />
        </div>

        {/* Table, from tablet width up */}
        <div className="bg-card border-border hidden overflow-hidden rounded-xl border md:block">
          <div className={`border-border h-[41px] border-b ${COLUMNS}`}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="mx-4 h-3 w-14" />
            ))}
          </div>
          <div className="divide-border/50 divide-y">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className={`h-[68px] ${COLUMNS}`}>
                <Skeleton className="mx-4 h-3.5 w-24" />
                <Skeleton className="mx-4 h-3.5 w-36" />
                <Skeleton className="mx-4 h-3.5 w-10" />
                <Skeleton className="mx-4 h-3.5 w-14" />
              </div>
            ))}
          </div>
        </div>

        {/* Cards, on a phone */}
        <div className="flex flex-col gap-2 md:hidden">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-card border-border h-[84px] rounded-xl border px-4 py-3">
              <SkeletonLine className="w-24" />
              <Skeleton className="mt-1 h-3 w-36" />
              <Skeleton className="mt-2 h-3 w-28" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
