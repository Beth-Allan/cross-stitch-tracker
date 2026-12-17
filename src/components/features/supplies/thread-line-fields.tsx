"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/features/charts/form-primitives/form-field";
import { optionFrom } from "@/lib/utils/select-option";
import {
  SKEIN_LENGTH_UNITS,
  skeinLengthForDisplay,
  type SkeinLengthUnit,
} from "@/lib/utils/skein-length";
import { StrandStructure } from "@/generated/prisma/enums";
import type { BrandFormLine } from "@/types/supply";

type StrandChoice = "" | StrandStructure;
const STRAND_CHOICES: StrandChoice[] = ["", ...Object.values(StrandStructure)];

const STRAND_LABELS: Record<StrandChoice, string> = {
  "": "Not known",
  SIX_STRAND: "Six strands, split",
  USED_WHOLE: "Used whole",
};

const UNIT_LABELS: Record<SkeinLengthUnit, string> = { m: "metres", yd: "yards" };

/** A line as the form holds it: the text in each box, sent to the server as typed. */
export interface ThreadLineDraft {
  /** React's key: a saved line's id, or a made-up one for a line not yet saved. */
  key: string;
  id?: string;
  name: string;
  skeinLength: string;
  skeinLengthUnit: SkeinLengthUnit;
  strandStructure: StrandChoice;
  cutLengthInches: string;
}

export function draftFromLine(line: BrandFormLine): ThreadLineDraft {
  const length = skeinLengthForDisplay(line.skeinLengthMm);
  return {
    key: line.id,
    id: line.id,
    name: line.name,
    skeinLength: length.value,
    skeinLengthUnit: length.unit,
    strandStructure: line.strandStructure ?? "",
    cutLengthInches: line.cutLengthInches === null ? "" : String(line.cutLengthInches),
  };
}

/**
 * A new line: every box blank, so every field is unknown until Beth fills it (Q-009). A Kreinik
 * line is the exception she has given: every Kreinik line is used whole (THR-013) and cut to about
 * 15 inches (THR-016), so those two start filled in and stay hers to change.
 */
export function blankDraft(key: string, brandName: string): ThreadLineDraft {
  const kreinik = brandName.trim().toLocaleLowerCase() === "kreinik";
  return {
    key,
    name: "",
    skeinLength: "",
    skeinLengthUnit: "m",
    strandStructure: kreinik ? "USED_WHOLE" : "",
    cutLengthInches: kreinik ? "15" : "",
  };
}

/** What the server is sent: the boxes as typed, without React's key. */
export function lineForServer({ key: _key, ...line }: ThreadLineDraft) {
  return line;
}

const SELECT_CLASS =
  "border-input bg-background ring-offset-background focus-visible:ring-ring rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none";

interface ThreadLineFieldsProps {
  lines: ThreadLineDraft[];
  onChange: (key: string, patch: Partial<ThreadLineDraft>) => void;
  onAdd: () => void;
}

/**
 * A thread brand's lines on the brand form: each line's name, skein length in metres or
 * yards, strand structure and cut. Any box left blank leaves that field unknown, and the line's
 * skein counts read Unknown until it is filled in (THR-011).
 */
export function ThreadLineFields({ lines, onChange, onAdd }: ThreadLineFieldsProps) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-foreground text-sm font-medium">Thread lines</legend>
      <p className="text-muted-foreground text-xs">
        Leave anything you don&apos;t know blank: skein counts for that line show as Unknown until
        it&apos;s filled in.
      </p>
      {lines.map((line) => {
        const prefix = `line-${line.key}`;
        return (
          <div key={line.key} className="border-border space-y-3 rounded-md border p-3">
            <FormField label="Line name" htmlFor={`${prefix}-name`}>
              <Input
                id={`${prefix}-name`}
                value={line.name}
                onChange={(e) => onChange(line.key, { name: e.target.value })}
                placeholder="No name: shown as the brand alone"
              />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Skein length" htmlFor={`${prefix}-length`}>
                <div className="flex gap-2">
                  <Input
                    id={`${prefix}-length`}
                    inputMode="decimal"
                    value={line.skeinLength}
                    onChange={(e) => onChange(line.key, { skeinLength: e.target.value })}
                    className="min-w-0"
                  />
                  <select
                    aria-label="Length unit"
                    value={line.skeinLengthUnit}
                    onChange={(e) => {
                      const unit = optionFrom(SKEIN_LENGTH_UNITS, e.target.value);
                      if (unit) onChange(line.key, { skeinLengthUnit: unit });
                    }}
                    className={SELECT_CLASS}
                  >
                    {SKEIN_LENGTH_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {UNIT_LABELS[unit]}
                      </option>
                    ))}
                  </select>
                </div>
              </FormField>
              <FormField label="Cut (inches)" htmlFor={`${prefix}-cut`}>
                <Input
                  id={`${prefix}-cut`}
                  inputMode="numeric"
                  value={line.cutLengthInches}
                  onChange={(e) => onChange(line.key, { cutLengthInches: e.target.value })}
                />
              </FormField>
            </div>
            <FormField label="Strands" htmlFor={`${prefix}-strands`}>
              <select
                id={`${prefix}-strands`}
                value={line.strandStructure}
                onChange={(e) => {
                  const choice = optionFrom(STRAND_CHOICES, e.target.value);
                  if (choice !== undefined) onChange(line.key, { strandStructure: choice });
                }}
                className={`${SELECT_CLASS} w-full`}
              >
                {STRAND_CHOICES.map((choice) => (
                  <option key={choice} value={choice}>
                    {STRAND_LABELS[choice]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" onClick={onAdd}>
        <Plus className="size-4" aria-hidden="true" />
        Add a line
      </Button>
    </fieldset>
  );
}
