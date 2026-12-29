"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { countText, dropsStitches, type PartColours, type ProjectColour } from "./part-colours";
import { PartColoursDialog } from "./part-colours-dialog";

interface EditColoursFieldProps {
  projectId: string;
  partName: string;
  colours: ProjectColour[];
  before: PartData | null;
  picked: PartColours;
  onChange: (picked: PartColours) => void;
  disabled: boolean;
}

/** The Colours line of Edit. Nothing in it is saved until the form is. */
export function EditColoursField({
  projectId,
  partName,
  colours,
  before,
  picked,
  onChange,
  disabled,
}: EditColoursFieldProps) {
  const [choosing, setChoosing] = useState(false);
  const [startIds, setStartIds] = useState(picked.ids);
  const hasColours = colours.length > 0;

  function openBox(ids: readonly string[]) {
    setStartIds(ids);
    setChoosing(true);
  }
  function copyTicks(ids: readonly string[]) {
    if (dropsStitches(picked, ids)) openBox(ids);
    else onChange({ ...picked, ids });
  }

  return (
    <FormField
      label="Colours"
      hint={
        !hasColours
          ? "No colours on the project yet"
          : picked.ids.length === 0
            ? "None chosen yet. Leave this until you have the key if you like."
            : countText(picked.ids, colours)
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {hasColours && before && (
          <Button
            type="button"
            variant="outline"
            onClick={() => copyTicks(before.colourIds)}
            disabled={disabled}
            className="min-h-11 max-w-full md:min-h-0"
          >
            <span className="truncate">Same as {before.name}</span>
          </Button>
        )}
        {hasColours && (
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange({ ...picked, ids: colours.map(({ id }) => id) })}
            disabled={disabled}
            className="min-h-11 md:min-h-0"
          >
            All colours
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={() => openBox(picked.ids)}
          disabled={disabled}
          className="min-h-11 md:min-h-0"
        >
          Choose
        </Button>
      </div>
      <PartColoursDialog
        open={choosing}
        onOpenChange={setChoosing}
        projectId={projectId}
        partName={partName}
        colours={colours}
        before={before}
        picked={{ ...picked, ids: startIds }}
        onDone={async (now) => {
          onChange(now);
          return { success: true };
        }}
      />
    </FormField>
  );
}

export type NewPartColours = "same" | "all" | "later";

interface NewPartColoursFieldProps {
  /** The part "Same as" copies, or null when the last part has no colours to copy */
  before: PartData | null;
  picked: NewPartColours;
  onPick: (choice: NewPartColours) => void;
  disabled: boolean;
}

/** The Colours line of "Add part". */
export function NewPartColoursField({
  before,
  picked,
  onPick,
  disabled,
}: NewPartColoursFieldProps) {
  const id = useId();
  const choices: { value: NewPartColours; label: string }[] = [
    ...(before ? [{ value: "same" as const, label: `Same as ${before.name}` }] : []),
    { value: "all", label: "All the project's colours" },
    { value: "later", label: "I'll choose later" },
  ];

  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="text-muted-foreground mb-1.5 text-xs leading-none font-medium tracking-wider uppercase">
        Colours
      </legend>
      {choices.map(({ value, label }) => (
        <label
          key={value}
          className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm md:min-h-8"
        >
          <input
            type="radio"
            name={`${id}-colours`}
            checked={picked === value}
            onChange={() => onPick(value)}
            className="accent-primary size-4 shrink-0"
          />
          <span className="min-w-0 break-words">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
