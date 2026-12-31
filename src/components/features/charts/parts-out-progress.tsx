import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PartsOut } from "@/lib/utils/parts-out";

/** "Caught up", or how far along she is with the parts that are out. */
export function PartsOutHeadline({
  partsOut: { caughtUp, percent },
  className,
}: {
  partsOut: PartsOut;
  className?: string;
}) {
  if (!caughtUp) {
    return (
      <span className={cn("text-foreground font-semibold", className)}>
        {percent}% of the parts out
      </span>
    );
  }
  return (
    <span className={cn("text-primary inline-flex items-center gap-1 font-semibold", className)}>
      <Check aria-hidden="true" className="size-[1.1em]" strokeWidth={2.5} />
      <span>Caught up</span>
    </span>
  );
}

/** The two figures in one line, where there is no room for bars. */
export function PartsOutSummary({
  partsOut,
  className,
}: {
  partsOut: PartsOut;
  className?: string;
}) {
  const { wholePercent } = partsOut;

  return (
    <p
      className={cn(
        "text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-[11px]",
        className,
      )}
    >
      <PartsOutHeadline partsOut={partsOut} />
      {wholePercent !== null && <span>{wholePercent}% of the whole design</span>}
    </p>
  );
}

const SIZES = {
  page: { gap: "space-y-2", headline: "text-lg", bar: "h-3", whole: "text-xs" },
  card: { gap: "space-y-1.5", headline: "text-sm", bar: "h-2", whole: "text-[11px]" },
  row: { gap: "space-y-1", headline: "text-[11px]", bar: "h-1.5", whole: "text-[11px]" },
};

/**
 * Two bars: the parts that are out, full when she is caught up, and a thin one for the whole design.
 * A `row` has no room for the words beside the thin bar, so it shows the percentage alone.
 */
export function PartsOutProgress({
  partsOut,
  size = "page",
  className,
}: {
  partsOut: PartsOut;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const { percent, wholePercent } = partsOut;
  const styles = SIZES[size];

  return (
    <div className={cn(styles.gap, className)}>
      <div className={cn("flex", styles.headline)}>
        <PartsOutHeadline partsOut={partsOut} />
      </div>
      <Bar
        percent={percent}
        label={`${percent}% of the parts out`}
        className={styles.bar}
        fillClassName="bg-primary"
      />
      {wholePercent !== null && (
        <div className="flex items-center gap-2.5">
          <Bar
            percent={wholePercent}
            label={`${wholePercent}% of the whole design`}
            className="h-1 flex-1"
            fillClassName="bg-muted-foreground/50"
          />
          <span className={cn("text-muted-foreground tabular-nums", styles.whole)}>
            {wholePercent}%{size !== "row" && " of the whole design"}
          </span>
        </div>
      )}
    </div>
  );
}

function Bar({
  percent,
  label,
  className,
  fillClassName,
}: {
  percent: number;
  label: string;
  className: string;
  fillClassName: string;
}) {
  return (
    <div
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("bg-muted overflow-hidden rounded-full", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width]", fillClassName)}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
