"use client";

import { startTransition, useOptimistic } from "react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** `ShoppingBag` draws the bag over its own handle, so a solid fill would leave a plain block. */
export const FILLED_BAG = "[fill-opacity:0.45]";

export interface ChartMarkProps {
  chartId: string;
  chartName: string;
  marked: boolean;
  /** `cover` sits on a picture, so it brings its own background; `labelled` says what it is for. */
  variant?: "plain" | "cover" | "labelled";
  className?: string;
}

interface ChartMarkButtonProps extends Pick<ChartMarkProps, "marked" | "variant" | "className"> {
  icon: LucideIcon;
  /** Added to the icon while it is filled in. */
  filledClassName?: string;
  /** What the mark means, shown beside the icon or on hover. */
  label: string;
  /** The same, naming the chart, for a page with many of them. */
  accessibleName: string;
  messages: { marked: string; cleared: string; failed: string };
  save: (want: boolean) => Promise<{ success: boolean }>;
}

/**
 * Sets one mark on a chart in one click, and clears it with another.
 *
 * It fills in at once and falls back to the saved value if the save fails. `marked` is that saved
 * value: the action refreshes the page's data, so every button for the same chart moves together.
 */
export function ChartMarkButton({
  icon: Icon,
  filledClassName,
  label,
  accessibleName,
  messages,
  save,
  marked,
  variant = "plain",
  className,
}: ChartMarkButtonProps) {
  const [shown, setShown] = useOptimistic(marked);

  function handleClick() {
    const want = !shown;
    startTransition(async () => {
      setShown(want);
      try {
        const result = await save(want);
        if (result.success) {
          toast.success(want ? messages.marked : messages.cleared);
          return;
        }
      } catch (error) {
        console.error(`"${label}" save failed:`, error);
      }
      toast.error(messages.failed);
    });
  }

  const labelled = variant === "labelled";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={shown}
      aria-label={labelled ? undefined : accessibleName}
      title={labelled ? undefined : label}
      className={cn(
        "group/mark focus-visible:ring-ring flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-2",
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
        <Icon
          aria-hidden="true"
          strokeWidth={1.75}
          className={cn(
            "size-5 transition-colors",
            shown
              ? cn(
                  "fill-[var(--status-kitting-dot)] text-[var(--status-kitting-text)]",
                  filledClassName,
                )
              : "text-muted-foreground group-hover/mark:text-[var(--status-kitting-text)]",
          )}
        />
      </span>
      {labelled && label}
    </button>
  );
}
