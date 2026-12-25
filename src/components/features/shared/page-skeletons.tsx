import { Skeleton, SkeletonLine } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Loading placeholders for layouts more than one page shares. Each is drawn to the page it stands
 * in for, at phone width too, so nothing moves when the page arrives: a change to one of those
 * layouts changes its placeholder here.
 */

function rows(count: number) {
  return Array.from({ length: count }, (_, i) => i);
}

/** A page title with its "Add" button. */
export function TitleRowSkeleton({ title, button }: { title: string; button: string }) {
  return (
    <div className="flex items-center justify-between">
      <Skeleton className={cn("h-8 rounded-lg", title)} />
      <Skeleton className={cn("h-8 rounded-lg", button)} />
    </div>
  );
}

/** The search box above a reference table. */
export function SearchBoxSkeleton() {
  return <Skeleton className="h-8 w-full max-w-xs rounded-lg" />;
}

interface TableSkeletonProps {
  /** Column widths as grid tracks; the edit and delete column is added at the end. */
  columns: string;
  columnCount: number;
  cardHeight: string;
}

/** A reference table: a table from tablet width up, a stack of cards on a phone. */
export function TableSkeleton({ columns, columnCount, cardHeight }: TableSkeletonProps) {
  const gridTemplateColumns = `${columns} 88px`;

  return (
    <>
      <div className="border-border bg-card hidden overflow-hidden rounded-xl border md:block">
        <div
          className="border-border grid h-10 items-center border-b"
          style={{ gridTemplateColumns }}
        >
          {rows(columnCount).map((i) => (
            <Skeleton key={i} className="mx-4 h-3 w-16" />
          ))}
        </div>
        <div className="divide-border/60 divide-y">
          {rows(8).map((row) => (
            <div key={row} className="grid h-[50px] items-center" style={{ gridTemplateColumns }}>
              {rows(columnCount).map((i) => (
                <Skeleton key={i} className={cn("mx-4 h-3.5", i === 0 ? "w-28" : "w-10")} />
              ))}
              <div className="flex justify-end gap-3 pr-4">
                <Skeleton className="size-4" />
                <Skeleton className="size-4" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 md:hidden">
        {rows(6).map((i) => (
          <div
            key={i}
            className={cn(
              "border-border bg-card flex justify-between rounded-xl border p-4",
              cardHeight,
            )}
          >
            <div>
              <SkeletonLine className="w-32" />
              <SkeletonLine className="w-20" />
            </div>
            <div className="flex gap-3 pt-1">
              <Skeleton className="size-4" />
              <Skeleton className="size-4" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** One designer, genre or series: its name, its figures, then its charts. */
export function ChartGroupSkeleton({
  byline = false,
  children,
}: {
  byline?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <SkeletonLine className="w-28" />
      <div className="flex items-start justify-between">
        <div>
          <Skeleton className="h-8 w-48 rounded-lg" />
          {byline && (
            <div className="mt-0.5">
              <SkeletonLine className="w-24" />
            </div>
          )}
        </div>
        <div className="flex gap-1">
          <Skeleton className="size-7 rounded-md" />
          <Skeleton className="size-7 rounded-md" />
        </div>
      </div>

      {children}

      <div>
        <div className="mb-3 flex h-5 items-center justify-between">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-40 rounded-full" />
        </div>
        <div className="space-y-2">
          {rows(5).map((i) => (
            <div
              key={i}
              className="border-border flex h-[66px] items-center gap-3 rounded-lg border p-3"
            >
              <Skeleton className="size-10 shrink-0 rounded-lg" />
              <div className="flex-1">
                <SkeletonLine className="w-36" />
                <SkeletonLine className="w-24" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The row of small labelled figures under a designer's or a genre's name. */
export function FiguresSkeleton({ count }: { count: number }) {
  return (
    <div className="flex h-11 gap-6">
      {rows(count).map((i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-5 w-6" />
        </div>
      ))}
    </div>
  );
}

/** The list of storage locations, or of stitching apps. */
export function PlaceListSkeleton({ title, button }: { title: string; button: string }) {
  return (
    <div className="px-6 pt-6 pb-4">
      <div className="mb-5">
        <TitleRowSkeleton title={title} button={button} />
      </div>
      <div className="space-y-2">
        {rows(6).map((i) => (
          <div
            key={i}
            className="border-border bg-card flex h-[70px] items-center gap-3 rounded-xl border px-4 shadow-sm"
          >
            <Skeleton className="size-8 shrink-0 rounded-lg" />
            <div>
              <SkeletonLine className="w-32" />
              <Skeleton className="mt-0.5 h-3 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One storage location, or one stitching app: its name, then the projects in it. */
export function PlaceSkeleton() {
  return (
    <div className="px-6 pt-6 pb-4">
      <div className="mb-4">
        <SkeletonLine className="w-24" />
      </div>
      <div className="flex h-[52px] items-start justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-xl" />
          <div>
            <Skeleton className="h-7 w-32 rounded-lg" />
            <SkeletonLine className="w-20" />
          </div>
        </div>
        <Skeleton className="size-7 rounded-md" />
      </div>
      <div className="mt-6 space-y-2">
        {rows(6).map((i) => (
          <div
            key={i}
            className="border-border bg-card flex h-16 items-center justify-between rounded-xl border px-4 shadow-sm"
          >
            <div>
              <SkeletonLine className="w-36" />
              <Skeleton className="mt-0.5 h-3 w-28" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function FieldSkeleton({ box }: { box: string }) {
  return (
    <div className="space-y-1.5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className={cn("w-full rounded-lg", box)} />
    </div>
  );
}

/** The chart form, for a new chart and for an edit. */
export function ChartFormSkeleton() {
  return (
    <div className="mx-auto max-w-[720px] px-5 pt-12 pb-20 lg:px-8">
      <div className="mb-4">
        <SkeletonLine className="w-20" />
      </div>
      <Skeleton className="mb-1 h-8 w-52 rounded-lg" />
      <div className="mb-8">
        <SkeletonLine className="w-64" />
      </div>
      <div className="space-y-5">
        <FieldSkeleton box="h-8" />
        <FieldSkeleton box="h-9" />
        <FieldSkeleton box="h-48" />
        <FieldSkeleton box="h-9" />
        <FieldSkeleton box="h-[106px] sm:h-[68px]" />
        <div className="grid grid-cols-2 gap-8 pt-7">
          <FieldSkeleton box="h-8" />
          <FieldSkeleton box="h-8" />
        </div>
      </div>
    </div>
  );
}
