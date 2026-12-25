import { Skeleton, SkeletonLine, SkeletonTabs } from "@/components/ui/skeleton";

export default function ChartsLoading() {
  const stitches = Array.from({ length: 16 }, (_, i) => i);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <Skeleton className="h-8 w-40 rounded-lg" />
        <div className="mt-1 max-sm:h-10">
          <SkeletonLine className="w-80 max-w-full" />
        </div>
      </div>

      <div>
        {/* Tabs: icons alone on a phone */}
        <SkeletonTabs
          className="max-sm:gap-[18px]"
          widths={["w-4 sm:w-16", "w-4 sm:w-24", "w-4 sm:w-14", "w-4 sm:w-36", "w-4 sm:w-24"]}
        />

        <div className="space-y-6">
          {/* Search + Status, Size and Series */}
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-[38px] w-full max-w-[280px] rounded-lg sm:w-[244px]" />
            <Skeleton className="h-[38px] w-[83px] rounded-lg" />
            <Skeleton className="h-[38px] w-[70px] rounded-lg" />
            <Skeleton className="h-[38px] w-[82px] rounded-lg" />
          </div>

          <div className="border-border border-b" />

          {/* Count + sort + view buttons */}
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-14" />
            <div className="flex items-center gap-3">
              <Skeleton className="h-[38px] w-[134px] rounded-lg" />
              <Skeleton className="h-9 w-28 rounded-lg" />
            </div>
          </div>

          {/* Squares fill in like stitches: the charts may be cards, a list or a table, and this suits all three */}
          <div className="flex flex-col items-center justify-center gap-4 py-20">
            <style>{`
          @keyframes stitch-fill {
            0% { opacity: 0.08; transform: scale(0.5); }
            12% { opacity: 0.5; transform: scale(1); }
            65% { opacity: 0.5; transform: scale(1); }
            80% { opacity: 0.08; transform: scale(0.5); }
            100% { opacity: 0.08; transform: scale(0.5); }
          }
        `}</style>
            <div className="grid grid-cols-4 gap-1.5">
              {stitches.map((i) => (
                <div
                  key={i}
                  className="bg-muted-foreground size-3 rounded-sm"
                  style={{
                    animation: "stitch-fill 3.5s ease-in-out infinite",
                    animationDelay: `${i * 0.12}s`,
                    opacity: 0.08,
                  }}
                />
              ))}
            </div>
            <p className="text-muted-foreground/50 text-sm">Loading your projects&hellip;</p>
          </div>
        </div>
      </div>
    </div>
  );
}
