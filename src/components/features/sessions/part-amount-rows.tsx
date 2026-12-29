"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/utils/format-number";
import type { LoggingPart } from "@/types/session";
import { NO_PART, totalOf, type PartAmounts } from "./part-amounts";

const UNFINISHED_SHOWN = 3;

interface PartAmountRowsProps {
  /** In the order they are listed, the finished ones last */
  parts: LoggingPart[];
  /** Parts the saved session was given to, which are never tucked away */
  savedPartIds: string[];
  amounts: PartAmounts;
  onChange: (amounts: PartAmounts) => void;
}

function tuckedLine(tucked: LoggingPart[]): string {
  const finished = tucked.filter((part) => part.finished).length;
  const unfinished = tucked.length - finished;
  return [
    unfinished > 0 && `${unfinished} more ${unfinished === 1 ? "part" : "parts"}`,
    finished > 0 && `${finished} finished`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** A number box beside each part, in place of the single stitch count. */
export function PartAmountRows({ parts, savedPartIds, amounts, onChange }: PartAmountRowsProps) {
  const id = useId();
  const [showAll, setShowAll] = useState(false);
  const rowsRef = useRef<HTMLDivElement>(null);

  const first = new Set([
    ...parts
      .filter((part) => !part.finished)
      .slice(0, UNFINISHED_SHOWN)
      .map((part) => part.id),
    ...savedPartIds,
  ]);
  const shown = showAll ? parts : parts.filter((part) => first.has(part.id));
  const tucked = parts.filter((part) => !shown.includes(part));

  const handleShowAll = () => {
    setShowAll(true);
    // The line goes once it is used, so the keyboard is handed to the rows it opened
    rowsRef.current?.focus();
  };

  return (
    <div>
      <span
        id={`${id}-label`}
        className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wider uppercase"
      >
        Stitch Count
      </span>
      <div
        ref={rowsRef}
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        tabIndex={-1}
        className="space-y-2 outline-none"
      >
        {[...shown, { id: NO_PART, name: "Not for a part" }].map((row) => (
          <div key={row.id} className="flex items-center gap-3">
            <label
              htmlFor={`${id}-${row.id}`}
              className={cn(
                "min-w-0 flex-1 truncate text-sm",
                row.id === NO_PART ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {row.name}
            </label>
            <Input
              id={`${id}-${row.id}`}
              aria-label={`${row.name} stitches`}
              type="number"
              min={0}
              value={amounts[row.id] ?? ""}
              onChange={(e) => onChange({ ...amounts, [row.id]: e.target.value })}
              placeholder="0"
              className="w-24 shrink-0 text-right font-mono tabular-nums"
            />
          </div>
        ))}
      </div>

      {tucked.length > 0 && (
        <button
          type="button"
          onClick={handleShowAll}
          className="text-muted-foreground hover:text-foreground mt-2 inline-flex min-h-11 items-center gap-1 text-sm transition-colors md:min-h-9"
        >
          <ChevronDown className="size-3.5" />
          {tuckedLine(tucked)}
        </button>
      )}

      <div className="border-border mt-2 flex items-center justify-between border-t pt-2">
        <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Total
        </span>
        <output
          aria-label="Total"
          className="text-foreground font-mono text-sm font-semibold tabular-nums"
        >
          {formatNumber(totalOf(amounts))}
        </output>
      </div>
      <p id={`${id}-help`} className="text-muted-foreground mt-1 text-sm">
        Type beside each part you stitched. The total adds itself.
      </p>
    </div>
  );
}
