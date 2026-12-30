"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import { useFocusOnOpen } from "@/components/hooks/use-keyboard-place";
import { Button } from "@/components/ui/button";
import { finishParts } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import { FinishDateBox, useFinishDate } from "./finish-date-box";
import type { ProjectOffer } from "./finish-project-dialog";
import { usePartWrite } from "./use-part-write";

interface FinishPartsBarProps {
  projectId: string;
  selected: PartData[];
  onCancel: () => void;
  onFinished: (offer: ProjectOffer | null) => void;
}

/** Takes the place of the list's header while parts are being picked to finish together. */
export function FinishPartsBar({ projectId, selected, onCancel, onFinished }: FinishPartsBarProps) {
  const dateId = useId();
  const barRef = useFocusOnOpen<HTMLFormElement>();
  const finishDate = useFinishDate(() => "");
  const { error, isPending, run } = usePartWrite();
  const problem = finishDate.problem ?? error;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selected.length === 0 || !finishDate.check()) return;
    run(
      () =>
        finishParts(projectId, {
          partIds: selected.map(({ id }) => id),
          finishDate: finishDate.toSave,
        }),
      ({ projectOffer }) => onFinished(projectOffer),
    );
  }

  return (
    <form
      ref={barRef}
      tabIndex={-1}
      aria-label="Finish parts together"
      onSubmit={handleSubmit}
      noValidate
      className="border-border bg-card focus-visible:ring-ring mb-3 flex flex-wrap items-center gap-3 rounded-lg border p-3 outline-none focus-visible:ring-2"
    >
      <span role="status" className="text-foreground text-sm font-medium">
        {selected.length} selected
      </span>
      <div className="flex flex-1 basis-full flex-wrap items-center gap-2 sm:basis-56">
        <label htmlFor={dateId} className="text-muted-foreground text-xs whitespace-nowrap">
          Finish date (optional)
        </label>
        <FinishDateBox
          id={dateId}
          finishDate={finishDate}
          disabled={isPending}
          className="w-40 shrink-0"
        />
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={selected.length === 0 || isPending}
          className="min-h-11 md:min-h-0"
        >
          <Check className="size-4" data-icon="inline-start" />
          {isPending
            ? "Saving..."
            : selected.length === 0
              ? "Mark finished"
              : `Mark ${selected.length} finished`}
        </Button>
      </div>
      {problem && (
        <p role="alert" className="text-destructive basis-full text-sm">
          {problem}
        </p>
      )}
      <p id={`${dateId}-hint`} className="text-muted-foreground basis-full text-xs">
        {finishDate.date
          ? "Every part you tick gets this date."
          : "No date. They will read “Finished · no date”."}
      </p>
    </form>
  );
}
