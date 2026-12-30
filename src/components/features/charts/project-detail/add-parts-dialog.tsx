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
import { cn } from "@/lib/utils";
import { addParts } from "@/lib/actions/part-actions";
import {
  MONTHS,
  NAME_PATTERNS,
  patternName,
  type Month,
  type NamePattern,
} from "@/lib/utils/part-names";
import { optionFrom } from "@/lib/utils/select-option";
import { MAX_PART_NAME_LENGTH, MAX_PARTS_PER_ADD, TOO_MANY_PARTS } from "@/lib/validations/part";
import { FormField } from "../form-primitives/form-field";
import { usePartWrite, type PartWrite } from "./use-part-write";

interface AddPartsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  partsExpected: number | null;
  onAdded: (count: number) => void;
}

export function AddPartsDialog({ open, onOpenChange, ...rest }: AddPartsDialogProps) {
  const write = usePartWrite();
  const handleOpenChange = write.guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add parts</DialogTitle>
        </DialogHeader>
        <AddPartsForm
          {...rest}
          write={write}
          onCancel={() => handleOpenChange(false)}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function AddPartsForm({
  projectId,
  partsExpected,
  onAdded,
  write,
  onCancel,
  onSaved,
}: Pick<AddPartsDialogProps, "projectId" | "partsExpected" | "onAdded"> & {
  write: PartWrite;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const id = useId();
  const [howMany, setHowMany] = useState(() =>
    String(Math.min(partsExpected ?? 12, MAX_PARTS_PER_ADD)),
  );
  const [pattern, setPattern] = useState<NamePattern>("Months");
  const [startMonth, setStartMonth] = useState<Month>("January");
  // Only the names she changed, by position, so a new number or pattern refills the rest
  const [typed, setTyped] = useState<Record<number, string>>({});
  const { error, isPending, run } = write;

  const wanted = Number(howMany);
  const tooMany = wanted > MAX_PARTS_PER_ADD;
  const count = Number.isInteger(wanted) && wanted > 0 && !tooMany ? wanted : 0;
  const names = Array.from(
    { length: count },
    (_, index) => typed[index] ?? patternName(pattern, index, startMonth),
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (count === 0) return;
    run(
      () => addParts(projectId, { names }),
      () => {
        onAdded(count);
        onSaved();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField
        label="How many"
        htmlFor={`${id}-count`}
        error={tooMany ? TOO_MANY_PARTS : undefined}
      >
        <Input
          id={`${id}-count`}
          type="number"
          min={1}
          value={howMany}
          onChange={(e) => setHowMany(e.target.value)}
          aria-describedby={tooMany ? `${id}-count-error` : undefined}
          className="w-24 font-mono tabular-nums"
        />
      </FormField>

      <FormField label="Name them">
        <div className="flex gap-2">
          {NAME_PATTERNS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === pattern}
              onClick={() => setPattern(option)}
              className={cn(
                "focus-visible:ring-ring min-h-11 flex-1 rounded px-2 py-1 text-sm font-medium outline-none focus-visible:ring-2 md:min-h-9",
                option === pattern
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground",
              )}
            >
              {option}
            </button>
          ))}
        </div>
        {pattern === "Months" && (
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor={`${id}-start`} className="text-muted-foreground text-sm">
              Starting with
            </label>
            <select
              id={`${id}-start`}
              value={startMonth}
              onChange={(e) => setStartMonth(optionFrom(MONTHS, e.target.value) ?? startMonth)}
              className="border-border bg-background text-foreground focus-visible:ring-ring h-11 rounded-lg border px-2 text-base outline-none focus-visible:ring-2 md:h-8 md:text-sm"
            >
              {MONTHS.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </div>
        )}
      </FormField>

      {count > 0 && (
        <FormField label="Names" hint="Change any name here. Sizes, files and pictures come after.">
          <div className="grid gap-2 sm:grid-cols-2">
            {names.map((name, index) => (
              <div key={index} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="text-muted-foreground w-5 shrink-0 text-right font-mono text-xs tabular-nums"
                >
                  {index + 1}
                </span>
                <Input
                  value={name}
                  maxLength={MAX_PART_NAME_LENGTH}
                  onChange={(e) => setTyped({ ...typed, [index]: e.target.value })}
                  aria-label={`Name of part ${index + 1}`}
                />
              </div>
            ))}
          </div>
        </FormField>
      )}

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
        <Button type="submit" disabled={isPending || count === 0} className="min-h-11 md:min-h-0">
          {isPending ? "Adding..." : addLabel(count)}
        </Button>
      </DialogFooter>
    </form>
  );
}

function addLabel(count: number): string {
  if (count === 0) return "Add parts";
  return count === 1 ? "Add 1 part" : `Add ${count} parts`;
}
