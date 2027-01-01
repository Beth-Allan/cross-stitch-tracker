"use client";

import { useState } from "react";
import { Ruler } from "lucide-react";
import { InfoCard } from "@/components/features/charts/info-card";
import { Button } from "@/components/ui/button";
import { piecesWithSeveral, pieceSpec } from "@/lib/utils/shared-fabric";
import { formatSize, stitchedSize } from "@/lib/utils/stitched-size";
import type { SharedPiece, SharedProject } from "@/types/shared-projects";
import { SharedFabricDialog, type FabricTarget } from "./shared-fabric-dialog";
import { SmallCover } from "./small-cover";

/** The fabric shared projects are on: a piece with several of them first, then a row for each other. */
export function SharedFabricCard({
  sharedProjectsId,
  projects,
  imageUrls,
}: {
  sharedProjectsId: string;
  projects: SharedProject[];
  imageUrls: Record<string, string>;
}) {
  const [target, setTarget] = useState<FabricTarget | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const shared = piecesWithSeveral(projects);
  const others = projects.filter(({ fabric }) => !shared.some(({ id }) => id === fabric?.id));

  function openFor(next: FabricTarget) {
    setTarget(next);
    setIsOpen(true);
  }

  return (
    <InfoCard icon={Ruler} title="Fabric">
      {shared.map((piece) => (
        <div key={piece.id} className="mb-4 last:mb-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 wrap-anywhere">
              <p className="text-foreground text-sm font-medium">{piece.name}</p>
              <p className="text-muted-foreground text-xs">
                {piece.brand} · {pieceSpec(piece)}
              </p>
            </div>
            <ChangeButton label={`Change ${piece.name}`} onClick={() => openFor({ piece })} />
          </div>
          <SizesOnPiece piece={piece} />
        </div>
      ))}
      {others.length > 0 && (
        <ul>
          {others.map((project) => {
            const { id, name, status, coverKey, fabric } = project;
            return (
              <li
                key={id}
                className="border-border/60 flex items-center gap-3 border-b py-2.5 last:border-b-0"
              >
                <SmallCover
                  url={imageUrls[coverKey ?? ""] ?? null}
                  status={status}
                  className="size-9"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-foreground truncate text-sm font-medium">{name}</p>
                  <p className="text-muted-foreground text-xs wrap-anywhere">
                    {fabric ? `${fabric.name} · ${pieceSpec(fabric)}` : "No fabric yet"}
                  </p>
                </div>
                {fabric ? (
                  <ChangeButton
                    label={`Change fabric for ${name}`}
                    onClick={() => openFor({ project })}
                  />
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Choose fabric for ${name}`}
                    onClick={() => openFor({ project })}
                    className="min-h-11 md:min-h-0"
                  >
                    Choose
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {target && (
        <SharedFabricDialog
          open={isOpen}
          onOpenChange={setIsOpen}
          sharedProjectsId={sharedProjectsId}
          projects={projects}
          imageUrls={imageUrls}
          target={target}
        />
      )}
    </InfoCard>
  );
}

/** Each design's stitched size on a piece several projects are on. Whether they fit is hers to judge. */
function SizesOnPiece({ piece }: { piece: SharedPiece }) {
  const { shortestEdgeInches, longestEdgeInches } = piece;
  const isMeasured = shortestEdgeInches > 0 && longestEdgeInches > 0;
  const titleId = `sizes-on-${piece.id}`;

  return (
    <div className="border-border bg-muted/30 mt-3 rounded-lg border">
      <div className="border-border text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 border-b px-3 py-2 text-xs font-semibold tracking-wider uppercase">
        <span id={titleId}>Stitched size on this piece</span>
        {isMeasured && (
          <span>
            Piece {shortestEdgeInches}&quot; x {longestEdgeInches}&quot;
          </span>
        )}
      </div>
      <ul aria-labelledby={titleId}>
        {piece.projects.map(({ id, name, ...design }) => {
          const size = stitchedSize(design, piece.count);
          return (
            <li
              key={id}
              className="border-border/60 flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="text-foreground truncate text-sm font-medium">{name}</p>
                <p className="text-muted-foreground text-xs">
                  {size
                    ? `${design.stitchesWide} x ${design.stitchesHigh} stitches${design.overCount === 2 ? " · over 2" : ""}`
                    : "No width and height recorded"}
                </p>
              </div>
              {size && (
                <span className="text-foreground shrink-0 font-mono text-sm tabular-nums">
                  {formatSize(size)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-muted-foreground border-border border-t px-3 py-2 text-xs">
        Stitched size only, with no margin added.
      </p>
    </div>
  );
}

function ChangeButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="text-primary focus-visible:ring-ring -my-3 inline-flex min-h-11 shrink-0 items-center rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 md:-my-0.5 md:min-h-6"
    >
      Change
    </button>
  );
}
