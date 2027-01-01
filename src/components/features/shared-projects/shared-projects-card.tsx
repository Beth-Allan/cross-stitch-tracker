import Link from "next/link";
import { Link2 } from "lucide-react";
import { InfoCard } from "@/components/features/charts/info-card";
import { whatIsShared } from "@/lib/utils/shared-fabric";
import { sharedProjectsPath } from "@/lib/utils/shared-projects";
import type { SharedProjects } from "@/types/shared-projects";
import { SmallCover } from "./small-cover";
import { StatusLine } from "./status-line";

/** On a shared project's Overview: what they are called, and how the others are doing. */
export function SharedProjectsCard({
  shared,
  projectId,
  imageUrls,
}: {
  shared: SharedProjects;
  /** The project whose page this is on, left out of the rows */
  projectId: string;
  imageUrls: Record<string, string>;
}) {
  const others = shared.projects.filter((project) => project.id !== projectId);

  return (
    <InfoCard
      icon={Link2}
      title="Shared projects"
      action={
        <Link
          href={sharedProjectsPath(shared.id)}
          aria-label={`Open ${shared.name}`}
          className="text-primary focus-visible:ring-ring -my-3 inline-flex min-h-11 items-center rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 md:-my-0.5 md:min-h-6"
        >
          Open
        </Link>
      }
    >
      <p className="text-foreground text-sm font-medium wrap-anywhere">{shared.name}</p>
      <p className="text-muted-foreground text-xs">{whatIsShared(shared.projects)}</p>
      {others.length > 0 && (
        <ul aria-label="The other projects" className="mt-2">
          {others.map((project) => (
            <li
              key={project.id}
              className="border-border/60 flex items-center gap-3 border-b py-2.5 last:border-b-0"
            >
              <SmallCover
                url={imageUrls[project.coverKey ?? ""] ?? null}
                status={project.status}
                className="size-9"
              />
              <div className="min-w-0 flex-1">
                <p className="text-foreground truncate text-sm font-medium">{project.name}</p>
                <StatusLine status={project.status} />
              </div>
              <span className="text-muted-foreground font-mono text-sm tabular-nums">
                {project.percent}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </InfoCard>
  );
}
