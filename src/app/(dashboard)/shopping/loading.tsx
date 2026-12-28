import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

export default function ShoppingLoading() {
  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <Skeleton className="h-8 w-44 rounded-lg" />
        <SkeletonLine className="w-72" />
      </div>

      <div>
        {/* What the trip is for + search */}
        <Skeleton className="h-[57px] w-full rounded-lg sm:h-[37px]" />
        <Skeleton className="mt-4 h-[38px] w-full rounded-lg" />

        {/* Tabs, half the width each */}
        <div className="mt-4 grid h-8 grid-cols-2 items-center">
          <Skeleton className="mx-auto h-4 w-20" />
          <Skeleton className="mx-auto h-4 w-24" />
        </div>

        <div className="pt-8 pb-12">
          {/* By Project / By Supply Type */}
          <Skeleton className="mb-5 h-10 w-[215px] rounded-lg" />

          <div className="mb-4 flex h-5 items-center justify-between">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-12" />
          </div>

          <div className="flex flex-col gap-4">
            {[3, 6].map((projects) => (
              <div key={projects}>
                <div className="flex h-9 items-center justify-between">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-3 w-12" />
                </div>
                <div className="flex flex-col gap-2">
                  {Array.from({ length: projects }).map((_, i) => (
                    <div
                      key={i}
                      className="border-border bg-card flex h-[88px] items-center gap-3 rounded-xl border p-3 sm:h-[68px]"
                    >
                      <Skeleton className="size-5" />
                      <Skeleton className="size-10 shrink-0" />
                      <div>
                        <SkeletonLine className="w-36" />
                        <Skeleton className="mt-0.5 h-3 w-28" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
