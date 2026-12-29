"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { MAX_FILES_PER_SAVE, TOO_MANY_FILES } from "@/lib/validations/part";
import type { ChartFileData, PartData } from "@/types/chart";
import { useFilePicker } from "./use-file-picker";
import { usePartWrite, type PartWrite } from "./use-part-write";
import { usePatternFiles } from "./use-pattern-files";
import { filesOfPart } from "./working-copies";

interface AddPatternFilesProps {
  projectId: string;
  chartId: string;
  parts: PartData[];
  /** Every file on the chart, to say which parts have some already. */
  chartFiles: ChartFileData[];
}

/** Hands on what she picked, unless one save could not take it all. */
const withinLimit = (already: number, onPick: (files: File[]) => void) => (files: File[]) => {
  if (files.length === 0) return;
  if (already + files.length > MAX_FILES_PER_SAVE) toast.error(TOO_MANY_FILES);
  else onPick(files);
};

/** The button that takes every file she has, and the box where she says which part each is for. */
export function AddPatternFiles(props: AddPatternFilesProps) {
  const [added, setAdded] = useState<File[]>([]);
  const [open, setOpen] = useState(false);
  const write = usePartWrite();
  const handleOpenChange = write.guardClose(setOpen);
  const picker = useFilePicker(
    "Upload pattern files",
    withinLimit(0, (files) => {
      setAdded(files);
      setOpen(true);
    }),
  );

  return (
    <>
      <Button variant="outline" size="sm" onClick={picker.open} className="min-h-11 md:min-h-0">
        Add pattern files
      </Button>
      {picker.input}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add pattern files</DialogTitle>
            <DialogDescription>
              Pick each part&apos;s file from the ones you just added.
            </DialogDescription>
          </DialogHeader>
          <PatternFilesForm
            {...props}
            added={added}
            write={write}
            onCancel={() => handleOpenChange(false)}
            onSaved={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function PatternFilesForm({
  projectId,
  chartId,
  parts,
  chartFiles,
  added,
  write,
  onCancel,
  onSaved,
}: AddPatternFilesProps & {
  added: File[];
  write: PartWrite;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { files, picks, choose, addMore, save } = usePatternFiles(chartId, parts, added);
  const picker = useFilePicker("Upload more pattern files", withinLimit(files.length, addMore));
  const formRef = useRef<HTMLFormElement>(null);
  const { error, isPending } = write;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void save({ projectId, formRef, write, onDone: onSaved });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="min-w-0 space-y-3">
      <button
        type="button"
        onClick={picker.open}
        disabled={isPending}
        className="border-border text-muted-foreground focus-visible:ring-ring flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm outline-none focus-visible:ring-2 disabled:opacity-50 md:min-h-0"
      >
        <Plus className="size-4" aria-hidden="true" />
        Add more files
      </button>
      {picker.input}

      <ul className="divide-border divide-y">
        {picks.map(({ part, file }) => (
          <PartFilePicker
            key={part.id}
            part={part}
            fileCount={filesOfPart(chartFiles, part.id).length}
            files={files}
            picked={file}
            onPick={(next) => choose(part.id, next)}
            disabled={isPending}
          />
        ))}
      </ul>

      <p role="status" className="text-muted-foreground text-xs">
        {addedText(files.length, picks.filter(({ file }) => file !== null).length)}
      </p>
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
          {isPending ? "Saving..." : "Save"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function addedText(count: number, givenCount: number): string {
  const added = `${countOf(count)} added`;
  if (givenCount === count) return `${added}, ${count === 1 ? "" : "each "}given to a part.`;
  return `${added}, ${count - givenCount} not given to a part yet. A file you give to no part stays with the chart's other files.`;
}

const countOf = (count: number) => (count === 1 ? "1 file" : `${count} files`);

function PartFilePicker({
  part,
  fileCount,
  files,
  picked,
  onPick,
  disabled,
}: {
  part: PartData;
  /** How many files the part has already: what she picks here is added to them. */
  fileCount: number;
  files: File[];
  picked: File | null;
  onPick: (file: File | null) => void;
  disabled: boolean;
}) {
  const standsOut = picked === null && fileCount === 0;

  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
      <span className="min-w-0 flex-1 basis-28">
        <span className="text-foreground block truncate text-sm font-medium">{part.name}</span>
        {fileCount > 0 && (
          <span className="text-muted-foreground text-xs">Has {countOf(fileCount)}</span>
        )}
      </span>
      <select
        value={picked === null ? "" : files.indexOf(picked)}
        onChange={(e) => onPick(e.target.value === "" ? null : files[Number(e.target.value)])}
        disabled={disabled}
        aria-label={`File for ${part.name}`}
        className={cn(
          "text-foreground focus-visible:ring-ring h-11 w-full rounded-lg border px-2 text-sm outline-none focus-visible:ring-2 disabled:opacity-50 sm:w-56 md:h-9",
          standsOut ? "border-primary bg-primary/[0.03]" : "border-border bg-background",
        )}
      >
        <option value="">Choose a file</option>
        {files.map((file, index) => (
          <option key={index} value={index}>
            {file.name}
          </option>
        ))}
      </select>
    </li>
  );
}
