"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addPart } from "@/lib/actions/part-actions";
import { nextPartName } from "@/lib/utils/part-names";
import { MAX_PART_NAME_LENGTH } from "@/lib/validations/part";
import { FormField } from "../form-primitives/form-field";
import { NO_SIZE_TEXT, sizeInputOf } from "./part-size";
import { usePartWrite } from "./use-part-write";

interface AddPartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  /** The last part's name, which the new one's carries on from. */
  lastName: string | undefined;
}

export function AddPartDialog({ open, onOpenChange, ...rest }: AddPartDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add part</DialogTitle>
        </DialogHeader>
        <AddPartForm {...rest} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AddPartForm({
  projectId,
  lastName,
  onClose,
}: Pick<AddPartDialogProps, "projectId" | "lastName"> & { onClose: () => void }) {
  const id = useId();
  const [name, setName] = useState(() => nextPartName(lastName));
  const [size, setSize] = useState(NO_SIZE_TEXT);
  const { error, isPending, run } = usePartWrite();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    run(() => addPart(projectId, { name, ...sizeInputOf(size) }), onClose);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField label="Name" htmlFor={`${id}-name`}>
        <Input
          id={`${id}-name`}
          value={name}
          maxLength={MAX_PART_NAME_LENGTH}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <FormField label="Size (optional)" hint="In stitches: width × height, or the count.">
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            value={size.width}
            onChange={(e) => setSize({ ...size, width: e.target.value })}
            placeholder="Width"
            aria-label="Width"
            className="flex-1"
          />
          <span className="text-muted-foreground shrink-0 text-sm">×</span>
          <Input
            type="number"
            min={0}
            value={size.height}
            onChange={(e) => setSize({ ...size, height: e.target.value })}
            placeholder="Height"
            aria-label="Height"
            className="flex-1"
          />
          <span className="text-muted-foreground shrink-0 text-xs">or</span>
          <Input
            type="number"
            min={0}
            value={size.count}
            onChange={(e) => setSize({ ...size, count: e.target.value })}
            placeholder="Count"
            aria-label="Stitch count"
            className="flex-1"
          />
        </div>
      </FormField>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isPending} className="min-h-11 md:min-h-0">
          {isPending ? "Adding..." : "Add part"}
        </Button>
      </DialogFooter>
    </form>
  );
}
