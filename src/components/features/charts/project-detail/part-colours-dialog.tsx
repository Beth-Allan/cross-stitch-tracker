"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PartData } from "@/types/chart";
import { ColorSwatch } from "../../supplies/color-swatch";
import { AddColourField } from "./add-colour-field";
import type { ProjectColour } from "./part-colours";
import { usePartWrite, type PartWrite, type WriteResult } from "./use-part-write";

interface PartColoursDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  partName: string;
  colours: ProjectColour[];
  /** The part "Same as" copies, or null when there is none to copy */
  before: PartData | null;
  /** What is ticked when the box opens */
  tickedIds: readonly string[];
  /** Told every ticked colour on Done. A refusal keeps the box open with her ticks. */
  onDone: (tickedIds: string[]) => Promise<WriteResult>;
}

export function PartColoursDialog({ open, onOpenChange, ...rest }: PartColoursDialogProps) {
  const write = usePartWrite();
  const adding = usePartWrite();
  const handleOpenChange = write.guardClose(adding.guardClose(onOpenChange));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{rest.partName}&apos;s colours</DialogTitle>
          <DialogDescription>Tick the project&apos;s colours this part uses.</DialogDescription>
        </DialogHeader>
        <ColourTicks
          {...rest}
          write={write}
          adding={adding}
          onCancel={() => handleOpenChange(false)}
          onSaved={() => adding.guardClose(onOpenChange)(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Not a form: Edit opens this box from inside its own, and a submit here would save that one. */
function ColourTicks({
  projectId,
  colours,
  before,
  tickedIds,
  onDone,
  write,
  adding,
  onCancel,
  onSaved,
}: Omit<PartColoursDialogProps, "open" | "onOpenChange" | "partName"> & {
  write: PartWrite;
  /** A colour on its way to the project's list. The ticks wait for it, as they do for a save. */
  adding: PartWrite;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set(tickedIds));
  const { error, isPending: isSaving, run } = write;
  const isPending = isSaving || adding.isPending;
  const tickedCount = colours.filter(({ id }) => ticked.has(id)).length;

  function toggle(id: string) {
    setTicked((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  return (
    <div className="min-w-0 space-y-4">
      {colours.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {before && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTicked(new Set(before.colourIds))}
                disabled={isPending}
                className="min-h-11 max-w-full md:min-h-0"
              >
                <span className="truncate">Same as {before.name}</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTicked(new Set(colours.map(({ id }) => id)))}
              disabled={isPending}
              className="min-h-11 md:min-h-0"
            >
              All colours
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTicked(new Set())}
              disabled={isPending}
              className="min-h-11 md:min-h-0"
            >
              None
            </Button>
          </div>
          <ul className="divide-border max-h-[45dvh] divide-y overflow-y-auto">
            {colours.map(({ id, code, name, brand, hexColor }) => (
              <li key={id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 py-1.5">
                  <input
                    type="checkbox"
                    checked={ticked.has(id)}
                    onChange={() => toggle(id)}
                    disabled={isPending}
                    className="border-border accent-primary size-4 shrink-0 rounded"
                  />
                  <ColorSwatch hexColor={hexColor} size="sm" />
                  <span className="font-mono text-xs font-semibold whitespace-nowrap">{code}</span>
                  <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                    {brand ? `${name} · ${brand}` : name}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-muted-foreground text-sm">No colours on the project yet</p>
      )}
      <AddColourField
        projectId={projectId}
        colours={colours}
        write={adding}
        onTick={(id) => setTicked((now) => new Set(now).add(id))}
        disabled={isSaving}
      />
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <DialogFooter className="bg-muted sticky -bottom-4 z-20 flex-row items-center">
        <span className="text-muted-foreground mr-auto text-xs tabular-nums">
          {tickedCount} of {colours.length} ticked
        </span>
        <Button
          variant="ghost"
          onClick={onCancel}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
        <Button
          onClick={() => run(() => onDone([...ticked]), onSaved)}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          {isSaving ? "Saving..." : "Done"}
        </Button>
      </DialogFooter>
    </div>
  );
}
