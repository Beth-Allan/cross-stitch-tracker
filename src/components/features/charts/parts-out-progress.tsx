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

/** Two bars: the parts that are out, full when she is caught up, and a thin one for the whole design. */
export function PartsOutProgress({
  partsOut,
  className,
}: {
  partsOut: PartsOut;
  className?: string;
}) {
  const { percent, wholePercent } = partsOut;

  return (
    <div className={cn("space-y-2", className)}>
      <div>
        <PartsOutHeadline partsOut={partsOut} className="text-lg" />
      </div>
      <Bar
        percent={percent}
        label={`${percent}% of the parts out`}
        className="h-3"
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
          <span className="text-muted-foreground text-xs tabular-nums">
            {wholePercent}% of the whole design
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
