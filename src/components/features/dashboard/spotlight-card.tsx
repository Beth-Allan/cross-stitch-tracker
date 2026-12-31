"use client";

import { useState, useTransition } from "react";
import { Sparkles, ArrowRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { SpotlightProject } from "@/types/dashboard";
import { cn } from "@/lib/utils";
import { getObjectPositionStyle } from "@/lib/utils/focal-point";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { CoverPlaceholder } from "@/components/features/gallery/cover-placeholder";
import { PartsOutProgress } from "@/components/features/charts/parts-out-progress";
import { StatusBadge } from "@/components/features/charts/status-badge";
import { getSpotlightProject } from "@/lib/actions/dashboard-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";

interface SpotlightCardProps {
  project: SpotlightProject | null;
  imageUrl: string | null;
}

/**
 * Featured project card with 2-column layout and shuffle action.
 * Calls getSpotlightProject server action to load a new random project.
 */
export function SpotlightCard({
  project: initialProject,
  imageUrl: initialImageUrl,
}: SpotlightCardProps) {
  const [project, setProject] = useState(initialProject);
  const [imageUrl, setImageUrl] = useState(initialImageUrl);
  const [isPending, startTransition] = useTransition();

  if (!project) return null;

  // Nothing stitched yet shows no bar, on a SAL as on any other project
  const partsOut = project.partsOut?.percent ? project.partsOut : null;
  const isInProgress = project.status === "IN_PROGRESS" || project.status === "ON_HOLD";

  function handleShuffle() {
    startTransition(async () => {
      try {
        const newProject = await getSpotlightProject();
        if (!newProject) {
          toast.message("No other projects to spotlight right now.");
          return;
        }
        setProject(newProject);
        const key = newProject.coverThumbnailUrl ?? newProject.coverImageUrl;
        if (key) {
          const urls = await getPresignedImageUrls([key]);
          setImageUrl(urls[key] ?? null);
        } else {
          setImageUrl(null);
        }
      } catch (error) {
        console.error("Spotlight shuffle failed:", error);
        toast.error("Could not load a new spotlight project. Try again.");
      }
    });
  }

  return (
    <div className="border-border bg-card relative overflow-hidden rounded-2xl border shadow-sm">
      <div
        className={cn(
          "grid min-h-[260px] grid-cols-1 md:grid-cols-[320px_1fr]",
          // The second bar needs the room: at 300px the buttons under it are cut off
          !partsOut && "max-h-[300px]",
        )}
      >
        <div className="bg-muted relative overflow-hidden max-md:hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={project.projectName}
              loading="lazy"
              className={cn(
                "h-full w-full object-cover",
                // With no height limit, a tall cover would stretch the card
                partsOut && "absolute inset-0",
              )}
              style={getObjectPositionStyle(project.focalPointX, project.focalPointY)}
            />
          ) : (
            <CoverPlaceholder status={project.status} />
          )}
        </div>

        <div className="flex flex-col justify-center gap-3 p-7 md:p-8">
          {
            // amber is an intentional decorative accent (no semantic token equivalent)
          }
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-400" strokeWidth={2} />
            <span className="text-[11px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-400">
              Rediscover This One
            </span>
          </div>

          <h3 className="font-heading text-foreground text-2xl leading-tight font-bold">
            {project.projectName}
          </h3>

          <div className="flex flex-wrap items-center gap-3">
            {project.designerName && (
              <span className="text-muted-foreground text-sm">{project.designerName}</span>
            )}
            <StatusBadge status={project.status} />
          </div>

          <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-sm">
            <span>{project.totalStitches.toLocaleString()} stitches</span>
            {project.partsLine && <span>{project.partsLine}</span>}
          </div>

          {project.genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {project.genres.slice(0, 4).map((g) => (
                <span
                  key={g}
                  className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-[11px]"
                >
                  {g}
                </span>
              ))}
            </div>
          )}

          {partsOut && <PartsOutProgress partsOut={partsOut} size="card" />}

          {!partsOut && isInProgress && project.progressPercent > 0 && (
            <div className="flex items-center gap-2.5">
              <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full rounded-full"
                  style={{ width: `${project.progressPercent}%` }}
                />
              </div>
              <span className="text-primary font-mono text-sm font-medium tabular-nums">
                {project.progressPercent}%
              </span>
            </div>
          )}

          <div className="mt-1 flex flex-wrap gap-2.5">
            <LinkButton
              href={`/charts/${project.chartId}`}
              className="h-auto gap-2 rounded-xl px-5 py-2.5 font-semibold"
            >
              Check It Out
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </LinkButton>
            <Button
              onClick={handleShuffle}
              disabled={isPending}
              variant="outline"
              className="h-auto gap-2 rounded-xl px-5 py-2.5 font-semibold"
              aria-label="Shuffle spotlight project"
            >
              <RefreshCw className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`} strokeWidth={2} />
              Shuffle Spotlight
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
