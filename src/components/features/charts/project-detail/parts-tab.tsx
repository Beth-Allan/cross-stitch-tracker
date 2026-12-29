"use client";

import { useState } from "react";
import { Check, Layers, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { CountDisagreement } from "@/lib/utils/size-category";
import type { PartData } from "@/types/chart";
import { AddPartDialog } from "./add-part-dialog";
import { PartRow } from "./part-row";
import { PartsDisagreeNotice } from "./parts-disagree-notice";

interface PartsTabProps {
  projectId: string;
  chartId: string;
  parts: PartData[];
  /** Null when she has not said how many; the parts entered are then all of them. */
  partsExpected: number | null;
  /** Null when there is nothing to settle: `countDisagreement` says when. */
  disagreement: CountDisagreement | null;
  /** How many "Add parts" put in since the page opened. The note goes once the list has changed. */
  justAdded: number;
  onAddParts: () => void;
}

const partCount = (count: number) => (count === 1 ? "1 part" : `${count} parts`);

export function PartsTab({
  projectId,
  chartId,
  parts,
  partsExpected,
  disagreement,
  justAdded,
  onAddParts,
}: PartsTabProps) {
  const [adding, setAdding] = useState(false);

  if (parts.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="No parts yet"
        description="Add the months, windows or designs this project is stitched in."
      >
        <Button variant="outline" onClick={onAddParts} className="min-h-11 md:min-h-0">
          <Plus className="size-4" data-icon="inline-start" />
          Add parts
        </Button>
      </EmptyState>
    );
  }

  const finishedCount = parts.filter(({ finishedAt }) => finishedAt !== null).length;
  const toCome = Math.max((partsExpected ?? 0) - parts.length, 0);

  return (
    <div>
      {disagreement && (
        <PartsDisagreeNotice projectId={projectId} chartId={chartId} disagreement={disagreement} />
      )}

      {justAdded === parts.length && (
        <div
          role="status"
          className="border-border bg-card mb-3 flex items-start gap-3 rounded-lg border p-3"
        >
          <Check className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="text-foreground text-sm">
            {partCount(justAdded)} added.{" "}
            <span className="text-muted-foreground">
              Open one to give it a size. Do it now, or whenever you have it.
            </span>
          </p>
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          {toCome > 0 ? `${parts.length} of ${partsExpected} in` : partCount(parts.length)}
          {finishedCount > 0 && ` · ${finishedCount} finished`}
        </p>
        <Button size="sm" onClick={() => setAdding(true)} className="min-h-11 md:min-h-0">
          <Plus className="size-3.5" data-icon="inline-start" />
          Add part
        </Button>
      </div>

      <ol className="bg-card border-border divide-border divide-y rounded-xl border px-4">
        {parts.map((part, index) => (
          <PartRow
            key={part.id}
            projectId={projectId}
            part={part}
            number={index + 1}
            parts={parts}
          />
        ))}
      </ol>
      {toCome > 0 && (
        <p className="border-border text-muted-foreground mt-3 rounded-lg border border-dashed p-3 text-center text-sm">
          {toCome} more to come
        </p>
      )}

      <AddPartDialog
        open={adding}
        onOpenChange={setAdding}
        projectId={projectId}
        lastName={parts[parts.length - 1].name}
        place={toCome > 0 ? `Part ${parts.length + 1} of ${partsExpected}` : undefined}
      />
    </div>
  );
}
