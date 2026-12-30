"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowUpDown } from "lucide-react";
import type { WhatsNextProject } from "@/types/session";
import { KitUpFirstBag } from "@/components/features/charts/kit-up-first-bag";
import { StartNextStar } from "@/components/features/charts/start-next-star";
import { StatusBadge } from "@/components/features/charts/status-badge";
import { useSteadyImageUrl } from "@/components/hooks/use-steady-image-url";
import { NOT_STARTED_STATUSES } from "@/lib/utils/status";
import { CoverPlaceholder } from "@/components/features/gallery/cover-placeholder";

type WhatsNextSort = "kitting" | "oldest" | "newest" | "largest" | "smallest";

const SORT_OPTIONS: { value: WhatsNextSort; label: string }[] = [
  { value: "kitting", label: "Kitting Readiness" },
  { value: "oldest", label: "Oldest First" },
  { value: "newest", label: "Newest First" },
  { value: "largest", label: "Largest First" },
  { value: "smallest", label: "Smallest First" },
];

function sortProjects(projects: WhatsNextProject[], sort: WhatsNextSort): WhatsNextProject[] {
  const sorted = [...projects];
  switch (sort) {
    case "kitting":
      // Default server ranking: wantToStartNext, then kitting% desc, then dateAdded asc
      sorted.sort((a, b) => {
        if (a.wantToStartNext !== b.wantToStartNext) return a.wantToStartNext ? -1 : 1;
        if (a.kittingPercent !== b.kittingPercent) return b.kittingPercent - a.kittingPercent;
        return a.dateAdded.getTime() - b.dateAdded.getTime();
      });
      break;
    case "oldest":
      sorted.sort((a, b) => a.dateAdded.getTime() - b.dateAdded.getTime());
      break;
    case "newest":
      sorted.sort((a, b) => b.dateAdded.getTime() - a.dateAdded.getTime());
      break;
    case "largest":
      sorted.sort((a, b) => b.totalStitches - a.totalStitches);
      break;
    case "smallest":
      sorted.sort((a, b) => a.totalStitches - b.totalStitches);
      break;
  }
  return sorted;
}

function CardCover({ project, url }: { project: WhatsNextProject; url: string | null }) {
  const src = useSteadyImageUrl(url);
  if (!src) return <CoverPlaceholder status={project.status} />;
  return (
    <img
      src={src}
      alt={project.chartName}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      loading="lazy"
    />
  );
}

function WhatsNextCard({
  project,
  imageUrls,
}: {
  project: WhatsNextProject;
  imageUrls: Record<string, string>;
}) {
  const thumbnailUrl = project.coverThumbnailUrl
    ? (imageUrls[project.coverThumbnailUrl] ?? null)
    : null;

  const kittingLabel =
    project.kittingPercent === 100
      ? "Fully kitted"
      : project.kittingPercent === 0
        ? "Not kitted"
        : "Kitting";

  return (
    <div className="border-border bg-card group overflow-hidden rounded-lg border transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative">
        <Link
          href={`/charts/${project.chartId}`}
          className="block"
          tabIndex={-1}
          aria-hidden="true"
        >
          <div className="relative aspect-[4/3] overflow-hidden">
            <CardCover project={project} url={thumbnailUrl} />

            <div className="absolute top-3 right-3">
              <StatusBadge status={project.status} />
            </div>
          </div>
        </Link>
        <div className="absolute top-1.5 left-1.5 flex">
          {NOT_STARTED_STATUSES.includes(project.status) && (
            <StartNextStar
              chartId={project.chartId}
              chartName={project.chartName}
              marked={project.wantToStartNext}
              variant="cover"
            />
          )}
          {project.canKitUpFirst && (
            <KitUpFirstBag
              chartId={project.chartId}
              chartName={project.chartName}
              marked={project.kitUpFirst}
              variant="cover"
            />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5 p-4">
        <Link
          href={`/charts/${project.chartId}`}
          className="font-heading text-foreground group-hover:text-primary text-sm leading-snug font-semibold transition-colors"
        >
          {project.chartName}
        </Link>
        {project.designerName && (
          <p className="text-muted-foreground text-xs">{project.designerName}</p>
        )}
        <p className="text-muted-foreground/70 text-xs">
          {project.totalStitches.toLocaleString()} stitches
        </p>
        {project.partsLine && (
          <p className="text-muted-foreground/70 text-xs">{project.partsLine}</p>
        )}

        <div className="mt-1 flex items-center gap-2">
          <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
            <div
              data-testid={`kitting-bar-${project.chartId}`}
              className={`h-full rounded-full ${
                project.kittingPercent === 100 ? "bg-progress" : "bg-[var(--status-kitting-dot)]"
              }`}
              style={{ width: `${project.kittingPercent}%` }}
            />
          </div>
          <span className="text-muted-foreground font-mono text-xs tabular-nums">
            {project.kittingPercent}%
          </span>
        </div>
        <p className="text-muted-foreground/70 text-xs">{kittingLabel}</p>
      </div>
    </div>
  );
}

interface WhatsNextTabProps {
  projects: WhatsNextProject[];
  imageUrls: Record<string, string>;
}

function CardGrid({ projects, imageUrls }: WhatsNextTabProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
      {projects.map((project) => (
        <WhatsNextCard key={project.chartId} project={project} imageUrls={imageUrls} />
      ))}
    </div>
  );
}

export function WhatsNextTab({ projects, imageUrls }: WhatsNextTabProps) {
  const [sort, setSort] = useState<WhatsNextSort>("kitting");
  const [toStart, toKit] = useMemo(() => {
    const sorted = sortProjects(projects, sort);
    return [sorted.filter((p) => p.list === "start"), sorted.filter((p) => p.list === "kit")];
  }, [projects, sort]);

  if (projects.length === 0) {
    return (
      <div className="text-muted-foreground py-12 text-center text-sm">
        No projects queued up. Star a chart you want to start next, or click its bag to kit it up
        first, to see it here. Charts at least 90% kitted show up on their own.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {toStart.length > 0 && (
          <p className="text-muted-foreground text-sm">
            {toStart.length} project{toStart.length !== 1 ? "s" : ""} ready or getting ready to
            stitch
          </p>
        )}
        <div className="ml-auto flex items-center gap-2">
          <ArrowUpDown className="text-muted-foreground h-4 w-4" strokeWidth={1.5} />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as WhatsNextSort)}
            aria-label="Sort projects by"
            className="border-border bg-card text-foreground cursor-pointer rounded-lg border px-3 py-1.5 text-sm"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {toStart.length > 0 && <CardGrid projects={toStart} imageUrls={imageUrls} />}

      {toKit.length > 0 && (
        <section aria-labelledby="kit-up-first-heading" className="flex flex-col gap-3">
          <h2
            id="kit-up-first-heading"
            className="font-heading text-foreground text-lg font-semibold"
          >
            Kit up first
          </h2>
          <CardGrid projects={toKit} imageUrls={imageUrls} />
        </section>
      )}
    </div>
  );
}
