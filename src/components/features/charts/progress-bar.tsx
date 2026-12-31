import { cn } from "@/lib/utils";
import { calculateProgressPercent } from "@/lib/utils/progress";

interface ProgressBarProps {
  value: number;
  max: number;
  className?: string;
  color?: string;
  size?: keyof typeof SIZES;
}

const SIZES = {
  default: { gap: "gap-3", bar: "h-2", percent: "text-sm" },
  thin: { gap: "gap-2", bar: "h-1.5", percent: "text-xs" },
};

export function ProgressBar({
  value,
  max,
  className,
  color = "bg-primary",
  size = "default",
}: ProgressBarProps) {
  const styles = SIZES[size];
  const percentage = calculateProgressPercent(value, max);

  return (
    <div className={cn("flex items-center", styles.gap, className)}>
      <div
        className={cn("bg-muted flex-1 rounded-full", styles.bar)}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${percentage}% complete`}
      >
        <div
          className={cn("h-full rounded-full transition-[width]", color)}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className={cn("text-muted-foreground font-mono tabular-nums", styles.percent)}>
        {percentage}%
      </span>
    </div>
  );
}
