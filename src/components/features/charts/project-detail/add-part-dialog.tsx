"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addPart } from "@/lib/actions/part-actions";
import { nextPartName } from "@/lib/utils/part-names";
import { MAX_PART_NAME_LENGTH } from "@/lib/validations/part";
import type { PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { toCopy, type ProjectColour } from "./part-colours";
import { NewPartColoursField, type NewPartColours } from "./part-colours-field";
import { NewPartFilesField } from "./part-files-field";
import { NO_SIZE_TEXT, sizeInputOf } from "./part-size";
import { usePartFiles } from "./use-part-files";
import { usePartWrite, type PartWrite } from "./use-part-write";

interface AddPartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  chartId: string;
  /** The last part, whose name the new one's carries on from. */
  lastPart: PartData;
  colours: ProjectColour[];
  /** Which part this will be, "Part 4 of 12", while more are expected. */
  place?: string;
}

export function AddPartDialog({ open, onOpenChange, place, ...rest }: AddPartDialogProps) {
  const write = usePartWrite();
  const handleOpenChange = write.guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add part</DialogTitle>
          {place && <DialogDescription>{place}</DialogDescription>}
        </DialogHeader>
        <AddPartForm
          {...rest}
          write={write}
          onCancel={() => handleOpenChange(false)}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function AddPartForm({
  projectId,
  chartId,
  lastPart,
  colours,
  write,
  onCancel,
  onSaved,
}: Pick<AddPartDialogProps, "projectId" | "chartId" | "lastPart" | "colours"> & {
  write: PartWrite;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(() => nextPartName(lastPart.name));
  const [size, setSize] = useState(NO_SIZE_TEXT);
  const before = toCopy(lastPart);
  const [picked, setPicked] = useState<NewPartColours>(before ? "same" : "later");
  const files = usePartFiles(chartId);
  const formRef = useRef<HTMLFormElement>(null);
  const { error, isPending } = write;

  const colourIds = {
    same: before?.colourIds ?? [],
    all: colours.map(({ id }) => id),
    later: [],
  }[picked];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const part = { name, ...sizeInputOf(size) };
    void files.save({
      part,
      partName: name,
      formRef,
      write,
      action: ({ fileIds }) =>
        addPart(projectId, {
          ...part,
          ...(fileIds && { fileIds }),
          ...(colourIds.length > 0 && { colourIds }),
        }),
      onDone: onSaved,
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="min-w-0 space-y-4">
      <FormField label="Name" htmlFor={`${id}-name`}>
        <Input
          id={`${id}-name`}
          value={name}
          maxLength={MAX_PART_NAME_LENGTH}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <NewPartFilesField files={files} disabled={isPending} />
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
      {colours.length > 0 && (
        <NewPartColoursField
          before={before}
          picked={picked}
          onPick={setPicked}
          disabled={isPending}
        />
      )}
      {error && (
        <p role="alert" className="text-destructive text-sm wrap-anywhere">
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
        <Button type="submit" disabled={isPending} className="min-h-11 md:min-h-0">
          {isPending ? "Adding..." : "Add part"}
        </Button>
      </DialogFooter>
    </form>
  );
}
