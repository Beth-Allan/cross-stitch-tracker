import {
  SearchBoxSkeleton,
  TableSkeleton,
  TitleRowSkeleton,
} from "@/components/features/shared/page-skeletons";

export default function GenresLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <TitleRowSkeleton title="w-20" button="w-28" />
        <SearchBoxSkeleton />
      </div>
      <TableSkeleton columns="5fr 4fr" columnCount={2} cardHeight="h-[78px]" />
    </div>
  );
}
