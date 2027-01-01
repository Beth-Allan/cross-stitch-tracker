"use client";

import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { getTakingOut, takeOutOfSharedProjects } from "@/lib/actions/shared-project-actions";
import { nameList } from "@/lib/utils/shared-projects";
import type { TakingOut } from "@/types/shared-projects";
import { StoppingDialog } from "./stopping-dialog";

interface TakeOutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sharedProjects: { id: string; name: string };
  project: { id: string; name: string };
}

/** Asks before one project leaves its shared projects, with what goes with it and what stays. */
export function TakeOutDialog({ open, onOpenChange, sharedProjects, project }: TakeOutDialogProps) {
  return (
    <StoppingDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Take ${project.name} out of ${sharedProjects.name}?`}
      read={() => getTakingOut(sharedProjects.id, project.id)}
      write={() => takeOutOfSharedProjects(sharedProjects.id, project.id)}
      confirm="Take out"
      confirming="Taking out..."
    >
      {({ takingOut }: { takingOut: TakingOut }) => (
        <>
          <p>{ownListAgain(project.name, takingOut)}</p>
          <p>
            {nameList(takingOut.others)}{" "}
            {takingOut.others.length === 1
              ? "goes on sharing, and its"
              : "go on sharing, and their"}{" "}
            need is worked out again without {project.name}.
          </p>
          <p>
            {takingOut.hasFabric
              ? `${project.name} stays on the fabric it is on.`
              : "Fabric doesn't change."}
          </p>
          {takingOut.rows.length > 0 && <Split name={project.name} takingOut={takingOut} />}
        </>
      )}
    </StoppingDialog>
  );
}

function ownListAgain(name: string, { ticked, isMixed }: TakingOut): string {
  const again = `${name} gets a supply list of its own again`;
  if (ticked === 0) return `${again}, with no colours on it yet.`;
  const [one, many] = isMixed ? ["supply", "supplies"] : ["colour", "colours"];
  return ticked === 1
    ? `${again}: the 1 ${one} ticked for it, with its own need.`
    : `${again}: the ${ticked} ${many} ticked for it, each with its own need.`;
}

const AMOUNT = "w-20 py-2 pl-3 text-right align-middle last:w-16 last:pr-3";

function Split({ name, takingOut }: { name: string; takingOut: TakingOut }) {
  return (
    <>
      <div className="border-border max-h-72 overflow-y-auto rounded-lg border">
        <table className="w-full table-fixed">
          <thead className="bg-muted/50 text-muted-foreground border-border border-b text-[11px] font-semibold tracking-wider uppercase">
            <tr>
              <th scope="col" className="py-2 pl-3 text-left align-middle">
                {takingOut.isMixed ? "Supplies you have" : "Thread you have"}
              </th>
              <th scope="col" className={AMOUNT}>
                <span className="line-clamp-2">With {name}</span>
              </th>
              <th scope="col" className={AMOUNT}>
                Stays
              </th>
            </tr>
          </thead>
          <tbody className="divide-border/60 divide-y">
            {takingOut.rows.map((row) => (
              <tr key={row.id}>
                <td className="py-2 pl-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <ColorSwatch hexColor={row.hexColor} size="sm" />
                    <span className="min-w-0">
                      <span className="font-medium">{row.label}</span>{" "}
                      <span className="text-muted-foreground text-xs">{row.name}</span>
                    </span>
                  </span>
                </td>
                <td className={`${AMOUNT} font-mono tabular-nums`}>{row.goes}</td>
                <td className={`${AMOUNT} font-mono tabular-nums`}>{row.stays}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted-foreground text-xs">
        {takingOut.isMixed
          ? "Supplies stay counted where they are recorded now"
          : "Thread stays counted where it is recorded now"}
        , so the split can come out uneven. You can change {name}&apos;s Have afterwards.
      </p>
    </>
  );
}
