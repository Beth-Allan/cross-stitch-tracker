import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";

export default function OneFabricLoading() {
  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <SkeletonLine className="w-40" />

      {/* Name + buttons */}
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-48 rounded-lg" />
          <div className="mt-0.5">
            <SkeletonLine className="w-32" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-16 rounded-lg md:h-7" />
          <Skeleton className="h-11 w-20 rounded-lg md:h-7" />
        </div>
      </div>

      {/* Details card */}
      <div className="border-border bg-card grid grid-cols-2 gap-6 rounded-xl border p-6 md:grid-cols-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <SkeletonLine className="w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
