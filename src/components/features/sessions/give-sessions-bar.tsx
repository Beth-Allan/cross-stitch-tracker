"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { useFocusOnOpen } from "@/components/hooks/use-keyboard-place";
import { Button } from "@/components/ui/button";
import { giveSessionsToPart } from "@/lib/actions/session-actions";
import { sumOfStitches } from "@/lib/utils/session-parts";
import type { LoggingPart, StitchSessionRow } from "@/types/session";
import { overTotalText, partPastSize } from "./over-total";

interface GiveSessionsBarProps {
  projectId: string;
  /** In the order the logging box lists them, so the last one stitched is offered first */
  parts: LoggingPart[];
  selected: StitchSessionRow[];
  onClose: () => void;
}

function countOf(sessions: StitchSessionRow[]): string {
  return `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`;
}

/** The question to ask before the part goes past its size, or null when it does not. */
function pastSizeQuestion(part: LoggingPart, selected: StitchSessionRow[]): string | null {
  const past = partPastSize(part, {
    alreadyGiven: sumOfStitches(
      selected.flatMap(({ parts }) => parts.filter(({ partId }) => partId === part.id)),
    ),
    stitches: selected.reduce((total, { stitchCount }) => total + stitchCount, 0),
  });
  if (!past) return null;
  return `${overTotalText([past])} Give ${selected.length === 1 ? "it" : "them"} anyway?`;
}

/** Takes the place of the list's header while sessions are being picked for a part. */
export function GiveSessionsBar({ projectId, parts, selected, onClose }: GiveSessionsBarProps) {
  const pickerId = useId();
  const barRef = useFocusOnOpen<HTMLDivElement>();
  const [pickedId, setPickedId] = useState<string | null>(null);
  /** The question she has been shown; other ticks or another part make a different one */
  const [asked, setAsked] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const part = parts.find(({ id }) => id === pickedId) ?? parts[0];
  const question = pastSizeQuestion(part, selected);
  const isAsking = question !== null && question === asked;

  function handleGive() {
    if (question && !isAsking) {
      setAsked(question);
      return;
    }

    startTransition(async () => {
      try {
        const result = await giveSessionsToPart(projectId, {
          partId: part.id,
          sessionIds: selected.map(({ id }) => id),
        });
        if (result.success) {
          toast.success(`${countOf(selected)} given to ${part.name}`);
          onClose();
          return;
        }
        toast.error(result.error);
      } catch (error) {
        console.error("Giving sessions to a part failed:", error);
        toast.error(
          `The sessions could not be given to ${part.name}. Check your connection and try again.`,
        );
      }
    });
  }

  return (
    <div
      ref={barRef}
      role="group"
      aria-label="Give sessions to a part"
      tabIndex={-1}
      className="border-border bg-card focus-visible:ring-ring mb-3 flex flex-wrap items-center gap-3 rounded-lg border p-3 outline-none focus-visible:ring-2"
    >
      <span role="status" className="text-foreground text-sm font-medium">
        {selected.length} selected
      </span>
      <div className="flex flex-1 basis-56 items-center gap-2">
        <label htmlFor={pickerId} className="text-muted-foreground text-xs whitespace-nowrap">
          Give to
        </label>
        <select
          id={pickerId}
          value={part.id}
          onChange={(e) => setPickedId(e.target.value)}
          disabled={isPending}
          className="border-border bg-background text-foreground focus-visible:ring-ring h-11 max-w-44 min-w-0 flex-1 rounded-lg border px-2 text-base outline-none focus-visible:ring-2 md:h-8 md:text-sm"
        >
          {parts.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          onClick={onClose}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
        <Button
          onClick={handleGive}
          disabled={selected.length === 0 || isPending}
          className="min-h-11 md:min-h-0"
        >
          {isPending
            ? "Giving..."
            : `Give ${selected.length === 0 ? "sessions" : countOf(selected)}`}
        </Button>
      </div>
      {isAsking && (
        <div
          role="alert"
          className="border-warning-border bg-warning-muted text-warning-muted-foreground basis-full rounded-lg border p-3 text-sm"
        >
          {question}
        </div>
      )}
      <p className="text-muted-foreground basis-full text-xs">
        Each session keeps its date, time and stitches.{" "}
        {parts.some(({ finished }) => finished)
          ? "The project's progress can change, since a finished part already counts in full."
          : "Only the part changes."}
      </p>
    </div>
  );
}
