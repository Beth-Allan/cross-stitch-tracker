"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePart } from "@/lib/actions/part-actions";
import { MAX_PART_NAME_LENGTH } from "@/lib/validations/part";
import type { PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { sizeInputOf, sizeTextOf } from "./part-size";
import { usePartWrite } from "./use-part-write";

export type PartField = "name" | "width" | "count";

interface PartEditFormProps {
  projectId: string;
  part: PartData;
  /** The box the cursor starts in: the one the link she tapped was about. */
  startIn: PartField;
  onClose: () => void;
  onRemove: () => void;
}

export function PartEditForm({ projectId, part, startIn, onClose, onRemove }: PartEditFormProps) {
  const id = useId();
  const [name, setName] = useState(part.name);
  const [size, setSize] = useState(() => sizeTextOf(part));
  const { error, isPending, run } = usePartWrite();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    run(() => updatePart(projectId, part.id, { name, ...sizeInputOf(size) }), onClose);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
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
      </div>
      {error && (
        <p role="alert" className="text-destructive mt-3 text-sm">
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
