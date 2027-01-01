"use client";

import { getStoppingSharing, stopSharing } from "@/lib/actions/shared-project-actions";
import { formatNumber } from "@/lib/utils/format-number";
import { nameList } from "@/lib/utils/shared-projects";
import type { StoppingSharing } from "@/types/shared-projects";
import { StoppingDialog } from "./stopping-dialog";

interface StopSharingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sharedProjects: { id: string; name: string };
  onDone?: () => void;
}

/** Asks before shared projects end for every project in them. */
export function StopSharingDialog({
  open,
  onOpenChange,
  sharedProjects: { id, name },
  onDone,
}: StopSharingDialogProps) {
  return (
    <StoppingDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Stop sharing ${name}?`}
      read={() => getStoppingSharing(id)}
      write={() => stopSharing(id)}
      onDone={onDone}
      confirm="Stop sharing"
      confirming="Stopping..."
    >
      {({ stopping }: { stopping: StoppingSharing }) => (
        <>
          <p>
            {nameList(stopping.projects)}{" "}
            {stopping.projects.length === 1
              ? "gets a supply list of its own again: the colours ticked for it, each with its own need."
              : "each get a supply list of their own again: the colours ticked for each, with its own need."}
          </p>
          <p>
            {stopping.isMixed
              ? "Supplies you have stay counted on the project they are recorded on now."
              : "Thread you have stays counted on the project it is recorded on now."}
            {stopping.unrecorded.length === 0 && " Nothing is lost."}
          </p>
          {stopping.unrecorded.map((supply) => (
            <p key={supply.id}>{noLongerRecorded(supply)}</p>
          ))}
          <p>A need you typed for them together is dropped.</p>
          <p>{fabricSentence(stopping)}</p>
          <p>The name {name} is deleted.</p>
        </>
      )}
    </StoppingDialog>
  );
}

function noLongerRecorded({ label, name, inHand, unit }: StoppingSharing["unrecorded"][number]) {
  const amount = `${formatNumber(inHand)} ${unit}${inHand === 1 ? "" : "s"}`;
  return `No project is ticked for ${label} ${name}, so its ${amount} will no longer be recorded.`;
}

function fabricSentence({ projects, hasFabric }: StoppingSharing): string {
  if (!hasFabric) return "Fabric doesn't change.";
  return projects.length === 1
    ? `${projects[0]} stays on the fabric it is on.`
    : "Each project stays on the fabric it is on.";
}
