import {
  SearchBoxSkeleton,
  TableSkeleton,
  TitleRowSkeleton,
} from "@/components/features/shared/page-skeletons";

export default function DesignersLoading() {
  return (
    <div className="space-y-6">
      <TitleRowSkeleton title="w-28" button="w-32" />
      <SearchBoxSkeleton />
      <TableSkeleton columns={[1.7, 1, 1, 1, 1, 1.2]} cardHeight="h-[84px]" />
    </div>
  );
}
