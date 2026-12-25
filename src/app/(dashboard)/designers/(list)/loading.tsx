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
      <TableSkeleton columns="1.7fr 1fr 1fr 1fr 1fr 1.2fr" columnCount={6} cardHeight="h-[84px]" />
    </div>
  );
}
