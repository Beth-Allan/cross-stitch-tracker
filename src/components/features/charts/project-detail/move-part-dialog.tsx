"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { movePart } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import { usePartWrite, type PartWrite } from "./use-part-write";

interface MovePartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  part: PartData;
  parts: PartData[];
}

interface Place {
  afterPartId: string | null;
  label: string;
  number: number;
}

/** Every place but the one the part is already in, each with the number the part would have there. */
function placesFor(part: PartData, parts: PartData[]): Place[] {
  const others = parts.filter((other) => other.id !== part.id);
  const current = parts.findIndex((other) => other.id === part.id);

  return [
    { afterPartId: null, label: "First", number: 1 },
    ...others.map((other, index) => ({
      afterPartId: other.id,
      label: `After ${other.name}`,
      number: index + 2,
    })),
  ].filter((_, index) => index !== current);
}

export function MovePartDialog({ open, onOpenChange, ...rest }: MovePartDialogProps) {
  const write = usePartWrite();
  const handleOpenChange = write.guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move {rest.part.name}</DialogTitle>
          <DialogDescription>Where should it go?</DialogDescription>
        </DialogHeader>
        <MovePartForm
          {...rest}
          write={write}
          onCancel={() => handleOpenChange(false)}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function MovePartForm({
  projectId,
  part,
  parts,
  write,
  onCancel,
  onSaved,
}: Pick<MovePartDialogProps, "projectId" | "part" | "parts"> & {
  write: PartWrite;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const id = useId();
  const [picked, setPicked] = useState<Place | null>(null);
  const { error, isPending, run } = write;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return;
    run(() => movePart(projectId, part.id, { afterPartId: picked.afterPartId }), onSaved);
  }

  return (
    <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
      <fieldset className="border-border max-h-[50vh] min-w-0 overflow-y-auto rounded-lg border">
        <legend className="sr-only">Where should it go?</legend>
        {placesFor(part, parts).map((place) => (
          <label
            key={place.afterPartId ?? "first"}
            className="border-border hover:bg-muted/50 has-checked:bg-muted flex min-h-11 cursor-pointer items-center gap-3 border-b px-3 py-2 last:border-b-0"
          >
            <input
              type="radio"
              name={`${id}-place`}
              checked={picked?.afterPartId === place.afterPartId}
              onChange={() => setPicked(place)}
              className="accent-primary size-4 shrink-0"
            />
            <span className="text-muted-foreground min-w-6 shrink-0 text-right font-mono text-xs font-bold">
              {place.number}
            </span>
            <span className="text-foreground min-w-0 text-sm break-words">{place.label}</span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
        <Button type="submit" disabled={!picked || isPending} className="min-h-11 md:min-h-0">
          {isPending ? "Moving..." : "Move"}
        </Button>
      </DialogFooter>
    </form>
  );
}
