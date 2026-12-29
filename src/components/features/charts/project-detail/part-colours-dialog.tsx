"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import { partStitchesSchema } from "@/lib/validations/part";
import type { PartData } from "@/types/chart";
import { ColorSwatch } from "../../supplies/color-swatch";
import { AddColourField } from "./add-colour-field";
import type { PartColours, ProjectColour } from "./part-colours";
import { usePartWrite, type PartWrite, type WriteResult } from "./use-part-write";

interface PartColoursDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  partName: string;
  colours: ProjectColour[];
  /** The part "Same as" copies, or null when there is none to copy */
  before: PartData | null;
  /** What is ticked and counted when the box opens */
  picked: PartColours;
  /** Told all that is ticked and counted on Done. A refusal keeps the box open with it. */
  onDone: (picked: PartColours) => Promise<WriteResult>;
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
  partName,
  colours,
  before,
  picked,
  onDone,
  write,
  adding,
  onCancel,
  onSaved,
}: Omit<PartColoursDialogProps, "open" | "onOpenChange"> & {
  write: PartWrite;
  /** A colour on its way to the project's list. The ticks wait for it, as they do for a save. */
  adding: PartWrite;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set(picked.ids));
  const [stitchText, setStitchText] = useState<Readonly<Record<string, string>>>(() =>
    Object.fromEntries(Object.entries(picked.stitches).map(([id, count]) => [id, String(count)])),
  );
  const listRef = useRef<HTMLUListElement>(null);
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

  /** What the save would refuse, in its own words: not a form, so nothing else would hold it here. */
  function refusal(): string | null {
    const misread = [...(listRef.current?.querySelectorAll("input") ?? [])].some(
      (input) => input.validity.badInput,
    );
    if (misread) return "Stitches must be a whole number.";
    for (const { id, code } of colours) {
      if (!ticked.has(id) || !stitchText[id]) continue;
      const { error } = partStitchesSchema.safeParse(Number(stitchText[id]));
      if (error) return `${code}: ${firstValidationMessage(error)}`;
    }
    return null;
  }

  async function saveColours(): Promise<WriteResult> {
    const refused = refusal();
    if (refused) return { success: false, error: refused };

    const stitches = Object.fromEntries(
      Object.entries(stitchText)
        .map(([id, text]) => [id, Number(text)] as const)
        .filter(([, count]) => count > 0),
    );
    return onDone({ ids: [...ticked], stitches });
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
          <ul ref={listRef} className="divide-border max-h-[45dvh] divide-y overflow-y-auto">
            {colours.map(({ id, code, name, brand, hexColor, takesStitches }) => (
              <li key={id} className="flex items-center gap-2.5">
                <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-1.5">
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
                {takesStitches && ticked.has(id) && (
                  <Input
                    type="number"
                    min={0}
                    value={stitchText[id] ?? ""}
                    onChange={(e) => setStitchText({ ...stitchText, [id]: e.target.value })}
                    placeholder="stitches"
                    aria-label={`Stitches of ${code} in ${partName}`}
                    disabled={isPending}
                    className="mr-1 w-24 shrink-0 text-right font-mono tabular-nums"
                  />
                )}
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
      {colours.some(({ takesStitches }) => takesStitches) && (
        <p className="text-muted-foreground text-xs">
          Type the stitches where the pattern gives them for this part. Leave a box empty where it
          doesn&apos;t.
        </p>
      )}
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
          onClick={() => run(saveColours, onSaved)}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          {isSaving ? "Saving..." : "Done"}
        </Button>
      </DialogFooter>
    </div>
  );
}
