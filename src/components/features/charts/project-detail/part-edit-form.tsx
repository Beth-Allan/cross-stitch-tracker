"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePart } from "@/lib/actions/part-actions";
import { MAX_PART_NAME_LENGTH } from "@/lib/validations/part";
import type { ChartFileData, PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { colourChange, coloursOf, partBefore, type ProjectColour } from "./part-colours";
import { EditColoursField } from "./part-colours-field";
import { EditPartFilesField } from "./part-files-field";
import { PictureField, type SavedPictureData } from "./part-picture";
import { nameAndSizeChange, sizeInputOf, sizeTextOf, type NameAndSize } from "./part-size";
import { usePartFiles } from "./use-part-files";
import { usePictureChoice } from "./use-part-picture";
import { usePartWrite } from "./use-part-write";
import { filesOfPart } from "./working-copies";

export type PartField = "name" | "width" | "count";

interface PartEditFormProps {
  projectId: string;
  chartId: string;
  part: PartData;
  parts: PartData[];
  chartFiles: ChartFileData[];
  colours: ProjectColour[];
  /** Null when the part has none */
  savedPicture: SavedPictureData | null;
  /** The box the cursor starts in: the one the link she tapped was about. */
  startIn: PartField;
  onClose: () => void;
  onRemove: () => void;
}

export function PartEditForm({
  projectId,
  chartId,
  part,
  parts,
  chartFiles,
  colours,
  savedPicture,
  startIn,
  onClose,
  onRemove,
}: PartEditFormProps) {
  const id = useId();
  // What she started from, so what another tab saves meanwhile is not taken for a change of hers
  const [startedWith] = useState(part);
  const [startedColours] = useState(() => coloursOf(part));
  const sentBefore = useRef<Partial<NameAndSize>>({});
  const [name, setName] = useState(part.name);
  const [size, setSize] = useState(() => sizeTextOf(part));
  const [picked, setPicked] = useState(startedColours);
  const files = usePartFiles(chartId, filesOfPart(chartFiles, part.id));
  const picture = usePictureChoice(part.id);
  const formRef = useRef<HTMLFormElement>(null);
  const write = usePartWrite();
  const { error, isPending } = write;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const typed = { name, ...sizeInputOf(size) };
    void files.save({
      part: typed,
      partName: part.name,
      formRef,
      picture,
      write,
      action: (changes) => {
        const nameAndSize = nameAndSizeChange(startedWith, typed, sentBefore.current);
        sentBefore.current = nameAndSize;
        return updatePart(projectId, part.id, {
          ...nameAndSize,
          ...changes,
          ...colourChange(startedColours, picked),
        });
      },
      onDone: onClose,
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField label="Name" htmlFor={`${id}-name`}>
            <Input
              id={`${id}-name`}
              value={name}
              maxLength={MAX_PART_NAME_LENGTH}
              onChange={(e) => setName(e.target.value)}
              autoFocus={startIn === "name"}
            />
          </FormField>
        </div>
        <FormField label="Size (stitches)">
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              value={size.width}
              onChange={(e) => setSize({ ...size, width: e.target.value })}
              placeholder="Width"
              aria-label="Width"
              autoFocus={startIn === "width"}
              className="flex-1"
            />
            <span className="text-muted-foreground shrink-0 px-1 text-sm">×</span>
            <Input
              type="number"
              min={0}
              value={size.height}
              onChange={(e) => setSize({ ...size, height: e.target.value })}
              placeholder="Height"
              aria-label="Height"
              className="flex-1"
            />
          </div>
        </FormField>
        <FormField
          label="Stitch count"
          htmlFor={`${id}-count`}
          hint="Leave empty to work it out from width × height. Add the exact count any time, even after it's finished."
        >
          <Input
            id={`${id}-count`}
            type="number"
            min={0}
            value={size.count}
            onChange={(e) => setSize({ ...size, count: e.target.value })}
            aria-describedby={`${id}-count-hint`}
            autoFocus={startIn === "count"}
          />
        </FormField>
        <div className="min-w-0 sm:col-span-2">
          <EditPartFilesField
            files={files}
            disabled={isPending}
            part={part}
            parts={parts}
            chartFiles={chartFiles}
          />
        </div>
        <PictureField
          choice={picture}
          disabled={isPending}
          label="Picture (optional)"
          addLabel="Add picture"
          pickerLabel="Choose a picture"
          saved={savedPicture ? { picture: savedPicture, name: part.name } : undefined}
        />
        <div className="min-w-0 sm:col-span-2">
          <EditColoursField
            projectId={projectId}
            partName={part.name}
            colours={colours}
            before={partBefore(parts, part.id)}
            picked={picked}
            onChange={setPicked}
            disabled={isPending}
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-destructive mt-3 text-sm wrap-anywhere">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={isPending} className="min-h-11 md:min-h-0">
          {isPending ? "Saving..." : "Save"}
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
        <RemovePartButton onClick={onRemove} />
      </div>
    </form>
  );
}

export function RemovePartButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-destructive focus-visible:ring-ring ml-auto min-h-11 rounded-md px-1 text-xs outline-none hover:underline focus-visible:ring-2 md:min-h-8"
    >
      Remove part
    </button>
  );
}
