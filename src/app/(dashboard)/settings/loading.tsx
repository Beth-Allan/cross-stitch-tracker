import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="px-6 pt-6 pb-4">
      <Skeleton className="mb-5 h-8 w-28 rounded-lg" />

      {/* Cover photo sizes */}
      <div className="bg-card ring-foreground/10 h-[206px] max-w-2xl rounded-xl p-4 ring-1 sm:h-[146px]">
        <SkeletonLine className="w-36" />
        <SkeletonLine className="w-full" />
        <SkeletonLine className="w-2/3" />
        <div className="mt-3">
          <SkeletonLine className="w-3/4" />
        </div>
      </div>
    </div>
  );
}
