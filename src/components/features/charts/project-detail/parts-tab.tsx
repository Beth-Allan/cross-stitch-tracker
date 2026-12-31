"use client";

import { useRef, useState } from "react";
import { Check, Layers, Plus } from "lucide-react";
import { useHandBack } from "@/components/hooks/use-keyboard-place";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { partsTally } from "@/lib/utils/parts-tally";
import type { CountDisagreement } from "@/lib/utils/size-category";
import type { ChartFileData, PartData } from "@/types/chart";
import { AddPartDialog } from "./add-part-dialog";
import { AddPatternFiles } from "./add-pattern-files";
import { FinishPartsBar } from "./finish-parts-bar";
import type { ProjectOffer } from "./finish-project-dialog";
import type { ProjectColour } from "./part-colours";
import { PartRow } from "./part-row";
import type { PartFigures } from "./remove-part-changes";
import { PartsDisagreeNotice } from "./parts-disagree-notice";

interface PartsTabProps {
  projectId: string;
  chartId: string;
  parts: PartData[];
  /** The same parts with every tick they hold, where `parts` leaves out a colour not in use */
  partsAsSaved?: PartData[];
  /** The chart's own size, which its total is worked out from beside the parts */
  chart: PartFigures["chart"];
  /** The project's threads, whose skeins may be worked out from the parts */
  threads: PartFigures["threads"];
  /** Every file on the chart, whichever part it is given to, if any. */
  files: ChartFileData[];
  /** The project's colours, which a part's are ticked from */
  colours: ProjectColour[];
  /** Addresses for the pictures, by storage key */
  imageUrls: Record<string, string>;
  /** Null when she has not said how many; the parts entered are then all of them. */
  partsExpected: number | null;
  /** Null when there is nothing to settle: `countDisagreement` says when. */
  disagreement: CountDisagreement | null;
  /** How many "Add parts" just put in: 0 once the list has changed since. */
  justAdded: number;
  onAddParts: () => void;
  /** Told what a finish brings. The page holds the offer: this tab may be gone before the answer. */
  onFinished: (offer: ProjectOffer | null) => void;
}

const partCount = (count: number) => (count === 1 ? "1 part" : `${count} parts`);

export function PartsTab({
  projectId,
  chartId,
  parts,
  partsAsSaved = parts,
  chart,
  threads,
  files,
  colours,
  imageUrls,
  partsExpected,
  disagreement,
  justAdded,
  onAddParts,
  onFinished,
}: PartsTabProps) {
  const [adding, setAdding] = useState(false);
  /** The parts ticked to finish together; null while she is not picking any */
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string> | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [selectRef, backToSelect] = useHandBack<HTMLButtonElement>();
  const [addOneRef, backToAddOne] = useHandBack<HTMLButtonElement>();

  function toggle(partId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (!next.delete(partId)) next.add(partId);
      return next;
    });
  }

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

  const unfinished = parts.filter(({ finishedAt }) => finishedAt === null);
  const { finished: finishedCount, toCome } = partsTally(parts, partsExpected);

  function handlePickedFinished(offer: ProjectOffer | null) {
    // "Select" goes once every part is finished, and the list may not have heard yet
    const someLeft = unfinished.some(({ id }) => !selectedIds?.has(id));
    setSelectedIds(null);
    if (someLeft) backToSelect(headerRef.current);
    else backToAddOne(headerRef.current);
    onFinished(offer);
  }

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
              Open one to give it a size, a pattern and its colours. Do it now, or whenever you have
              them.
            </span>
          </p>
        </div>
      )}

      <div ref={headerRef}>
        {selectedIds ? (
          <FinishPartsBar
            projectId={projectId}
            selected={unfinished.filter(({ id }) => selectedIds.has(id))}
            onCancel={() => {
              setSelectedIds(null);
              backToSelect(headerRef.current);
            }}
            onFinished={handlePickedFinished}
          />
        ) : (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground text-sm">
              {toCome > 0 ? `${parts.length} of ${partsExpected} in` : partCount(parts.length)}
              {finishedCount > 0 && ` · ${finishedCount} finished`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {unfinished.length > 0 && (
                <Button
                  ref={selectRef}
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedIds(new Set())}
                  className="min-h-11 md:min-h-0"
                >
                  Select
                </Button>
              )}
              <AddPatternFiles
                projectId={projectId}
                chartId={chartId}
                parts={parts}
                chartFiles={files}
              />
              <Button
                ref={addOneRef}
                size="sm"
                onClick={() => setAdding(true)}
                className="min-h-11 md:min-h-0"
              >
                <Plus className="size-3.5" data-icon="inline-start" />
                Add part
              </Button>
            </div>
          </div>
        )}
      </div>

      <ol className="bg-card border-border divide-border divide-y rounded-xl border px-4">
        {parts.map((part, index) => (
          <PartRow
            key={part.id}
            projectId={projectId}
            chartId={chartId}
            part={part}
            partAsSaved={partsAsSaved.find(({ id }) => id === part.id) ?? part}
            number={index + 1}
            parts={parts}
            figures={{ chart, partsExpected, threads }}
            chartFiles={files}
            colours={colours}
            pictureUrl={part.pictureKey ? (imageUrls[part.pictureKey] ?? null) : null}
            selection={
              selectedIds
                ? { checked: selectedIds.has(part.id), onToggle: () => toggle(part.id) }
                : undefined
            }
            onFinished={onFinished}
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
        chartId={chartId}
        lastPart={parts[parts.length - 1]}
        colours={colours}
        place={toCome > 0 ? `Part ${parts.length + 1} of ${partsExpected}` : undefined}
      />
    </div>
  );
}
