import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonLine, SkeletonTabs } from "@/components/ui/skeleton";

function HeadingSkeleton({ width }: { width: string }) {
  return (
    <div className="h-9">
      <Skeleton className={`h-6 ${width}`} />
      <Skeleton className="mt-2.5 h-0.5 w-10 rounded-full" />
    </div>
  );
}

export default function DashboardLoading() {
  return (
    <div>
      <SkeletonTabs widths={["w-20", "w-16"]} />

      <div className="mx-auto max-w-[1100px] space-y-16">
        {/* Title + Quick Add */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="w-[257px]">
            <Skeleton className="h-8 w-40 rounded-lg" />
            <div className="mt-1">
              <SkeletonLine className="w-64" />
            </div>
          </div>
          <Skeleton className="h-[38px] w-36 rounded-xl" />
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
          <div className="min-w-0 space-y-12">
            {/* Currently Stitching */}
            <section>
              <HeadingSkeleton width="w-48" />
              <div className="mt-4 flex gap-4 overflow-hidden pb-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="border-border bg-card h-[304px] w-[280px] shrink-0 overflow-hidden rounded-xl border"
                  >
                    <Skeleton className="h-40 w-full rounded-none" />
                    <div className="space-y-2.5 p-3.5">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-3 w-36" />
                      <Skeleton className="h-3 w-28" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Start Next */}
            <section>
              <HeadingSkeleton width="w-24" />
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={i}
                    className="border-border bg-card h-[438px] overflow-hidden rounded-xl border"
                  >
                    <Skeleton className="aspect-[4/3] w-full rounded-none" />
                    <div className="space-y-2.5 p-4">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Collection Stats: folded to its title on a phone */}
          <div className="max-lg:mt-12">
            <Card className="gap-0 p-4 md:h-[476px]">
              <Skeleton className="h-3 w-28 md:mb-5" />
              <div className="hidden flex-col gap-3.5 md:flex">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex h-5 items-center gap-2.5">
                    <Skeleton className="size-4" />
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="ml-auto h-3.5 w-6" />
                  </div>
                ))}
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="border-border space-y-2 border-t pt-4">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-4 w-36" />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Rediscover This One */}
        <div className="border-border bg-card grid h-[278px] grid-cols-1 overflow-hidden rounded-2xl border shadow-sm md:grid-cols-[320px_1fr]">
          <Skeleton className="h-full rounded-none max-md:hidden" />
          <div className="flex flex-col justify-center gap-4 p-7 md:p-8">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-28" />
            <div className="flex gap-2.5">
              <Skeleton className="h-10 w-36 rounded-xl" />
              <Skeleton className="h-10 w-40 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Buried Treasures */}
        <div className="flex flex-col gap-4">
          <HeadingSkeleton width="w-44" />
          <SkeletonLine className="w-72" />
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="border-border bg-card flex h-[78px] items-center gap-4 rounded-xl border px-4"
              >
                <Skeleton className="mx-1.5 h-5 w-4" />
                <Skeleton className="size-12 rounded-lg" />
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
