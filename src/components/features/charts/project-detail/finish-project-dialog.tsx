"use client";

import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { finishProject } from "@/lib/actions/part-actions";
import { FormField } from "../form-primitives/form-field";
import { FinishDateBox, useFinishDate } from "./finish-date-box";
import { usePartWrite, type PartWrite } from "./use-part-write";

/** What the server answers when the last part she expects is finished. */
export interface ProjectOffer {
  /** The latest of the parts' dates; when none has one, the project's own, or null. */
  finishDate: string | null;
}

interface FinishProjectDialogProps {
  projectId: string;
  projectName: string;
  /** Null while there is nothing to offer, which keeps the box closed. */
  offer: ProjectOffer | null;
  onClose: () => void;
  onFinished: () => void;
}

/** Offers to finish the project after its last part. Nothing about it changes unless she says yes. */
export function FinishProjectDialog({
  projectId,
  projectName,
  offer,
  onClose,
  onFinished,
}: FinishProjectDialogProps) {
  const write = usePartWrite();
  const notNow = useRef<HTMLButtonElement>(null);
  const handleOpenChange = write.guardClose((open) => {
    if (!open) onClose();
  });

  return (
    <Dialog open={offer !== null} onOpenChange={handleOpenChange}>
      {/* An empty date box shows today in Safari while it has the focus, so it must not start there */}
      <DialogContent initialFocus={notNow}>
        <DialogHeader>
          <DialogTitle>Every part is finished</DialogTitle>
          <DialogDescription>Mark {projectName} finished too?</DialogDescription>
        </DialogHeader>
        <FinishProjectForm
          projectId={projectId}
          startDate={offer?.finishDate ?? ""}
          write={write}
          notNow={notNow}
          onCancel={() => handleOpenChange(false)}
          onSaved={() => {
            onClose();
            onFinished();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

interface FinishProjectFormProps {
  projectId: string;
  startDate: string;
  write: PartWrite;
  notNow: React.RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onSaved: () => void;
}

function FinishProjectForm({
  projectId,
  startDate,
  write: { error, isPending, run },
  notNow,
  onCancel,
  onSaved,
}: FinishProjectFormProps) {
  const dateId = useId();
  const finishDate = useFinishDate(() => startDate);
  const problem = finishDate.problem ?? error;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!finishDate.check()) return;
    run(() => finishProject(projectId, { finishDate: finishDate.toSave }), onSaved);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <FormField
        label="Finish date (optional)"
        htmlFor={dateId}
        hint={
          finishDate.date
            ? "Clear it if you don't remember the day."
            : "No date. You can add one later from the project's edit page."
        }
      >
        <FinishDateBox id={dateId} finishDate={finishDate} disabled={isPending} />
      </FormField>
      {problem && (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <DialogFooter>
        <Button
          ref={notNow}
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Not now
        </Button>
        <Button type="submit" disabled={isPending} className="min-h-11 md:min-h-0">
          {isPending ? "Saving..." : "Mark project finished"}
        </Button>
      </DialogFooter>
    </form>
  );
}
