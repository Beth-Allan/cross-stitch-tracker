import {
  SearchBoxSkeleton,
  TableSkeleton,
  TitleRowSkeleton,
} from "@/components/features/shared/page-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function FabricLoading() {
  return (
    <div className="space-y-6">
      <TitleRowSkeleton title="w-20" button="w-28" />

      {/* Tabs */}
      <div className="border-border flex h-[43px] items-center gap-9 border-b px-4">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-16" />
      </div>

      <div className="space-y-4">
        <SearchBoxSkeleton />
        <TableSkeleton
          columns="1.2fr 1.8fr 1fr 1fr 1fr 1.3fr 1.5fr"
          columnCount={7}
          cardHeight="h-24"
        />
      </div>
    </div>
  );
}
