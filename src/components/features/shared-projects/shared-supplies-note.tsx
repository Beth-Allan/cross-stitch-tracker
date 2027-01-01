import Link from "next/link";
import { Link2 } from "lucide-react";
import { sharedProjectsPath } from "@/lib/utils/shared-projects";
import type { SharedProjects } from "@/types/shared-projects";
import { nameList } from "./stopping-dialog";

/** Says once, at the top of a shared project's Supplies tab, which of its numbers are shared. */
export function SharedSuppliesNote({
  shared,
  projectId,
}: {
  shared: SharedProjects;
  projectId: string;
}) {
  const others = shared.projects.filter(({ id }) => id !== projectId).map(({ name }) => name);
  const all = others.length === 1 ? "both" : `all ${others.length + 1}`;

  return (
    <div className="border-border bg-card flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border p-3">
      <Link2 aria-hidden="true" className="text-muted-foreground size-4" />
      <p className="text-foreground min-w-0 flex-1 basis-56 text-sm wrap-anywhere">
        {others.length === 0
          ? "No other project shares these supplies yet."
          : `Need and Have are shared with ${nameList(others)}. A number typed here changes for ${all}.`}{" "}
        Stitches are this project&apos;s own.
      </p>
      <Link
        href={sharedProjectsPath(shared.id)}
        className="text-primary focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md text-sm font-medium wrap-anywhere outline-none hover:underline focus-visible:ring-2 md:min-h-6"
      >
        Open {shared.name}
      </Link>
    </div>
  );
}
