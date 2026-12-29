"use client";

import { useId, useState } from "react";
import { ArrowUpDown, ChevronDown, ChevronRight, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { partSize } from "@/lib/utils/size-category";
import { DetailRow } from "../detail-row";
import { ProgressBar } from "../progress-bar";
import type { PartData } from "@/types/chart";
import { MovePartDialog } from "./move-part-dialog";
import { PartEditForm, RemovePartButton, type PartField } from "./part-edit-form";
import { partLine, partPercent, partSizeText, stitchesText } from "./part-size";
import { RemovePartDialog } from "./remove-part-dialog";

interface PartRowProps {
  projectId: string;
  part: PartData;
  number: number;
  /** Every part of the project, in order: the places this one can move to. */
  parts: PartData[];
}

export function PartRow({ projectId, part, number, parts }: PartRowProps) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PartField | null>(null);
  const [moving, setMoving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const percent = partPercent(part);
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="focus-visible:ring-ring flex min-h-11 w-full items-center gap-3 rounded-md py-2 text-left outline-none focus-visible:ring-2 md:py-3"
      >
        <span className="bg-muted text-muted-foreground flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg px-1 font-mono text-xs font-bold">
          {number}
        </span>{" "}
        <span className="min-w-0 flex-1">
          <span className="text-foreground block truncate text-sm font-medium">{part.name}</span>{" "}
          <span className="text-muted-foreground block truncate text-xs">{partLine(part)}</span>
        </span>{" "}
        {percent !== null && <RowProgress percent={percent} />}
        <Chevron className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
      </button>

      {/* Hidden rather than unmounted, so folding the row never drops an edit in progress */}
      <div id={panelId} hidden={!open} className="bg-muted/50 mb-3 rounded-lg p-4">
        {editing ? (
          <PartEditForm
            projectId={projectId}
            part={part}
            startIn={editing}
            onClose={() => setEditing(null)}
            onRemove={() => setRemoving(true)}
          />
        ) : (
          <>
            {percent !== null && (
              <ProgressBar value={part.stitched} max={partSize(part).count} className="mb-2" />
            )}
            <DetailRow label="Size" value={<SizeValue part={part} onEdit={setEditing} />} />
            <DetailRow label="Stitched" value={<StitchedValue part={part} />} />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setEditing("name")}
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
        part={part}
      />
    </li>
  );
}

/** On a phone the percentage stands alone: the bar would leave the name no room. */
function RowProgress({ percent }: { percent: number }) {
  return (
    <span className="flex shrink-0 items-center gap-2 sm:w-36">
      <span
        aria-hidden="true"
        className="bg-muted hidden h-1.5 flex-1 overflow-hidden rounded-full sm:block"
      >
        <span className="bg-primary block h-full rounded-full" style={{ width: `${percent}%` }} />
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

  if (percent !== null) return `${stitched} · ${percent}%`;
  return (
    <>
      <span className="block">{stitched}</span>
      <span className="text-muted-foreground block text-xs">No percentage until it has a size</span>
    </>
  );
}

function SizeValue({ part, onEdit }: { part: PartData; onEdit: (field: PartField) => void }) {
  const { count, approximate } = partSize(part);

  if (count === 0) {
    return (
      <>
        <span className="text-muted-foreground block">No stitch count yet</span>
        <EditLink onClick={() => onEdit("width")}>Add a size</EditLink>
      </>
    );
  }

  return (
    <>
      <span className="block">{partSizeText(part)}</span>
      {approximate && (
        <span className="text-muted-foreground block text-xs">
          from {part.stitchesWide}w × {part.stitchesHigh}h ·{" "}
          <EditLink onClick={() => onEdit("count")}>Add exact count</EditLink>
        </span>
      )}
    </>
  );
}

function EditLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-primary focus-visible:ring-ring min-h-11 rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 md:min-h-0"
    >
      {children}
    </button>
  );
}
