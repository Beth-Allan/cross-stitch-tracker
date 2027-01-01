import { Link2 } from "lucide-react";
import { KitUpFirstBag } from "@/components/features/charts/kit-up-first-bag";
import { StatusBadge } from "@/components/features/charts/status-badge";
import { SmallCover } from "@/components/features/shared-projects/small-cover";
import { projectCount } from "@/lib/utils/shared-projects";
import type { SharedShoppingEntry } from "@/types/dashboard";
import { EntryRow, EntrySection } from "./entry-row";

interface SharedEntryRowProps {
  entry: SharedShoppingEntry;
  imageUrls: Record<string, string>;
  /** What the row says is left to buy */
  leftToBuy: string | null;
  isSelected: boolean;
  onToggle: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  /** Their shared supplies and missing fabric */
  children: React.ReactNode;
}

/** Shared projects as one thing to shop for, with each one's own "Kit up first" once it is open. */
export function SharedEntryRow({
  entry: { name, projects },
  imageUrls,
  leftToBuy,
  children,
  ...row
}: SharedEntryRowProps) {
  return (
    <EntryRow
      {...row}
      name={name}
      cover={
        <span className="flex size-10 shrink-0 overflow-hidden rounded">
          {projects.map(({ id, coverKey, status }) => (
            <SmallCover
              key={id}
              url={imageUrls[coverKey ?? ""] ?? null}
              status={status}
              className="h-full min-w-0 flex-1 rounded-none [&_svg]:hidden"
            />
          ))}
        </span>
      }
      details={
        <>
          <span className="bg-muted text-muted-foreground inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
            <Link2 aria-hidden="true" className="size-3" />
            {projectCount(projects.length)}
          </span>
          <span className="wrap-anywhere">
            {projects.map((project) => project.name).join(", ")}
          </span>
          {leftToBuy && (
            <>
              <span aria-hidden="true">·</span>
              <span>{leftToBuy}</span>
            </>
          )}
        </>
      }
    >
      <EntrySection label={`Projects (${projects.length})`}>
        <ul aria-label="The projects">
          {projects.map((project) => (
            <li key={project.id} className="flex min-h-11 items-center gap-2">
              <span className="text-foreground min-w-0 truncate text-sm font-medium">
                {project.name}
              </span>
              <StatusBadge status={project.status} />
              {project.canKitUpFirst && (
                <KitUpFirstBag
                  chartId={project.chartId}
                  chartName={project.name}
                  marked={project.kitUpFirst}
                  className="-mr-2 ml-auto shrink-0"
                />
              )}
            </li>
          ))}
        </ul>
      </EntrySection>
      {children}
    </EntryRow>
  );
}
