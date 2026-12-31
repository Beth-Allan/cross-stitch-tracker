"use client";

import { useId, useRef, useState } from "react";
import { ArrowUpDown, Check, ChevronDown, ChevronRight, Pencil, Plus } from "lucide-react";
import { useHandBack } from "@/components/hooks/use-keyboard-place";
import { Button } from "@/components/ui/button";
import { changePartColours, undoFinishPart } from "@/lib/actions/part-actions";
import { cn } from "@/lib/utils";
import { formatCalendarDate } from "@/lib/utils/calendar-date";
import { formatNumber } from "@/lib/utils/format-number";
import { partSize } from "@/lib/utils/size-category";
import { STATUS_CONFIG } from "@/lib/utils/status";
import { DetailRow } from "../detail-row";
import { ProgressBar } from "../progress-bar";
import type { ChartFileData, PartData } from "@/types/chart";
import {
  colourChange,
  coloursOf,
  countText,
  dropsStitches,
  partBefore,
  type PartColours,
  type ProjectColour,
} from "./part-colours";
import { PartColoursDialog } from "./part-colours-dialog";
import { FileTypeIcon } from "./file-type-icon";
import { FinishPartForm } from "./finish-part-form";
import type { ProjectOffer } from "./finish-project-dialog";
import { MovePartDialog } from "./move-part-dialog";
import { PartPicture } from "./part-picture";
import { PartEditForm, RemovePartButton, type PartField } from "./part-edit-form";
import { countedStitches, partLine, partPercent, partSizeText, stitchesText } from "./part-size";
import type { PartFigures } from "./remove-part-changes";
import { RemovePartDialog } from "./remove-part-dialog";
import { useGiveUploads } from "./use-give-uploads";
import { useChangePicture } from "./use-part-picture";
import { usePartWrite, type PartWrite } from "./use-part-write";
import { filesOfPart, openWorkingCopy } from "./working-copies";

const FINISHED = STATUS_CONFIG.FINISHED;
const ROW_CLASSES = "flex min-h-11 items-center gap-3 py-2 md:py-3";

interface PartRowProps {
  projectId: string;
  chartId: string;
  part: PartData;
  /** With its ticks for colours not in use, which go with it when it is removed */
  partAsSaved: PartData;
  number: number;
  /** Every part of the project, in order: the places this one can move to. */
  parts: PartData[];
  figures: PartFigures;
  chartFiles: ChartFileData[];
  colours: ProjectColour[];
  /** Null when the part has no picture, or its address could not be made */
  pictureUrl: string | null;
  /** Set while she is picking parts to finish together; a finished part cannot be picked. */
  selection?: { checked: boolean; onToggle: () => void };
  onFinished: (offer: ProjectOffer | null) => void;
}

export function PartRow({
  projectId,
  chartId,
  part,
  partAsSaved,
  number,
  parts,
  figures,
  chartFiles,
  colours,
  pictureUrl,
  selection,
  onFinished,
}: PartRowProps) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PartField | null>(null);
  const [finishing, setFinishing] = useState(false);
  const markedAt = part.finishedAt?.getTime() ?? null;
  const [formMarkedAt, setFormMarkedAt] = useState(markedAt);
  const undo = usePartWrite();
  const colourWrite = usePartWrite();
  const [moving, setMoving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const [rowButtonRef, backToRowButton] = useHandBack<HTMLButtonElement>();
  const [markButtonRef, backToMarkButton] = useHandBack<HTMLButtonElement>();
  const [dateLinkRef, backToDateLink] = useHandBack<HTMLButtonElement>();
  const [editButtonRef, backToEditButton] = useHandBack<HTMLButtonElement>();
  const files = filesOfPart(chartFiles, part.id);
  const { isUploading, picker } = useGiveUploads(chartId, projectId, part);
  const picture = useChangePicture(projectId, part);
  // Edit starts from what is saved, and any step in place of these lines would hide a refusal
  const isSaving = picture.isUploading || colourWrite.isPending;
  const savedPicture = part.pictureKey ? { pictureKey: part.pictureKey, url: pictureUrl } : null;
  const percent = partPercent(part);
  const finished = part.finishedAt !== null;

  // A step left open here would otherwise turn into a change of date, holding a date she never chose
  if (markedAt !== formMarkedAt) {
    setFormMarkedAt(markedAt);
    setFinishing(false);
  }
  const Chevron = open ? ChevronDown : ChevronRight;

  function handleFinishCancel() {
    setFinishing(false);
    if (finished) backToDateLink(panelRef.current);
    else backToMarkButton(panelRef.current);
  }

  function handleFinished(offer: ProjectOffer | null) {
    setFinishing(false);
    // "Undo finish" takes the place of "Mark finished", so a part just finished goes back to its row
    if (finished) backToDateLink(panelRef.current);
    else backToRowButton(panelRef.current);
    onFinished(offer);
  }

  function handleEditClose() {
    setEditing(null);
    backToEditButton(panelRef.current);
  }

  return (
    <li>
      {selection ? (
        <SelectRow part={part} number={number} {...selection} />
      ) : (
        <div className="relative">
          <button
            ref={rowButtonRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(!open)}
            className={cn(
              ROW_CLASSES,
              "focus-visible:ring-ring w-full rounded-md text-left outline-none focus-visible:ring-2",
            )}
          >
            <RowSummary part={part} number={number} />
            <span className="w-14 shrink-0" aria-hidden="true" />
            <Chevron className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          </button>
          {/* Laid over the gap above: a button cannot sit inside the one that opens the row */}
          <span className="absolute inset-y-0 right-7 flex w-14 items-center justify-center">
            <RowFileButton
              part={part}
              file={files[0]}
              isUploading={isUploading}
              onAdd={picker.open}
            />
          </span>
        </div>
      )}

      {/* Hidden rather than unmounted, so neither folding the row nor picking drops an edit in progress */}
      <div
        ref={panelRef}
        id={panelId}
        hidden={!open || selection !== undefined}
        className="bg-muted/50 mb-3 rounded-lg p-4"
      >
        {editing ? (
          <PartEditForm
            projectId={projectId}
            chartId={chartId}
            part={part}
            parts={parts}
            chartFiles={chartFiles}
            colours={colours}
            savedPicture={savedPicture}
            startIn={editing}
            onClose={handleEditClose}
            onRemove={() => setRemoving(true)}
          />
        ) : finishing ? (
          <FinishPartForm
            projectId={projectId}
            part={part}
            onCancel={handleFinishCancel}
            onFinished={handleFinished}
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <PartPicture
                name={part.name}
                picture={savedPicture}
                isUploading={picture.isUploading}
                onChange={picture.picker.open}
              />
              <div>
                {percent !== null && (
                  <ProgressBar
                    value={countedStitches(part)}
                    max={partSize(part).count}
                    color={finished ? FINISHED.dotClass : undefined}
                    className="mb-2"
                  />
                )}
                <DetailRow
                  label="Size"
                  value={<SizeValue part={part} onEdit={setEditing} disabled={isSaving} />}
                />
                <DetailRow label="Stitched" value={<StitchedValue part={part} />} />
                <DetailRow
                  label="Finished"
                  value={
                    <FinishedValue
                      part={part}
                      editRef={dateLinkRef}
                      onEdit={() => setFinishing(true)}
                      disabled={isSaving}
                    />
                  }
                />
                <DetailRow
                  label="Pattern"
                  value={
                    <PatternValue files={files} isUploading={isUploading} onAdd={picker.open} />
                  }
                />
                <DetailRow
                  label="Colours"
                  value={
                    <ColoursValue
                      projectId={projectId}
                      part={part}
                      before={partBefore(parts, part.id)}
                      colours={colours}
                      write={colourWrite}
                    />
                  }
                />
              </div>
            </div>
            {undo.error && (
              <p role="alert" className="text-destructive mt-3 text-sm">
                {undo.error}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {finished ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    undo.run(
                      () => undoFinishPart(projectId, part.id),
                      () => backToRowButton(panelRef.current),
                    )
                  }
                  disabled={undo.isPending}
                  className="min-h-11 md:min-h-0"
                >
                  {undo.isPending ? "Undoing..." : "Undo finish"}
                </Button>
              ) : (
                <Button
                  ref={markButtonRef}
                  onClick={() => setFinishing(true)}
                  disabled={isSaving}
                  className="min-h-11 md:min-h-0"
                >
                  <Check className="size-4" data-icon="inline-start" />
                  Mark finished
                </Button>
              )}
              <Button
                ref={editButtonRef}
                variant="outline"
                onClick={() => setEditing("name")}
                // Two pictures on their way at once would leave whichever lands last
                disabled={isSaving}
                className="min-h-11 md:min-h-0"
              >
                <Pencil className="size-4" data-icon="inline-start" />
                Edit
              </Button>
              {parts.length > 1 && (
                <Button
                  variant="outline"
                  onClick={() => setMoving(true)}
                  className="min-h-11 md:min-h-0"
                >
                  <ArrowUpDown className="size-4" data-icon="inline-start" />
                  Move
                </Button>
              )}
              <RemovePartButton onClick={() => setRemoving(true)} />
            </div>
          </>
        )}
      </div>

      {picker.input}
      {picture.picker.input}
      <MovePartDialog
        open={moving}
        onOpenChange={setMoving}
        projectId={projectId}
        part={part}
        parts={parts}
      />
      <RemovePartDialog
        open={removing}
        onOpenChange={setRemoving}
        projectId={projectId}
        part={partAsSaved}
        parts={parts}
        figures={figures}
        fileCount={files.length}
      />
    </li>
  );
}

/** Opens the part's pattern: the first file she added, where it has several. */
function RowFileButton({
  part,
  file,
  isUploading,
  onAdd,
}: {
  part: PartData;
  file: ChartFileData | undefined;
  isUploading: boolean;
  onAdd: () => void;
}) {
  if (file) {
    return (
      <button
        type="button"
        onClick={() => openWorkingCopy(file.id)}
        aria-label={`Open ${part.name}'s pattern`}
        className="hover:bg-accent focus-visible:ring-ring inline-flex size-11 items-center justify-center rounded-md outline-none focus-visible:ring-2 md:size-8"
      >
        <FileTypeIcon mimeType={file.mimeType} filename={file.filename} />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={isUploading}
      aria-label={`Add file to ${part.name}`}
      className="group focus-visible:ring-ring flex h-11 items-center rounded-md outline-none focus-visible:ring-2 disabled:opacity-50 md:h-8"
    >
      <span className="border-border text-muted-foreground group-hover:bg-accent inline-flex h-8 items-center gap-1 rounded-md border border-dashed px-2 text-xs">
        <Plus className={cn("size-3", isUploading && "animate-pulse")} aria-hidden="true" />
        File
      </span>
    </button>
  );
}

function PatternValue({
  files,
  isUploading,
  onAdd,
}: {
  files: ChartFileData[];
  isUploading: boolean;
  onAdd: () => void;
}) {
  return (
    <span className="flex flex-col items-end">
      {files.map((file) => (
        <button
          key={file.id}
          type="button"
          onClick={() => openWorkingCopy(file.id)}
          aria-label={`Open ${file.filename}`}
          className="text-primary focus-visible:ring-ring inline-flex min-h-11 items-center gap-1.5 rounded-md text-right font-medium outline-none hover:underline focus-visible:ring-2 md:min-h-6"
        >
          <FileTypeIcon mimeType={file.mimeType} filename={file.filename} />
          <span className="min-w-0 wrap-anywhere">{file.filename}</span>
        </button>
      ))}
      <EditLink onClick={onAdd} disabled={isUploading}>
        {isUploading ? "Uploading..." : "Add file"}
      </EditLink>
    </span>
  );
}

/**
 * "Same as" and "All colours" save straight away, unless that would take away stitches she typed: the
 * box then opens on the new ticks, for her to save. "Choose" opens it as things stand.
 */
function ColoursValue({
  projectId,
  part,
  before,
  colours,
  write,
}: {
  projectId: string;
  part: PartData;
  before: PartData | null;
  colours: ProjectColour[];
  /** The row's own, so its other buttons can wait for a save */
  write: PartWrite;
}) {
  const [choosing, setChoosing] = useState(false);
  // What the box opened on, so a tick another tab makes meanwhile is not taken for one of hers
  const [openedOn, setOpenedOn] = useState(() => coloursOf(part));
  const [startIds, setStartIds] = useState<readonly string[]>(part.colourIds);
  const { error, isPending, run, guardClose } = write;
  const hasColours = colours.length > 0;

  async function save(from: PartColours, to: PartColours) {
    const change = colourChange(from, to);
    if (Object.keys(change).length === 0) return { success: true as const };
    return changePartColours(projectId, part.id, change);
  }
  function openBox(ids: readonly string[]) {
    setOpenedOn(coloursOf(part));
    setStartIds(ids);
    guardClose(setChoosing)(true);
  }
  function saveNow(ids: readonly string[]) {
    const now = coloursOf(part);
    if (dropsStitches(now, ids)) {
      openBox(ids);
      return;
    }
    void run(
      () => save(now, { ...now, ids }),
      () => {},
    );
  }

  return (
    <>
      {hasColours ? (
        <span className="block">{countText(part.colourIds, colours)}</span>
      ) : (
        <span className="text-muted-foreground block">No colours on the project yet</span>
      )}
      <span className="flex flex-wrap justify-end gap-x-3">
        {hasColours && before && (
          <EditLink onClick={() => saveNow(before.colourIds)} disabled={isPending}>
            Same as {before.name}
          </EditLink>
        )}
        {hasColours && (
          <EditLink onClick={() => saveNow(colours.map(({ id }) => id))} disabled={isPending}>
            All colours
          </EditLink>
        )}
        <EditLink onClick={() => openBox(part.colourIds)} disabled={isPending}>
          Choose
        </EditLink>
      </span>
      {error && (
        <span role="alert" className="text-destructive block">
          {error}
        </span>
      )}
      <PartColoursDialog
        open={choosing}
        onOpenChange={setChoosing}
        projectId={projectId}
        partName={part.name}
        colours={colours}
        before={before}
        picked={{ ...openedOn, ids: startIds }}
        onDone={(picked) => save(openedOn, picked)}
      />
    </>
  );
}

/** The row while she is picking: all of it is the tick box, and a finished part has none. */
function SelectRow({
  part,
  number,
  checked,
  onToggle,
}: {
  part: PartData;
  number: number;
  checked: boolean;
  onToggle: () => void;
}) {
  if (part.finishedAt !== null) {
    return (
      <div className={ROW_CLASSES}>
        <span className="size-4 shrink-0" aria-hidden="true" />
        <RowSummary part={part} number={number} />
      </div>
    );
  }
  return (
    <label className={cn(ROW_CLASSES, "cursor-pointer")}>
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        aria-label={`Select ${part.name}`}
        className="border-border accent-primary size-4 shrink-0 rounded"
      />
      <RowSummary part={part} number={number} />
    </label>
  );
}

function RowSummary({ part, number }: { part: PartData; number: number }) {
  const percent = partPercent(part);
  const finished = part.finishedAt !== null;

  return (
    <>
      <span
        className={cn(
          "flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg px-1 font-mono text-xs font-bold",
          finished ? [FINISHED.bgClass, FINISHED.textClass] : "bg-muted text-muted-foreground",
        )}
      >
        {finished ? <Check className="size-4" strokeWidth={2.5} aria-hidden="true" /> : number}
      </span>{" "}
      <span className="min-w-0 flex-1">
        <span className="text-foreground block truncate text-sm font-medium">{part.name}</span>{" "}
        <span className="text-muted-foreground block truncate text-xs">{partLine(part)}</span>
      </span>{" "}
      {percent !== null && <RowProgress percent={percent} finished={finished} />}
    </>
  );
}

/** On a phone the percentage stands alone: the bar would leave the name no room. */
function RowProgress({ percent, finished }: { percent: number; finished: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-2 sm:w-36">
      <span
        aria-hidden="true"
        className="bg-muted hidden h-1.5 flex-1 overflow-hidden rounded-full sm:block"
      >
        <span
          className={cn("block h-full rounded-full", finished ? FINISHED.dotClass : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className="text-muted-foreground text-right font-mono text-xs tabular-nums sm:w-9">
        {percent}%
      </span>
    </span>
  );
}

function StitchedValue({ part }: { part: PartData }) {
  const stitched = stitchesText(part.stitched);
  const percent = partPercent(part);

  if (percent !== null && part.finishedAt) {
    return (
      <>
        <span className="block">
          {formatNumber(countedStitches(part))} · {percent}%
        </span>
        {part.stitched < partSize(part).count && (
          <span className="text-muted-foreground block text-xs">
            {formatNumber(part.stitched)} logged in sessions
            {part.untracked > 0 && `, ${formatNumber(part.untracked)}\u00a0untracked`}
          </span>
        )}
      </>
    );
  }
  if (percent !== null) return `${stitched} · ${percent}%`;
  return (
    <>
      <span className="block">{stitched}</span>
      <span className="text-muted-foreground block text-xs">No percentage until it has a size</span>
    </>
  );
}

function FinishedValue({
  part,
  editRef,
  onEdit,
  disabled,
}: {
  part: PartData;
  editRef: React.Ref<HTMLButtonElement>;
  onEdit: () => void;
  disabled: boolean;
}) {
  if (!part.finishedAt) return <span className="text-muted-foreground">Not yet</span>;
  return (
    <>
      <span className="block">
        {part.finishDate ? formatCalendarDate(part.finishDate) : "Finished, no date"}
      </span>
      <EditLink ref={editRef} onClick={onEdit} disabled={disabled}>
        {part.finishDate ? "Change date" : "Add date"}
      </EditLink>
    </>
  );
}

function SizeValue({
  part,
  onEdit,
  disabled,
}: {
  part: PartData;
  onEdit: (field: PartField) => void;
  disabled: boolean;
}) {
  const { count, approximate } = partSize(part);

  if (count === 0) {
    return (
      <>
        <span className="text-muted-foreground block">No stitch count yet</span>
        <EditLink onClick={() => onEdit("width")} disabled={disabled}>
          Add a size
        </EditLink>
      </>
    );
  }

  return (
    <>
      <span className="block">{partSizeText(part)}</span>
      {approximate && (
        <span className="text-muted-foreground block text-xs">
          from {part.stitchesWide}w × {part.stitchesHigh}h ·{" "}
          <EditLink onClick={() => onEdit("count")} disabled={disabled}>
            Add exact count
          </EditLink>
        </span>
      )}
    </>
  );
}

function EditLink({
  ref,
  onClick,
  disabled,
  children,
}: {
  ref?: React.Ref<HTMLButtonElement>;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="text-primary focus-visible:ring-ring min-h-11 rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 disabled:opacity-50 md:min-h-6"
    >
      {children}
    </button>
  );
}
