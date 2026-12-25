import { cn } from "@/lib/utils";

/** One pulsing block of a loading placeholder. Its size and shape come from `className`. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="skeleton"
      className={cn("bg-muted animate-skeleton-pulse rounded", className)}
    />
  );
}

/** A bar standing in for one line of `text-sm`: as tall as the line, with a thinner bar inside. */
export function SkeletonLine({ className }: { className?: string }) {
  return (
    <div className="flex h-5 items-center">
      <Skeleton className={cn("h-3.5", className)} />
    </div>
  );
}

/** Stands in for a `TabsList variant="line"` and the gap above its panel. */
export function SkeletonTabs({ widths, className }: { widths: string[]; className?: string }) {
  return (
    <div className={cn("mb-8 flex h-8 items-center gap-4 px-2", className)}>
      {widths.map((width, i) => (
        <Skeleton key={i} className={cn("h-4", width)} />
      ))}
    </div>
  );
}
