import {
  SearchBoxSkeleton,
  TableSkeleton,
  TitleRowSkeleton,
} from "@/components/features/shared/page-skeletons";

export default function SupplyBrandsLoading() {
  return (
    <div className="space-y-6">
      <TitleRowSkeleton title="w-32" button="w-28" />
      <SearchBoxSkeleton />
      <TableSkeleton columns={[4, 2.5, 2.3]} cardHeight="h-[84px]" />
    </div>
  );
}
