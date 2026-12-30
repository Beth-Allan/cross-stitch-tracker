"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { cn } from "@/lib/utils";
import { deviceCalendarDate } from "@/lib/utils/calendar-date";

export type FinishDate = ReturnType<typeof useFinishDate>;

/** A finish date she can leave blank, held as the box gives it: "" is no date. */
export function useFinishDate(initial: () => string) {
  const [date, setDate] = useState(initial);
  const [inFuture, setInFuture] = useState(false);

  function change(value: string) {
    setDate(value);
    setInFuture(false);
  }

  /** The box's max stops the picker but not a typed date, so a form asks this before it saves. */
  function check(): boolean {
    const future = date > deviceCalendarDate();
    setInFuture(future);
    return !future;
  }

  return {
    date,
    change,
    check,
    toSave: date || null,
    problem: inFuture ? "Finish date cannot be in the future" : null,
  };
}

interface FinishDateBoxProps {
  id: string;
  finishDate: FinishDate;
  disabled: boolean;
  className?: string;
}

/** Its hint, in the form around it, has the box's id and "-hint". */
export function FinishDateBox({ id, finishDate, disabled, className }: FinishDateBoxProps) {
  const { date, change } = finishDate;
  const groupRef = useRef<HTMLDivElement>(null);

  function handleClear() {
    change("");
    // The button goes once it is used. The box is no place for the keyboard: see its note below
    groupRef.current?.focus();
  }

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Finish date"
      aria-describedby={`${id}-hint`}
      tabIndex={-1}
      className="focus-visible:ring-ring flex items-center gap-2 rounded-lg outline-none focus-visible:ring-2"
    >
      {/* Safari draws today's date in an empty box, so its text is hidden until she clicks in */}
      <DateInput
        id={id}
        value={date}
        max={deviceCalendarDate()}
        onChange={(e) => change(e.target.value)}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        className={cn(!date && "focus:text-foreground text-transparent", className)}
      />
      {date && (
        <Button
          type="button"
          variant="ghost"
          onClick={handleClear}
          disabled={disabled}
          className="min-h-11 md:min-h-0"
        >
          Clear date
        </Button>
      )}
    </div>
  );
}
