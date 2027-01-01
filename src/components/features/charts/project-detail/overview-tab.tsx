import Link from "next/link";
import {
  Scissors,
  BookOpen,
  Calendar,
  Settings,
  CheckCircle,
  ClipboardList,
  Check,
  X,
} from "lucide-react";
import { InfoCard } from "@/components/features/charts/info-card";
import { DetailRow } from "@/components/features/charts/detail-row";
import { PartsOutProgress } from "@/components/features/charts/parts-out-progress";
import { ProgressBar } from "@/components/features/charts/progress-bar";
import { chartTotal, measurableStitches } from "@/lib/utils/size-category";
import { formatTimestamp } from "@/components/features/gallery/gallery-format";
import { formatNumber } from "@/lib/utils/format-number";
import { formatCalendarDate } from "@/lib/utils/calendar-date";
import { areSuppliesReady } from "@/lib/utils/kitting";
import { partsOut } from "@/lib/utils/parts-out";
import { suppliesToKit } from "./part-colours";
import { overviewSections, type OverviewSection } from "./types";
import type { ProjectDetailProps } from "./types";
import { ChartFileList } from "./chart-file-list";
import type { SharedSupplyRow } from "@/types/shared-projects";

function formatDateOnly(date: Date | null | undefined): string {
  if (!date) return "-";
  return formatCalendarDate(date);
}

/** A formal kit comes with its fabric and floss, so neither has to be recorded (KIT-008). */
const IN_THE_KIT = "Included in the kit";

interface OverviewTabProps {
  chart: ProjectDetailProps["chart"];
  supplies: ProjectDetailProps["supplies"];
  /** The one supply list its shared projects have, on a project that shares supplies */
  sharedSupplies?: SharedSupplyRow[] | null;
  /** null when the session query failed -- the auto-calculated note is then omitted, not faked */
  sessionCount: number | null;
  /** The first card, on a project that has parts */
  partsCard?: React.ReactNode;
  /** The last card, on a project that shares supplies */
  sharedCard?: React.ReactNode;
}

export function OverviewTab({
  chart,
  supplies,
  sharedSupplies = null,
  sessionCount,
  partsCard,
  sharedCard,
}: OverviewTabProps) {
  const project = chart.project;

  if (!project) {
    return (
      <div className="text-muted-foreground py-8 text-center">No project linked to this chart.</div>
    );
  }

  const total = chartTotal(chart, project);
  const measurable = measurableStitches(total);
  const out = partsOut(chart, project);

  const startingStitches = project.startingStitches;
  const untracked = project.parts.reduce((sum, part) => sum + part.untracked, 0);
  /** What "Completed" adds up, for its caption */
  const completedFrom = new Intl.ListFormat("en").format([
    `${sessionCount} session${sessionCount !== 1 ? "s" : ""}`,
    ...(startingStitches > 0
      ? [
          `${formatNumber(startingStitches)} starting ${startingStitches === 1 ? "stitch" : "stitches"}`,
        ]
      : []),
    ...(untracked > 0
      ? [`${formatNumber(untracked)} untracked ${untracked === 1 ? "stitch" : "stitches"}`]
      : []),
  ]);

  const sectionOrder = overviewSections(project.status, project.stitchesCompleted);

  const supplyCount = supplies
    ? supplies.threads.length + supplies.beads.length + supplies.specialty.length
    : 0;

  const sectionRenderers: Record<OverviewSection, () => React.ReactNode> = {
    progress: () => (
      <InfoCard key="progress" icon={Scissors} title="Stitching Progress">
        <div className="space-y-1">
          {out ? (
            <PartsOutProgress partsOut={out} className="mb-4" />
          ) : (
            <ProgressBar value={project.stitchesCompleted} max={measurable} className="mb-4" />
          )}
          <div>
            <DetailRow
              label="Completed"
              value={
                sessionCount !== null && sessionCount > 0 ? (
                  <span className="min-h-11 min-w-11 rounded px-1.5 py-0.5 font-mono tabular-nums">
                    {formatNumber(project.stitchesCompleted)} stitches
                  </span>
                ) : (
                  `${formatNumber(project.stitchesCompleted)} stitches`
                )
              }
            />
            {sessionCount !== null && sessionCount > 0 && (
              <p className="text-muted-foreground mt-0.5 ml-auto text-xs">
                Auto-calculated from {completedFrom}
              </p>
            )}
          </div>
          <DetailRow
            label="Remaining"
            value={`${formatNumber(Math.max(0, total.count - project.stitchesCompleted))} stitches`}
          />
          {project.startingStitches > 0 && (
            <DetailRow label="Starting Stitches" value={formatNumber(project.startingStitches)} />
          )}
        </div>
      </InfoCard>
    ),

    kitting: () => (
      <InfoCard key="kitting" icon={ClipboardList} title="Kitting Checklist">
        <div className="space-y-2">
          <KittingItem
            label="Fabric"
            ready={chart.isFormalKit || !!project.fabric}
            detail={
              project.fabric
                ? `${project.fabric.name} - ${project.fabric.count}ct (${project.fabric.brand.name})`
                : chart.isFormalKit
                  ? IN_THE_KIT
                  : "Not assigned"
            }
          />
          <KittingItem
            label="Digital Copy"
            ready={chart.files.length > 0}
            detail={
              chart.files.length > 0
                ? `${chart.files.length} file${chart.files.length !== 1 ? "s" : ""} attached`
                : "Not uploaded"
            }
          />
          <KittingItem
            label="Supplies"
            ready={
              supplies !== null &&
              areSuppliesReady(suppliesToKit(supplies, project, sharedSupplies), chart.isFormalKit)
            }
            detail={
              supplyCount > 0
                ? `${supplyCount} item${supplyCount !== 1 ? "s" : ""} linked`
                : chart.isFormalKit
                  ? IN_THE_KIT
                  : "None added"
            }
          />
        </div>
      </InfoCard>
    ),

    completion: () => (
      <InfoCard key="completion" icon={CheckCircle} title="Completion">
        <div>
          <DetailRow label="Total Stitches" value={`${formatNumber(total.count)} stitches`} />
          {project.finishDate && (
            <DetailRow label="Finished" value={formatDateOnly(project.finishDate)} />
          )}
          {project.ffoDate && <DetailRow label="FFO" value={formatDateOnly(project.ffoDate)} />}
          {project.startDate && project.finishDate && (
            <DetailRow
              label="Duration"
              value={formatDuration(project.startDate, project.finishDate)}
            />
          )}
        </div>
      </InfoCard>
    ),

    patternDetails: () => (
      <InfoCard key="patternDetails" icon={BookOpen} title="Pattern Details">
        <div>
          {total.count > 0 && (
            <DetailRow
              label="Stitch Count"
              value={`${formatNumber(total.count)}${total.approximate ? " (approx.)" : ""}`}
            />
          )}
          {(chart.stitchesWide ?? 0) > 0 && (chart.stitchesHigh ?? 0) > 0 && (
            <DetailRow
              label="Dimensions"
              value={`${chart.stitchesWide}w \u00D7 ${chart.stitchesHigh}h`}
            />
          )}
          {chart.designer && (
            <DetailRow
              label="Designer"
              value={
                <Link
                  href={`/designers/${chart.designer.id}`}
                  className="text-primary hover:underline"
                >
                  {chart.designer.name}
                </Link>
              }
            />
          )}
          {chart.series && (
            <DetailRow
              label="Series"
              value={
                <>
                  <Link
                    href={`/series/${chart.series.id}`}
                    className="text-primary hover:underline"
                  >
                    {chart.series.name}
                  </Link>
                  {chart.series.totalCount !== null && ` (${chart.series.totalCount} in series)`}
                </>
              }
            />
          )}
          {chart.genres.length > 0 && (
            <DetailRow label="Genres" value={chart.genres.map((g) => g.name).join(", ")} />
          )}
        </div>
      </InfoCard>
    ),

    dates: () => (
      <InfoCard key="dates" icon={Calendar} title="Dates">
        <div>
          <DetailRow label="Added" value={formatTimestamp(chart.dateAdded)} />
          {project.startDate && (
            <DetailRow label="Started" value={formatDateOnly(project.startDate)} />
          )}
          {project.finishDate && (
            <DetailRow label="Finished" value={formatDateOnly(project.finishDate)} />
          )}
          {project.ffoDate && <DetailRow label="FFO" value={formatDateOnly(project.ffoDate)} />}
        </div>
      </InfoCard>
    ),

    projectSetup: () => (
      <InfoCard key="projectSetup" icon={Settings} title="Project Setup">
        <div>
          {project.fabric && (
            <DetailRow
              label="Fabric"
              value={`${project.fabric.name} - ${project.fabric.count}ct (${project.fabric.brand.name})`}
            />
          )}
          {project.storageLocation && (
            <DetailRow label="Storage Location" value={project.storageLocation.name} />
          )}
          {project.stitchingApp && (
            <DetailRow label="Stitching App" value={project.stitchingApp.name} />
          )}
        </div>
      </InfoCard>
    ),
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {partsCard}
        {sectionOrder.map((section) => sectionRenderers[section]())}
        {sharedCard}
      </div>
      <ChartFileList chartId={chart.id} files={chart.files} />
    </div>
  );
}

function KittingItem({ label, ready, detail }: { label: string; ready: boolean; detail: string }) {
  return (
    <div className="flex items-center gap-2">
      {ready ? (
        <Check className="text-success h-4 w-4" />
      ) : (
        <X className="text-muted-foreground h-4 w-4" />
      )}
      <span className="text-sm font-medium">{label}</span>
      <span className="text-muted-foreground text-sm">{detail}</span>
    </div>
  );
}

function formatDuration(start: Date, end: Date): string {
  const startDate = start instanceof Date ? start : new Date(start);
  const endDate = end instanceof Date ? end : new Date(end);
  const days = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  if (days < 30) return `${days} day${days !== 1 ? "s" : ""}`;
  const months = Math.round(days / 30);
  return `${months} month${months !== 1 ? "s" : ""}`;
}
