"use client";

import { startTransition, useOptimistic } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { setWantToStartNext } from "@/lib/actions/chart-actions";
import { cn } from "@/lib/utils";

interface StartNextStarProps {
  chartId: string;
  chartName: string;
  marked: boolean;
  /** `cover` sits on a picture, so it brings its own background; `labelled` says what it is for. */
  variant?: "plain" | "cover" | "labelled";
  className?: string;
}

/**
 * Marks a chart "Want to start next" in one click, and clears it with another.
 *
 * It fills in at once and falls back to the saved value if the save fails. `marked` is that saved
 * value: the action refreshes the page's data, so every star for the same chart moves together.
 */
export function StartNextStar({
  chartId,
  chartName,
  marked,
  variant = "plain",
  className,
}: StartNextStarProps) {
  const [shown, setShown] = useOptimistic(marked);

  function handleClick() {
    const want = !shown;
    startTransition(async () => {
      setShown(want);
      try {
        const result = await setWantToStartNext(chartId, want);
        if (result.success) {
          toast.success(
            want
              ? `${chartName} is marked to start next`
              : `${chartName} is no longer marked to start next`,
          );
          return;
        }
      } catch (error) {
        console.error("StartNextStar save failed:", error);
      }
      toast.error("Couldn't save the star. Please try again.");
    });
  }

  const labelled = variant === "labelled";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={shown}
      aria-label={labelled ? undefined : `Want to start ${chartName} next`}
      title={labelled ? undefined : "Want to start next"}
      className={cn(
        "group/star focus-visible:ring-ring flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-2",
        labelled && "text-muted-foreground hover:text-foreground gap-1.5 px-2 text-sm",
        className,
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center",
          variant === "cover" && "bg-card/90 size-8 rounded-full shadow-sm",
        )}
      >
        <Star
          aria-hidden="true"
          strokeWidth={1.75}
          className={cn(
            "size-5 transition-colors",
            shown
              ? "fill-[var(--status-kitting-dot)] text-[var(--status-kitting-text)]"
              : "text-muted-foreground group-hover/star:text-[var(--status-kitting-text)]",
          )}
        />
      </span>
      {labelled && "Want to start next"}
    </button>
  );
}
