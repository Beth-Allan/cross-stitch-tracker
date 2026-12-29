"use client";

import { Fragment, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronUp,
  ChevronDown,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/features/charts/status-badge";
import { SizeBadge } from "@/components/features/charts/size-badge";
import { AddChartDialog } from "./add-chart-dialog";
import { RemoveChartDialog } from "./remove-chart-dialog";
import { SeriesFormModal } from "./series-form-modal";
import { DeleteConfirmationDialog } from "../designers/delete-confirmation-dialog";
import { deleteSeries } from "@/lib/actions/series-actions";
import { getEffectiveStitchCount } from "@/lib/utils/size-category";
import { formatNumber } from "@/lib/utils/format-number";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { getObjectPositionStyle } from "@/lib/utils/focal-point";
import type { ChartToAdd, SeriesDetail as SeriesDetailType, SeriesChart } from "@/types/series";

type ChartSortKey = "name" | "stitchCount" | "status";
type SortDir = "asc" | "desc";

const STATUS_ORDER: Record<string, number> = {
  IN_PROGRESS: 0,
  KITTING: 1,
  KITTED: 2,
  UNSTARTED: 3,
  ON_HOLD: 4,
  FINISHED: 5,
  FFO: 6,
};

interface SeriesDetailProps {
  series: SeriesDetailType;
  chartsToAdd: ChartToAdd[];
  imageUrls: Record<string, string>;
}

export function SeriesDetail({ series, chartsToAdd, imageUrls }: SeriesDetailProps) {
  const router = useRouter();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addChartOpen, setAddChartOpen] = useState(false);
  const [chartSort, setChartSort] = useState<{ key: ChartSortKey; dir: SortDir }>({
    key: "name",
    dir: "asc",
  });

  function handleSort(key: ChartSortKey) {
    setChartSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" },
    );
  }

  const sortedCharts = useMemo(() => {
    const result = [...series.charts];
    result.sort((a, b) => {
      const dir = chartSort.dir === "asc" ? 1 : -1;
      switch (chartSort.key) {
        case "name":
          return dir * a.name.localeCompare(b.name);
        case "stitchCount": {
          const aCount = getEffectiveStitchCount(
            a.stitchCount,
            a.stitchesWide,
            a.stitchesHigh,
          ).count;
          const bCount = getEffectiveStitchCount(
            b.stitchCount,
            b.stitchesWide,
            b.stitchesHigh,
          ).count;
          return dir * (aCount - bCount);
        }
        case "status": {
          const aOrd = a.status ? (STATUS_ORDER[a.status] ?? 99) : 99;
          const bOrd = b.status ? (STATUS_ORDER[b.status] ?? 99) : 99;
          return dir * (aOrd - bOrd);
        }
        default:
          return 0;
      }
    });
    return result;
  }, [series.charts, chartSort]);

  async function handleDelete() {
    try {
      const result = await deleteSeries(series.id);
      if (result.success) {
        toast.success("Series deleted");
        router.push("/series");
      } else {
        toast.error(result.error ?? "Couldn't delete series. Please try again.");
      }
    } catch (error) {
      console.error("SeriesDetail delete failed:", error);
      toast.error("Couldn't delete series. Please try again.");
    }
  }

  const { progress } = series;
  const progressPercent =
    progress.ownedCount > 0 ? Math.round((progress.finishedCount / progress.ownedCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <Link
        href="/series"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        Back to Series
      </Link>

      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-2xl font-semibold">{series.name}</h1>

          {series.designers.length > 0 && (
            <p className="text-muted-foreground mt-0.5 text-sm">
              by{" "}
              {series.designers.map((designer, i) => (
                <Fragment key={designer.id}>
                  {i > 0 && (i === series.designers.length - 1 ? " and " : ", ")}
                  <Link
                    href={`/designers/${designer.id}`}
                    className="text-primary hover:text-primary/80 transition-colors"
                  >
                    {designer.name}
                  </Link>
                </Fragment>
              ))}
            </p>
          )}

          {series.notes && (
            <p className="text-muted-foreground mt-2 text-sm">
              <span className="font-semibold">Notes: </span>
              <span className="whitespace-pre-line">{series.notes}</span>
            </p>
          )}
        </div>

        <div className="ml-4 flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="text-muted-foreground hover:text-foreground hover:bg-muted rounded-md p-1.5 transition-colors"
            aria-label="Edit series"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md p-1.5 transition-colors"
            aria-label="Delete series"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-muted-foreground shrink-0 text-sm">
            {progress.finishedCount} of {progress.ownedCount} finished
          </span>
        </div>
        {progress.totalCount !== null && (
          <p className="text-muted-foreground text-sm">
            {progress.ownedCount} of {progress.totalCount} owned
          </p>
        )}
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
            Charts ({series.charts.length})
          </span>
          <div className="flex items-center gap-1">
            {(
              [
                { key: "name" as ChartSortKey, label: "Name" },
                { key: "stitchCount" as ChartSortKey, label: "Stitches" },
                { key: "status" as ChartSortKey, label: "Status" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSort(opt.key)}
                className={`rounded-full px-2 py-0.5 text-xs transition-colors ${
                  chartSort.key === opt.key
                    ? "bg-success-muted text-success-muted-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
                {chartSort.key === opt.key &&
                  (chartSort.dir === "asc" ? (
                    <ChevronUp className="ml-0.5 inline h-2.5 w-2.5" />
                  ) : (
                    <ChevronDown className="ml-0.5 inline h-2.5 w-2.5" />
                  ))}
              </button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-primary ml-2"
              onClick={() => setAddChartOpen(true)}
            >
              <Plus />
              Add Chart
            </Button>
          </div>
        </div>

        {sortedCharts.length > 0 ? (
          <div className="space-y-2">
            {sortedCharts.map((chart) => (
              <ChartRow key={chart.id} chart={chart} seriesId={series.id} imageUrls={imageUrls} />
            ))}
          </div>
        ) : (
          <EmptyState icon={ImageIcon} title="No charts in this series yet">
            <Button type="button" variant="link" onClick={() => setAddChartOpen(true)}>
              Add your first chart
            </Button>
          </EmptyState>
        )}
      </div>

      <SeriesFormModal open={editModalOpen} onOpenChange={setEditModalOpen} series={series} />

      <AddChartDialog
        open={addChartOpen}
        onOpenChange={setAddChartOpen}
        seriesId={series.id}
        charts={chartsToAdd}
      />

      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Series?"
        entityName={series.name}
        chartCount={series.charts.length}
        entityType="series"
        onConfirm={handleDelete}
      />
    </div>
  );
}

interface ChartRowProps {
  chart: SeriesChart;
  seriesId: string;
  imageUrls: Record<string, string>;
}

function ChartRow({ chart, seriesId, imageUrls }: ChartRowProps) {
  const [removeOpen, setRemoveOpen] = useState(false);
  const { count: effectiveCount } = getEffectiveStitchCount(
    chart.stitchCount,
    chart.stitchesWide,
    chart.stitchesHigh,
  );

  const progressPercent =
    chart.status === "IN_PROGRESS" && effectiveCount > 0
      ? calculateProgressPercent(chart.stitchesCompleted, effectiveCount)
      : null;

  const coverKey = listCoverKey(chart);
  const thumbnailSrc = coverKey ? imageUrls[coverKey] : null;

  return (
    <div className="border-border hover:bg-muted/50 flex items-center rounded-lg border transition-colors">
      <Link href={`/charts/${chart.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3">
        {thumbnailSrc ? (
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
            <img
              src={thumbnailSrc}
              alt={chart.name}
              className="h-full w-full object-cover"
              style={getObjectPositionStyle(chart.focalPointX, chart.focalPointY)}
            />
          </div>
        ) : (
          <div className="bg-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
            <ImageIcon className="text-muted-foreground/40 h-4 w-4" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="text-foreground truncate text-sm font-semibold">{chart.name}</p>
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
            {chart.designerName && (
              <span className="max-w-full truncate">{chart.designerName}</span>
            )}
            <span className="flex items-center gap-2">
              <span>{formatNumber(effectiveCount)} stitches</span>
              {effectiveCount > 0 && (
                <SizeBadge
                  stitchCount={chart.stitchCount}
                  stitchesWide={chart.stitchesWide}
                  stitchesHigh={chart.stitchesHigh}
                />
              )}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {chart.status ? (
            <StatusBadge status={chart.status} />
          ) : (
            <span className="text-muted-foreground text-xs">Not started</span>
          )}
          {progressPercent !== null && (
            <div className="mt-1 flex items-center gap-1.5">
              <div className="bg-muted h-1.5 w-16 overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-muted-foreground text-xs">{progressPercent}%</span>
            </div>
          )}
        </div>
      </Link>

      <button
        type="button"
        onClick={() => setRemoveOpen(true)}
        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 mr-2 shrink-0 rounded-md p-1.5 transition-colors"
        aria-label={`Remove ${chart.name} from this series`}
      >
        <Trash2 className="h-4 w-4" />
      </button>

      <RemoveChartDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        seriesId={seriesId}
        chart={chart}
      />
    </div>
  );
}
