"use client";

import { FileText, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ChartFileData, PartData } from "@/types/chart";
import { FormField } from "../form-primitives/form-field";
import { FileTypeIcon } from "./file-type-icon";
import { useFilePicker } from "./use-file-picker";
import type { PartFiles } from "./use-part-files";

interface FieldProps {
  files: PartFiles;
  disabled: boolean;
}

/** The files so far, each with a way to take it off. */
function FileChoices({ files, disabled }: FieldProps) {
  const { kept, picked, takeAway, unpick } = files;
  if (kept.length + picked.length === 0) return null;

  return (
    <ul className="mb-2">
      {kept.map((file) => (
        <FileChoice
          key={file.id}
          filename={file.filename}
          icon={<FileTypeIcon mimeType={file.mimeType} filename={file.filename} />}
          onRemove={() => takeAway(file.id)}
          disabled={disabled}
        />
      ))}
      {picked.map((choice, index) => (
        <FileChoice
          key={index}
          filename={choice.filename}
          icon={<FileText className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />}
          onRemove={() => unpick(choice)}
          disabled={disabled}
        />
      ))}
    </ul>
  );
}

export function FileChoice({
  filename,
  icon,
  onRemove,
  disabled,
}: {
  filename: string;
  icon: React.ReactNode;
  onRemove: () => void;
  disabled: boolean;
}) {
  return (
    <li className="flex items-center gap-2">
      {icon}
      <span className="min-w-0 flex-1 truncate text-sm">{filename}</span>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Take ${filename} off this part`}
        className="text-muted-foreground hover:bg-accent focus-visible:ring-ring inline-flex size-11 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2 disabled:opacity-50 md:size-8"
      >
        <X className="size-4" />
      </button>
    </li>
  );
}

/** The Pattern line of "Add part": files from her device only. */
export function NewPartFilesField({ files, disabled }: FieldProps) {
  const picker = useFilePicker("Upload this part's file", files.pickFromDevice);

  return (
    <FormField label="Pattern (optional)">
      <FileChoices files={files} disabled={disabled} />
      <button
        type="button"
        onClick={picker.open}
        disabled={disabled}
        className="border-border text-muted-foreground focus-visible:ring-ring flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm outline-none focus-visible:ring-2 disabled:opacity-50 md:min-h-0"
      >
        <Plus className="size-4" aria-hidden="true" />
        Add this part&apos;s file
      </button>
      {picker.input}
    </FormField>
  );
}

interface EditPartFilesFieldProps extends FieldProps {
  part: PartData;
  /** Every part of the project: whose a file on the chart is now. */
  parts: PartData[];
  /** Every file on the chart, to pick from: one that is another part's moves to this one. */
  chartFiles: ChartFileData[];
}

/** The Pattern line of Edit. */
export function EditPartFilesField({
  files,
  disabled,
  part,
  parts,
  chartFiles,
}: EditPartFilesFieldProps) {
  const picker = useFilePicker(`Upload a file for ${part.name}`, files.pickFromDevice);
  const listed = new Set([
    ...files.kept.map(({ id }) => id),
    ...files.picked.map(({ fileId }) => fileId),
  ]);
  const others = chartFiles.filter(({ id }) => !listed.has(id));

  return (
    <FormField label="Pattern">
      <FileChoices files={files} disabled={disabled} />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={picker.open}
          disabled={disabled}
          className="min-h-11 md:min-h-0"
        >
          <Plus className="size-4" data-icon="inline-start" />
          Upload a file
        </Button>
        {others.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  disabled={disabled}
                  className="min-h-11 md:min-h-0"
                />
              }
            >
              Pick from this chart&apos;s files
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-auto max-w-[calc(100vw-2rem)] sm:max-w-sm">
              {others.map((file) => {
                const owner = parts.find(({ id }) => id === file.partId && id !== part.id);
                return (
                  <DropdownMenuItem
                    key={file.id}
                    onClick={() => files.pickFromChart(file)}
                    className="min-h-11 md:min-h-8"
                  >
                    <FileTypeIcon mimeType={file.mimeType} filename={file.filename} />
                    <span className="min-w-0 flex-1 truncate">{file.filename}</span>
                    {owner && (
                      <span className="text-muted-foreground max-w-32 shrink-0 truncate text-xs">
                        {owner.name}&apos;s
                      </span>
                    )}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {picker.input}
    </FormField>
  );
}
