"use client";

import { HeroCoverBanner } from "./hero-cover-banner";
import { HeroStatusBadge } from "./hero-status-badge";
import { HeroKebabMenu } from "./hero-kebab-menu";
import { KitUpFirstBag } from "@/components/features/charts/kit-up-first-bag";
import { StartNextStar } from "@/components/features/charts/start-next-star";
import { PartsOutHeadline } from "@/components/features/charts/parts-out-progress";
import { SizeBadge } from "@/components/features/charts/size-badge";
import { BackToGalleryLink } from "@/components/features/charts/back-to-gallery-link";
import { LinkButton } from "@/components/ui/link-button";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { NOT_STARTED_STATUSES } from "@/lib/utils/status";
import { chartTotal, measurableStitches } from "@/lib/utils/size-category";
import { formatNumber } from "@/lib/utils/format-number";
import { seriesLabel } from "@/lib/utils/series-label";
import { partsOut } from "@/lib/utils/parts-out";
import { calculateProgressPercent } from "@/lib/utils/progress";
import type { ProjectStatus } from "@/generated/prisma/client";
import type { ChartWithProject } from "@/types/chart";

/** Statuses that show a progress percentage in the hero metadata */
const PROGRESS_STATUSES = new Set<ProjectStatus>(["IN_PROGRESS", "ON_HOLD", "FINISHED", "FFO"]);

/** Celebration ring classes per status */
function getCelebrationClasses(status: ProjectStatus): string {
  switch (status) {
    case "FINISHED":
      return "ring-2 ring-violet-200 dark:ring-violet-800";
    case "FFO":
      return "ring-2 ring-rose-200 dark:ring-rose-800";
    default:
      return "";
  }
}

interface ProjectDetailHeroProps {
  chart: ChartWithProject;
  imageUrls: Record<string, string>;
  /** Something it needs is not in hand yet. False when its supplies could not be read. */
  canKitUpFirst?: boolean;
  onStatusChange?: (status: ProjectStatus) => void;
  onAddParts?: () => void;
  onShareSupplies?: () => void;
  onStopSharing?: () => void;
}

/**
 * Project detail hero section.
 * Composes cover banner, metadata, interactive status badge, edit button, and kebab menu.
 * Celebrates FINISHED/FFO with ring accents per UI-SPEC.
 */
export function ProjectDetailHero({
  chart,
  imageUrls,
  canKitUpFirst = false,
  onStatusChange,
  onAddParts,
  onShareSupplies,
  onStopSharing,
}: ProjectDetailHeroProps) {
  const project = chart.project;
  const status = project?.status ?? "UNSTARTED";
  const total = chartTotal(chart, project);
  const measurable = measurableStitches(total);

  const coverImageUrl = imageUrls[chart.coverImageUrl ?? ""] ?? null;

  const showProgress = project && PROGRESS_STATUSES.has(status);
  const progressPercent =
    showProgress && measurable > 0
      ? calculateProgressPercent(project.stitchesCompleted, measurable)
      : null;
  const out = partsOut(chart, project);

  const designerAndSeries = [
    chart.designer && `Designer: ${chart.designer.name}`,
    chart.series && seriesLabel(chart.series.name),
  ]
    .filter(Boolean)
    .join(" \u00B7 ");

  return (
    <div className={cn("space-y-4 rounded-lg", getCelebrationClasses(status))}>
      <HeroCoverBanner
        imageUrl={coverImageUrl}
        chartName={chart.name}
        chartId={chart.id}
        focalPointX={chart.focalPointX}
        focalPointY={chart.focalPointY}
      />

      <div className="flex items-center justify-between">
        <BackToGalleryLink />
        <div className="flex items-center gap-2">
          <LinkButton href={`/charts/${chart.id}/edit`} variant="outline" size="sm">
            <Pencil className="size-4" data-icon="inline-start" />
            Edit
          </LinkButton>
          <HeroKebabMenu
            chartId={chart.id}
            chartName={chart.name}
            onAddParts={onAddParts}
            onShareSupplies={onShareSupplies}
            onStopSharing={onStopSharing}
          />
        </div>
      </div>

      <h1 className="font-heading text-foreground text-2xl font-semibold lg:text-3xl">
        {chart.name}
      </h1>

      {designerAndSeries && <p className="text-muted-foreground text-base">{designerAndSeries}</p>}

      <div className="flex flex-wrap items-center gap-3">
        {project && (
          <HeroStatusBadge
            chartId={chart.id}
            currentStatus={status}
            onStatusChange={onStatusChange}
          />
        )}

        {project && NOT_STARTED_STATUSES.includes(status) && (
          <StartNextStar
            chartId={chart.id}
            chartName={chart.name}
            marked={project.wantToStartNext}
            variant="labelled"
          />
        )}

        {project && canKitUpFirst && (
          <KitUpFirstBag
            chartId={chart.id}
            chartName={chart.name}
            marked={project.kitUpFirst}
            variant="labelled"
          />
        )}

        {total.count > 0 && (
          <span className="text-muted-foreground text-sm">
            Stitch Count: {formatNumber(total.count)}
            {total.approximate && " (approx.)"}
          </span>
        )}

        <SizeBadge total={total} />

        {out && <PartsOutHeadline partsOut={out} className="text-sm" />}

        {progressPercent !== null && (
          <span className="text-muted-foreground text-sm">
            {progressPercent}%{out && " of the whole design"}
          </span>
        )}
      </div>
    </div>
  );
}
