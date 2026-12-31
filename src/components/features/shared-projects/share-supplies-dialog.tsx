"use client";

import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { FormField } from "@/components/features/charts/form-primitives/form-field";
import {
  usePartWrite,
  type PartWrite,
} from "@/components/features/charts/project-detail/use-part-write";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  addToSharedProjects,
  getProjectsToShare,
  startSharedProjects,
} from "@/lib/actions/shared-project-actions";
import { cn } from "@/lib/utils";
import { searchText } from "@/lib/utils/search-text";
import { projectCount } from "@/lib/utils/shared-projects";
import { STATUS_CONFIG } from "@/lib/utils/status";
import { MAX_SHARED_NAME_LENGTH } from "@/lib/validations/shared-projects";
import type { ProjectToShare } from "@/types/shared-projects";
import { SmallCover } from "./small-cover";

const LIST_FAILED = "Couldn't load your projects. Please try again.";

/** Start new shared projects from one of hers, or add to ones she has. */
type Target = { startFrom: string } | { addTo: string };

interface ShareSuppliesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: Target;
  /** Runs once they share, with the shared projects' id */
  onDone?: (sharedProjectsId: string) => void;
}

export function ShareSuppliesDialog({
  open,
  onOpenChange,
  target,
  onDone,
}: ShareSuppliesDialogProps) {
  const write = usePartWrite();
  const handleOpenChange = write.guardClose(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share supplies with other projects</DialogTitle>
          <DialogDescription>
            Each project stays its own, with its own chart, status and sessions. Their supply lists
            become one, bought and ticked once. Nothing you have ticked is lost.
          </DialogDescription>
        </DialogHeader>
        <ShareSuppliesForm
          target={target}
          write={write}
          onCancel={() => handleOpenChange(false)}
          onSaved={(sharedProjectsId) => {
            onOpenChange(false);
            onDone?.(sharedProjectsId);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Her projects, read when the box opens. `projects` is null until they come. */
function useProjectsToShare() {
  const [projects, setProjects] = useState<ProjectToShare[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isClosed = false;
    async function load() {
      try {
        const result = await getProjectsToShare();
        if (isClosed) return;
        if (result.success) setProjects(result.projects);
        else setError(result.error);
      } catch (err) {
        console.error("ShareSuppliesDialog load failed:", err);
        if (!isClosed) setError(LIST_FAILED);
      }
    }
    void load();
    return () => {
      isClosed = true;
    };
  }, []);

  return { projects, error };
}

/** Its own component so that closing the box, which unmounts it, clears the ticks and the search. */
function ShareSuppliesForm({
  target,
  write,
  onCancel,
  onSaved,
}: {
  target: Target;
  write: PartWrite;
  onCancel: () => void;
  onSaved: (sharedProjectsId: string) => void;
}) {
  const id = useId();
  const startFrom = "startFrom" in target ? target.startFrom : null;
  const { projects, error: listError } = useProjectsToShare();
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  // In the order ticked, which is the order they join in
  const [ticked, setTicked] = useState<string[]>([]);
  const { error, isPending, run } = write;

  const projectIds = startFrom === null ? ticked : [startFrom, ...ticked];
  const thisProject = projects?.find((project) => project.id === startFrom);
  const query = searchText(search);
  const others = projects?.filter(
    (project) => project.id !== startFrom && searchText(project.name).includes(query),
  );

  function toggle(projectId: string) {
    setTicked((prev) =>
      prev.includes(projectId) ? prev.filter((each) => each !== projectId) : [...prev, projectId],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if ("addTo" in target) {
      run(
        () => addToSharedProjects(target.addTo, { projectIds }),
        () => onSaved(target.addTo),
      );
      return;
    }
    run(
      () => startSharedProjects({ name, projectIds }),
      (result) => onSaved(result.sharedProjectsId),
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
      {startFrom !== null && (
        <FormField label="Name" htmlFor={`${id}-name`} hint="What you call them together.">
          <Input
            id={`${id}-name`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_SHARED_NAME_LENGTH}
            aria-describedby={`${id}-name-hint`}
          />
        </FormField>
      )}

      <FormField label="Projects to share with" htmlFor={`${id}-search`}>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
          />
          <Input
            id={`${id}-search`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            // Enter here is the end of a search, not of the form
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            placeholder="Search your projects"
            aria-label="Search your projects"
            className="pl-8"
          />
        </div>
        <div className="border-border divide-border mt-2 max-h-72 divide-y overflow-y-auto rounded-lg border">
          {listError && (
            <p role="alert" className="text-destructive px-3 py-4 text-center text-sm">
              {listError}
            </p>
          )}
          {!projects && !listError && (
            <p role="status" className="text-muted-foreground px-3 py-4 text-center text-sm">
              Loading your projects…
            </p>
          )}
          {thisProject && <ProjectRow project={thisProject} note="This project" isTicked />}
          {others?.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              note={project.whyNot}
              isTicked={ticked.includes(project.id)}
              onToggle={() => toggle(project.id)}
            />
          ))}
          {others?.length === 0 && query !== "" && (
            <p className="text-muted-foreground px-3 py-4 text-center text-sm">
              No matching projects found
            </p>
          )}
        </div>
      </FormField>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending || !projects || projectIds.length === 0}>
          {isPending ? "Sharing..." : `Share ${projectCount(projectIds.length)}`}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ProjectRow({
  project,
  note,
  isTicked,
  onToggle,
}: {
  project: ProjectToShare;
  /** Shown in place of its status, on a row she cannot change */
  note: string | null;
  isTicked: boolean;
  onToggle?: () => void;
}) {
  const isFixed = note !== null;

  return (
    <label className={cn("flex min-h-11 items-center gap-3 px-3 py-2", isFixed && "opacity-60")}>
      <input
        type="checkbox"
        checked={isTicked}
        disabled={isFixed}
        onChange={onToggle}
        className="border-border accent-primary size-4 shrink-0 rounded"
      />
      <SmallCover url={project.coverUrl} status={project.status} className="size-9" />
      <span className="min-w-0 flex-1">
        <span className="text-foreground block truncate text-sm font-medium">{project.name}</span>
        <span className="text-muted-foreground block text-xs">
          {note ?? STATUS_CONFIG[project.status].label}
        </span>
      </span>
    </label>
  );
}
