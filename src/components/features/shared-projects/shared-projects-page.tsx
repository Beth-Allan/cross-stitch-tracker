import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ProgressBar } from "@/components/features/charts/progress-bar";
import { FINISHED_STATUSES } from "@/lib/utils/series-progress";
import { STATUS_CONFIG } from "@/lib/utils/status";
import type { SharedProject, SharedProjects, SharedSupplyRow } from "@/types/shared-projects";
import { SharedFabricCard } from "./shared-fabric-card";
import { SharedProjectsHeader } from "./shared-projects-header";
import { SharedSupplyTable } from "./shared-supply-table";
import { SmallCover } from "./small-cover";
import { StatusLine } from "./status-line";

/** The page shared projects have of their own. */
export function SharedProjectsPage({
  shared,
  supplies,
  imageUrls,
}: {
  shared: SharedProjects;
  supplies: SharedSupplyRow[];
  imageUrls: Record<string, string>;
}) {
  return (
    <div className="space-y-8">
      <SharedProjectsHeader
        id={shared.id}
        name={shared.name}
        projectCount={shared.projects.length}
      />
      <section>
        <h2 className="font-heading text-foreground mb-3 text-base font-semibold">Projects</h2>
        <ul className="grid grid-cols-1 gap-3 xl:grid-cols-3">
          {shared.projects.map((project) => (
            <li key={project.id} className="min-w-0">
              <ProjectCard project={project} coverUrl={imageUrls[project.coverKey ?? ""] ?? null} />
            </li>
          ))}
        </ul>
      </section>
      <SharedFabricCard
        sharedProjectsId={shared.id}
        projects={shared.projects}
        imageUrls={imageUrls}
      />
      <section>
        <h2 className="font-heading text-foreground mb-3 text-base font-semibold">Supplies</h2>
        <SharedSupplyTable
          sharedProjects={{ id: shared.id, name: shared.name }}
          supplies={supplies}
        />
      </section>
    </div>
  );
}

function ProjectCard({ project, coverUrl }: { project: SharedProject; coverUrl: string | null }) {
  const { chartId, name, status, percent } = project;

  return (
    <Link
      href={`/charts/${chartId}`}
      className="border-border bg-card hover:bg-muted/50 focus-visible:ring-ring flex items-center gap-3 rounded-xl border p-3 transition-colors outline-none focus-visible:ring-2"
    >
      <SmallCover url={coverUrl} status={status} className="size-12" />
      <div className="min-w-0 flex-1">
        <p className="text-foreground truncate text-sm font-semibold">{name}</p>
        <StatusLine status={status} />
        <ProgressBar
          value={percent}
          max={100}
          size="thin"
          color={FINISHED_STATUSES.has(status) ? STATUS_CONFIG[status].dotClass : undefined}
          className="mt-1.5"
        />
      </div>
      <ChevronRight aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
    </Link>
  );
}
