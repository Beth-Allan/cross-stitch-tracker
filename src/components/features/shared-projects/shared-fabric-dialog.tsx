"use client";

import { useId, useState } from "react";
import {
  usePartWrite,
  type PartWrite,
} from "@/components/features/charts/project-detail/use-part-write";
import { FabricFormModal } from "@/components/features/fabric/fabric-form-modal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getFabricForSharedProjects, saveSharedFabric } from "@/lib/actions/shared-fabric-actions";
import { cn } from "@/lib/utils";
import { pieceSpec } from "@/lib/utils/shared-fabric";
import { nameList } from "@/lib/utils/shared-projects";
import type { SharedPiece, SharedProject } from "@/types/shared-projects";
import { SmallCover } from "./small-cover";
import { useBoxRead } from "./use-box-read";

const LIST_FAILED = "Couldn't load your fabric. Please try again.";

const LABEL = "text-muted-foreground text-xs font-medium tracking-wider uppercase";
const LINK_BUTTON =
  "text-primary focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 md:min-h-6";
const LIST = "border-border divide-border divide-y rounded-lg border";

/** One project's fabric, or a piece that several are on. */
export type FabricTarget = { project: SharedProject } | { piece: SharedPiece };

interface SharedFabricDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sharedProjectsId: string;
  projects: SharedProject[];
  imageUrls: Record<string, string>;
  target: FabricTarget;
}

/** Picks a piece of fabric, and which of the shared projects go on it. */
export function SharedFabricDialog({
  open,
  onOpenChange,
  target,
  ...form
}: SharedFabricDialogProps) {
  const write = usePartWrite();
  const handleOpenChange = write.guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {"piece" in target
              ? `Change ${target.piece.name}`
              : `Fabric for ${target.project.name}`}
          </DialogTitle>
        </DialogHeader>
        <SharedFabricForm
          {...form}
          target={target}
          write={write}
          onCancel={() => handleOpenChange(false)}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Its own component so that closing the box, which unmounts it, clears what was picked. */
function SharedFabricForm({
  sharedProjectsId,
  projects,
  imageUrls,
  target,
  write,
  onCancel,
  onSaved,
}: Omit<SharedFabricDialogProps, "open" | "onOpenChange"> & {
  write: PartWrite;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const id = useId();
  const project = "project" in target ? target.project : null;
  const openedOn = "piece" in target ? target.piece : null;
  const isOn = (piece: SharedPiece, { id }: { id: string }) =>
    piece.projects.some((each) => each.id === id);

  const {
    data,
    error: listError,
    reread,
  } = useBoxRead(() => getFabricForSharedProjects(sharedProjectsId), LIST_FAILED);
  const [pickedId, setPickedId] = useState(openedOn?.id ?? project?.fabric?.id ?? null);
  const [ticked, setTicked] = useState(
    openedOn ? projects.filter((each) => isOn(openedOn, each)).map(({ id }) => id) : [],
  );
  const [isAdding, setIsAdding] = useState(false);
  const { error, isPending, run } = write;

  const choices = projects.filter((each) => each.id !== project?.id);
  // On the piece she picks without her ticking them here, so this box leaves them on it
  const already = choices.filter(
    ({ fabric }) => pickedId !== null && fabric?.id === pickedId && pickedId !== openedOn?.id,
  );
  const changeable = choices.filter((each) => !already.includes(each));
  const outsiders = openedOn?.projects.filter(
    (each) => !projects.some((project) => project.id === each.id),
  );

  function toggle(projectId: string) {
    setTicked((prev) =>
      prev.includes(projectId) ? prev.filter((each) => each !== projectId) : [...prev, projectId],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pickedId === null) return;
    const isTicked = ({ id }: SharedProject) => ticked.includes(id);
    const putOn = projects.filter((each) => each.id === project?.id || isTicked(each));
    const takeOff = openedOn && {
      fabricId: openedOn.id,
      projectIds: projects
        .filter((each) => isOn(openedOn, each) && !isTicked(each))
        .map(({ id }) => id),
    };
    run(
      () =>
        saveSharedFabric(sharedProjectsId, {
          fabricId: pickedId,
          putOn: putOn.map(({ id }) => id),
          ...(takeOff && { takeOff }),
        }),
      onSaved,
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
        <div>
          <p id={`${id}-pieces`} className={cn(LABEL, "mb-1.5")}>
            A piece from your stash
          </p>
          <div
            role="radiogroup"
            aria-labelledby={`${id}-pieces`}
            className={cn(LIST, "max-h-72 overflow-y-auto")}
          >
            {listError && (
              <p role="alert" className="text-destructive px-3 py-4 text-center text-sm">
                {listError}
              </p>
            )}
            {!data && !listError && (
              <p role="status" className="text-muted-foreground px-3 py-4 text-center text-sm">
                Loading your fabric…
              </p>
            )}
            {data?.pieces.length === 0 && (
              <p className="text-muted-foreground px-3 py-4 text-center text-sm">
                No spare fabric in your stash
              </p>
            )}
            {data?.pieces.map((piece) => (
              <PieceRow
                key={piece.id}
                piece={piece}
                group={`${id}-piece`}
                isPicked={piece.id === pickedId}
                onPick={() => setPickedId(piece.id)}
              />
            ))}
          </div>
          {data && (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className={cn(LINK_BUTTON, "mt-1")}
            >
              + Add fabric
            </button>
          )}
        </div>

        {choices.length > 0 && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p id={`${id}-projects`} className={LABEL}>
                {openedOn ? "On this piece" : "Also on this piece"}
              </p>
              {changeable.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTicked(choices.map(({ id }) => id))}
                  className={cn(LINK_BUTTON, "-my-3 md:my-0")}
                >
                  Select all
                </button>
              )}
            </div>
            <div role="group" aria-labelledby={`${id}-projects`} className={LIST}>
              {choices.map((each) => (
                <ProjectRow
                  key={each.id}
                  project={each}
                  coverUrl={imageUrls[each.coverKey ?? ""] ?? null}
                  isTicked={already.includes(each) || ticked.includes(each.id)}
                  comesOff={each.fabric?.id === pickedId ? null : each.fabric}
                  onToggle={already.includes(each) ? undefined : () => toggle(each.id)}
                />
              ))}
            </div>
            <div className="text-muted-foreground mt-1.5 space-y-1 text-xs wrap-anywhere">
              {already.length > 0 && <p>{joining(already, project)}</p>}
              {project && already.length === 0 && (
                <p>Leave these unticked to give {project.name} a piece of its own.</p>
              )}
              {openedOn && changeable.some((each) => isOn(openedOn, each)) && (
                <p>Untick one to take it off {openedOn.name}.</p>
              )}
              {outsiders && outsiders.length > 0 && <p>{staying(outsiders)}</p>}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending || !data || pickedId === null}>
            {isPending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </form>

      {/* Outside the form: React hands a submit in a box drawn inside it on to this one */}
      {data && (
        <FabricFormModal
          open={isAdding}
          onOpenChange={setIsAdding}
          fabric={null}
          fabricBrands={data.fabricBrands}
          onAdded={(fabricId) => {
            setPickedId(fabricId);
            reread();
          }}
        />
      )}
    </>
  );
}

function joining(already: SharedProject[], project: SharedProject | null): string {
  const names = nameList(already.map(({ name }) => name));
  const are = already.length === 1 ? "is" : "are";
  return project
    ? `${names} ${are} on this piece already, and ${project.name} joins ${already.length === 1 ? "it" : "them"}.`
    : `${names} ${are} on this piece already.`;
}

function staying(outsiders: { name: string }[]): string {
  const names = nameList(outsiders.map(({ name }) => name));
  return outsiders.length === 1
    ? `${names} is on this piece too, but doesn't share supplies now. To take it off, change the fabric on its Supplies tab.`
    : `${names} are on this piece too, but don't share supplies now. To take one off, change the fabric on its Supplies tab.`;
}

function PieceRow({
  piece,
  group,
  isPicked,
  onPick,
}: {
  piece: SharedPiece;
  group: string;
  isPicked: boolean;
  onPick: () => void;
}) {
  const on = piece.projects.map(({ name }) => name);

  return (
    <label className="flex min-h-11 items-center gap-3 px-3 py-2">
      <input
        type="radio"
        name={group}
        checked={isPicked}
        onChange={onPick}
        className="accent-primary size-4 shrink-0"
      />
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="text-foreground block text-sm font-medium">{piece.name}</span>
        <span className="text-muted-foreground block text-xs">
          {piece.brand} · {pieceSpec(piece)}
          {on.length > 0 && ` · with ${nameList(on)}`}
        </span>
      </span>
    </label>
  );
}

function ProjectRow({
  project,
  coverUrl,
  isTicked,
  comesOff,
  onToggle,
}: {
  project: SharedProject;
  coverUrl: string | null;
  isTicked: boolean;
  /** The piece it is on now, which ticking it takes it off */
  comesOff: SharedPiece | null;
  /** Left out for one she cannot change here */
  onToggle?: () => void;
}) {
  return (
    <label className={cn("flex min-h-11 items-center gap-3 px-3 py-2", !onToggle && "opacity-60")}>
      <input
        type="checkbox"
        checked={isTicked}
        disabled={!onToggle}
        onChange={onToggle}
        className="border-border accent-primary size-4 shrink-0 rounded"
      />
      <SmallCover url={coverUrl} status={project.status} className="size-9" />
      <span className="min-w-0 flex-1">
        <span className="text-foreground block truncate text-sm font-medium">{project.name}</span>
        {comesOff && (
          <span className="text-muted-foreground block truncate text-xs">
            On {comesOff.name} now
          </span>
        )}
      </span>
    </label>
  );
}
