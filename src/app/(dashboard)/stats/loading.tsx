import { Skeleton, SkeletonTabs } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function StatsLoading() {
  return (
    <div>
      <SkeletonTabs widths={["w-14", "w-12", "w-14"]} />

      <div className="space-y-8">
        {/* Today, this week, this month, this year */}
        <div className="bg-success-muted border-success-border grid h-[202px] grid-cols-2 rounded-xl border sm:h-[110px] sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center justify-center gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>

        {/* Lifetime */}
        <div>
          <Skeleton className="mb-4 h-5 w-20" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "bg-card ring-foreground/10 min-h-20 rounded-xl p-4 ring-1",
                  i < 2 && "max-sm:min-h-24",
                  i === 4 && "col-span-2 min-h-[98px] sm:col-span-1",
                )}
              >
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-5 w-20" />
              </div>
            ))}
          </div>
        </div>

        {/* The four charts */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {["h-[318px]", "h-[318px]", "h-[368px]", "h-[368px]"].map((height, i) => (
            <div
              key={i}
              className={`bg-card ring-foreground/10 flex flex-col rounded-xl p-4 ring-1 ${height}`}
            >
              <Skeleton className="mb-4 h-4 w-36" />
              <Skeleton className="w-full flex-1 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
