"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { useFocusOnOpen } from "@/components/hooks/use-keyboard-place";
import { Button } from "@/components/ui/button";
import { finishPart } from "@/lib/actions/part-actions";
import { deviceCalendarDate, toCalendarDate } from "@/lib/utils/calendar-date";
import type { PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { FinishDateBox, useFinishDate } from "./finish-date-box";
import type { ProjectOffer } from "./finish-project-dialog";
import { PictureField } from "./part-picture";
import { isOnScreen } from "./use-part-files";
import { usePictureChoice } from "./use-part-picture";
import { usePartWrite } from "./use-part-write";

interface FinishPartFormProps {
  projectId: string;
  /** An unfinished part is marked finished; one already finished has its date changed. */
  part: PartData;
  onCancel: () => void;
  /** Told what the finish brings: an offer to finish the project, when it was the last part. */
  onFinished: (offer: ProjectOffer | null) => void;
}

export function FinishPartForm({ projectId, part, onCancel, onFinished }: FinishPartFormProps) {
  const id = useId();
  const marking = part.finishedAt === null;
  const finishDate = useFinishDate(() => {
    if (marking) return deviceCalendarDate();
    return part.finishDate ? toCalendarDate(part.finishDate) : "";
  });
  const photo = usePictureChoice(part.id);
  const formRef = useFocusOnOpen<HTMLFormElement>();
  const { error, isPending, hold, run } = usePartWrite();
  const problem = finishDate.problem ?? error;

  /** The upload can outlast her looking: a failure she would not see in the form is said elsewhere. */
  function fail(reason: string) {
    if (!isOnScreen(formRef.current)) {
      toast.error(`${part.name} wasn't ${marking ? "marked finished" : "saved"}. ${reason}`);
    }
    return { success: false as const, error: reason };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!finishDate.check()) return;
    hold();
    const uploaded = await photo.upload();
    run(
      async () => {
        if (!uploaded.success) return fail(uploaded.error);
        try {
          const result = await finishPart(projectId, part.id, {
            finishDate: finishDate.toSave,
            ...(!marking && { changesDate: true }),
            ...uploaded.change,
          });
          return result.success ? result : fail(result.error);
        } catch (err) {
          console.error("Part write failed:", err);
          return fail("Something went wrong. Please try again.");
        }
      },
      ({ projectOffer }) => onFinished(projectOffer),
    );
  }

  return (
    <form
      ref={formRef}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      onSubmit={handleSubmit}
      noValidate
      className="outline-ring rounded-md outline-offset-8 focus-visible:outline-2"
    >
      <p id={`${id}-title`} className="font-heading text-foreground mb-3 text-sm font-semibold">
        {marking ? `Finish ${part.name}` : `When ${part.name} was finished`}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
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
        {marking && (
          <PictureField
            choice={photo}
            disabled={isPending}
            label="Finished photo (optional)"
            addLabel="Add finished photo"
            pickerLabel="Choose a finished photo"
            hint={
              part.pictureKey
                ? "It takes the place of the picture this part has now. You can add or change it later."
                : "You can add or change it later."
            }
          />
        )}
      </div>
      {problem && (
        <p role="alert" className="text-destructive mt-3 text-sm wrap-anywhere">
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
          onClick={onCancel}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
