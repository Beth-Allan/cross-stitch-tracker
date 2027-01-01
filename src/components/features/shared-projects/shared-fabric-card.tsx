"use client";

import { useState } from "react";
import { Ruler } from "lucide-react";
import { InfoCard } from "@/components/features/charts/info-card";
import { Button } from "@/components/ui/button";
import { piecesWithSeveral, pieceSpec } from "@/lib/utils/shared-fabric";
import { nameList } from "@/lib/utils/shared-projects";
import type { SharedProject } from "@/types/shared-projects";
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
        <div key={piece.id} className="mb-4 flex items-start justify-between gap-3 last:mb-0">
          <div className="min-w-0 wrap-anywhere">
            <p className="text-foreground text-sm font-medium">{piece.name}</p>
            <p className="text-muted-foreground text-xs">
              {piece.brand} · {pieceSpec(piece)}
            </p>
            <p className="text-foreground mt-1 text-xs">
              {nameList(piece.projects.map(({ name }) => name))}
            </p>
          </div>
          <ChangeButton label={`Change ${piece.name}`} onClick={() => openFor({ piece })} />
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
