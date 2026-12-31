"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useFocusOnOpen } from "@/components/hooks/use-keyboard-place";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/utils/format-number";
import type { LoggingPart } from "@/types/session";
import { offeredFirst } from "./part-amounts";

interface WhichPartQuestionProps {
  /** How many stitches she left beside "Not for a part" */
  stitches: number;
  /** In the order the rows list them */
  parts: LoggingPart[];
  onPick: (partId: string) => void;
}

/** Asked before stitches are saved for no part, with a button for each part they could be for. */
export function WhichPartQuestion({ stitches, parts, onPick }: WhichPartQuestionProps) {
  const headingId = useId();
  const groupRef = useFocusOnOpen<HTMLDivElement>();
  const [showAll, setShowAll] = useState(false);

  const first = offeredFirst(parts);
  const offered = showAll || first.length === 0 ? parts : first;

  const handleShowAll = () => {
    setShowAll(true);
    // The button goes once it is used, so the keyboard is handed back to the question
    groupRef.current?.focus();
  };

  return (
    <div
      ref={groupRef}
      role="group"
      aria-labelledby={headingId}
      tabIndex={-1}
      className="border-warning-border bg-warning-muted focus-visible:ring-ring scroll-mb-24 rounded-lg border p-3 outline-none focus-visible:ring-2"
    >
      <p id={headingId} className="text-warning-muted-foreground text-sm font-semibold">
        {stitches === 1
          ? "Which part was this stitch for?"
          : `Which part were these ${formatNumber(stitches)} stitches for?`}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {offered.map(({ id, name }) => (
          <Button
            key={id}
            variant="outline"
            onClick={() => onPick(id)}
            className="min-h-11 max-w-full rounded-full px-3.5 md:min-h-9"
          >
            <span className="truncate">{name}</span>
          </Button>
        ))}
        {offered.length < parts.length && (
          <Button
            variant="outline"
            onClick={handleShowAll}
            className="min-h-11 rounded-full px-3.5 md:min-h-9"
          >
            More parts
            <ChevronDown className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
