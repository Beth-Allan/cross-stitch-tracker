"use client";

import { useId } from "react";
import { Link2 } from "lucide-react";
import { FormField } from "@/components/features/charts/form-primitives/form-field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MAX_SHARED_NAME_LENGTH, type SharesWith } from "@/lib/validations/shared-projects";
import type { SharedProjectsToJoin } from "@/types/shared-projects";

const ALONE = "alone";
const NEW = "new";

const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

/** Tall enough to tap on a phone */
const ROW = "min-h-11 py-1.5 md:min-h-0";

interface SharesWithFieldProps {
  value: SharesWith;
  onChange: (value: SharesWith) => void;
  sharedProjects: SharedProjectsToJoin[];
  chartName: string;
  /** Why it cannot share, and what is wrong with the name for new ones */
  errors: { sharesWith?: string; name?: string };
}

/** Whether a chart being added shares supplies: on its own, with ones she has, or starting new ones. */
export function SharesWithField({
  value,
  onChange,
  sharedProjects,
  chartName,
  errors,
}: SharesWithFieldProps) {
  const id = useId();
  const nameId = `${id}-name`;
  const kitNoteId = `${id}-kit`;
  const joining =
    value?.kind === "existing" ? sharedProjects.find(({ id }) => id === value.id) : undefined;
  const hint =
    value === null
      ? "Every chart starts on its own. The list offers the shared projects you already have, and a way to start new ones."
      : joining &&
        `${possessive(chartName.trim() || "This chart")} Supplies tab will list every colour on ${possessive(joining.name)} list, none ticked yet. Tick the ones it uses.`;
  const picked = value?.kind === "existing" ? value.id : (value?.kind ?? ALONE);

  function handlePick(next: string | null) {
    if (next === null || next === picked) return;
    if (next === ALONE) onChange(null);
    else if (next === NEW) onChange({ kind: "new", name: "" });
    else onChange({ kind: "existing", id: next });
  }

  return (
    <div>
      <FormField
        label="Shares supplies with"
        icon={Link2}
        htmlFor={id}
        hint={hint}
        error={errors.sharesWith}
      >
        <Select
          value={picked}
          onValueChange={handlePick}
          items={[
            { value: ALONE, label: "On its own" },
            ...sharedProjects.map(({ id, name }) => ({ value: id, label: name })),
            { value: NEW, label: "New shared projects…" },
          ]}
        >
          <SelectTrigger
            id={id}
            className="border-border bg-background w-full px-3 data-[size=default]:h-9"
            aria-invalid={!!errors.sharesWith}
            aria-describedby={
              errors.sharesWith ? `${id}-error` : hint ? `${id}-hint ${kitNoteId}` : kitNoteId
            }
          >
            <SelectValue className="min-w-0 truncate" />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectGroup>
              <SelectItem value={ALONE} className={ROW}>
                On its own
              </SelectItem>
              {sharedProjects.map(({ id, name, holds }) => (
                <SelectItem key={id} value={id} className={ROW}>
                  <span className="whitespace-normal">
                    {name} <span className="text-muted-foreground text-xs">· {holds}</span>
                  </span>
                </SelectItem>
              ))}
              <SelectItem value={NEW} className={ROW}>
                New shared projects…
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </FormField>

      {value?.kind === "new" && (
        <div className="animate-slide-in mt-3">
          <FormField
            label="Name for them together"
            htmlFor={nameId}
            hint={`You type the name. Nothing is shared yet: Create saves ${chartName.trim() || "this chart"} and starts ${value.name.trim() || "the shared projects"} with it as the first project. The others pick this name when you add them, and the colours are added once, on the shared page.`}
            error={errors.name}
          >
            <Input
              id={nameId}
              value={value.name}
              onChange={(e) => onChange({ kind: "new", name: e.target.value })}
              maxLength={MAX_SHARED_NAME_LENGTH}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? `${nameId}-error` : `${nameId}-hint`}
            />
          </FormField>
        </div>
      )}

      {!errors.sharesWith && (
        <p id={kitNoteId} className="text-muted-foreground/70 mt-1 text-xs">
          A kit cannot share: it comes with its own supplies.
        </p>
      )}
    </div>
  );
}
