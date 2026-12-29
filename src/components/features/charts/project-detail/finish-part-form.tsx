"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { finishPart } from "@/lib/actions/part-actions";
import { deviceCalendarDate, toCalendarDate } from "@/lib/utils/calendar-date";
import type { PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { FinishDateBox, useFinishDate } from "./finish-date-box";
import type { ProjectOffer } from "./finish-project-dialog";
import { usePartWrite } from "./use-part-write";

interface FinishPartFormProps {
  projectId: string;
  /** An unfinished part is marked finished; one already finished has its date changed. */
  part: PartData;
  onClose: () => void;
  /** Told what the finish brings: an offer to finish the project, when it was the last part. */
  onFinished: (offer: ProjectOffer | null) => void;
}

export function FinishPartForm({ projectId, part, onClose, onFinished }: FinishPartFormProps) {
  const id = useId();
  const marking = part.finishedAt === null;
  const finishDate = useFinishDate(() => {
    if (marking) return deviceCalendarDate();
    return part.finishDate ? toCalendarDate(part.finishDate) : "";
  });
  const { error, isPending, run } = usePartWrite();
  const problem = finishDate.problem ?? error;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!finishDate.check()) return;
    run(
      () => finishPart(projectId, part.id, { finishDate: finishDate.toSave }),
      ({ projectOffer }) => {
        onClose();
        onFinished(projectOffer);
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p className="font-heading text-foreground mb-3 text-sm font-semibold">
        {marking ? `Finish ${part.name}` : `When ${part.name} was finished`}
      </p>
      <div className="sm:max-w-xs">
        <FormField
          label="Finish date (optional)"
          htmlFor={`${id}-date`}
          hint={
            finishDate.date
              ? "Clear it if you don't remember the day."
              : "No date. It will read “Finished · no date”."
          }
        >
          <FinishDateBox id={`${id}-date`} finishDate={finishDate} disabled={isPending} />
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
