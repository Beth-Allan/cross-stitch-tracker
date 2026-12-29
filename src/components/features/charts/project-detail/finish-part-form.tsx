"use client";

import { useId, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { cn } from "@/lib/utils";
import { finishPart } from "@/lib/actions/part-actions";
import { deviceCalendarDate, toCalendarDate } from "@/lib/utils/calendar-date";
import type { PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { usePartWrite } from "./use-part-write";

interface FinishPartFormProps {
  projectId: string;
  /** An unfinished part is marked finished; one already finished has its date changed. */
  part: PartData;
  onClose: () => void;
}

export function FinishPartForm({ projectId, part, onClose }: FinishPartFormProps) {
  const id = useId();
  const marking = part.finishedAt === null;
  const [date, setDate] = useState(() => {
    if (marking) return deviceCalendarDate();
    return part.finishDate ? toCalendarDate(part.finishDate) : "";
  });
  const [inFuture, setInFuture] = useState(false);
  const { error, isPending, run } = usePartWrite();
  const problem = inFuture ? "Finish date cannot be in the future" : error;

  function changeDate(value: string) {
    setDate(value);
    setInFuture(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // The box's max stops the picker but not a typed date
    if (date > deviceCalendarDate()) {
      setInFuture(true);
      return;
    }
    run(() => finishPart(projectId, part.id, { finishDate: date || null }), onClose);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p className="font-heading text-foreground mb-3 text-sm font-semibold">
        {marking ? `Finish ${part.name}` : `When ${part.name} was finished`}
      </p>
      <div className="sm:max-w-xs">
        {/* Safari draws today's date in an empty box, so its text is hidden until she clicks in */}
        <FormField
          label="Finish date (optional)"
          htmlFor={`${id}-date`}
          hint={
            date
              ? "Clear it if you don't remember the day."
              : "No date. It will read “Finished · no date”."
          }
        >
          <div className="flex items-center gap-2">
            <DateInput
              id={`${id}-date`}
              value={date}
              max={deviceCalendarDate()}
              onChange={(e) => changeDate(e.target.value)}
              aria-describedby={`${id}-date-hint`}
              className={cn(!date && "focus:text-foreground text-transparent")}
            />
            {date && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => changeDate("")}
                disabled={isPending}
                className="min-h-11 md:min-h-0"
              >
                Clear date
              </Button>
            )}
          </div>
        </FormField>
      </div>
      {problem && (
        <p role="alert" className="text-destructive mt-3 text-sm">
          {problem}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={isPending} className="min-h-11 md:min-h-0">
          {marking && <Check className="size-4" data-icon="inline-start" />}
          {isPending ? "Saving..." : marking ? "Mark finished" : "Save"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
