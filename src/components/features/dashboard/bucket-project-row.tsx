import Link from "next/link";
import type { BucketProject, ProgressBucketId } from "@/types/dashboard";
import { PartsOutProgress, PartsOutSummary } from "@/components/features/charts/parts-out-progress";
import { CoverPlaceholder } from "@/components/features/gallery/cover-placeholder";
import { getObjectPositionStyle } from "@/lib/utils/focal-point";

interface BucketProjectRowProps {
  project: BucketProject;
  imageUrl: string | null;
  bucketId: ProgressBucketId;
}

// Per-bucket progress colors: amber/sky/violet are intentional palette choices with
// no single semantic role — only stone-* and emerald-* replaced with tokens.
const BUCKET_BAR_COLORS: Record<ProgressBucketId, string> = {
  unstarted: "bg-muted-foreground/30",
  "0-25": "bg-amber-400 dark:bg-amber-500",
  "25-50": "bg-progress",
  "50-75": "bg-sky-400 dark:bg-sky-500",
  "75-100": "bg-violet-400 dark:bg-violet-500",
};

export function BucketProjectRow({ project, imageUrl, bucketId }: BucketProjectRowProps) {
  const barColor = BUCKET_BAR_COLORS[bucketId];
  // Nothing stitched yet shows no bar, on a SAL as on any other project
  const partsOut = project.partsOut?.percent ? project.partsOut : null;
  const progressPercent = Math.min(100, Math.max(0, project.progressPercent));

  return (
    <Link
      href={`/charts/${project.chartId}`}
      className="group border-border hover:bg-muted/50 flex items-center gap-3 border-t px-5 py-3 transition-colors"
    >
      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={project.projectName}
            loading="lazy"
            className="h-full w-full object-cover"
            style={getObjectPositionStyle(project.focalPointX, project.focalPointY)}
          />
        ) : (
          <CoverPlaceholder status={project.status} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-heading group-hover:text-primary truncate text-sm font-semibold transition-colors">
          {project.projectName}
        </p>
        {project.designerName && (
          <p className="text-muted-foreground truncate text-xs">{project.designerName}</p>
        )}
        {project.partsLine && (
          <p className="text-muted-foreground truncate text-xs">{project.partsLine}</p>
        )}
        {partsOut && <PartsOutSummary partsOut={partsOut} className="md:hidden" />}
      </div>

      {partsOut && (
        <PartsOutProgress
          partsOut={partsOut}
          size="row"
          className="hidden w-28 shrink-0 md:block"
        />
      )}
      {!partsOut && bucketId !== "unstarted" && (
        <div className="hidden w-[100px] shrink-0 md:block">
          <div className="flex items-center gap-2">
            <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
              <div
                className={`h-full rounded-full ${barColor}`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-muted-foreground font-mono text-[11px] font-medium tabular-nums">
              {progressPercent}%
            </span>
          </div>
        </div>
      )}

      <div className="hidden min-w-20 shrink-0 text-right sm:block">
        <p className="text-foreground text-xs tabular-nums">
          {project.stitchesCompleted.toLocaleString()}/{project.totalStitches.toLocaleString()}
        </p>
        <p className="text-muted-foreground text-[10px]">stitches</p>
      </div>

      <div className="hidden min-w-[90px] shrink-0 text-right md:block">
        {project.lastSessionDate ? (
          <p className="text-muted-foreground text-xs">{project.stitchingDays} stitching days</p>
        ) : (
          <p className="text-muted-foreground/70 text-xs">Not started</p>
        )}
      </div>
    </Link>
  );
}
