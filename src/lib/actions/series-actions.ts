"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { firstValidationMessage, isDuplicateKeyError } from "@/lib/utils/action-errors";
import { seriesSchema } from "@/lib/validations/series";
import type { SeriesInput } from "@/lib/validations/series";
import { pickCoverCharts } from "@/lib/utils/series-covers";
import { computeSeriesProgress } from "@/lib/utils/series-progress";
import { mapFocalPoint } from "@/types/focal-point";
import type { ChartToAdd, SeriesWithStats, SeriesChart, SeriesDetail } from "@/types/series";

export async function createSeries(formData: SeriesInput) {
  await requireAuth();

  try {
    const validated = seriesSchema.parse(formData);
    const { designer, ...series } = await prisma.series.create({
      data: validated,
      include: { designer: { select: { name: true } } },
    });
    revalidatePath("/series");
    return {
      success: true as const,
      series: { ...series, designerName: designer?.name ?? null },
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return { success: false as const, error: "A series with that name already exists" };
    }
    console.error("createSeries error:", error instanceof Error ? error.message : String(error));
    return { success: false as const, error: "Failed to create series" };
  }
}

export async function updateSeries(id: string, formData: SeriesInput) {
  await requireAuth();

  try {
    const validated = seriesSchema.parse(formData);
    const series = await prisma.series.update({
      where: { id },
      data: validated,
    });
    revalidatePath("/series");
    revalidatePath(`/series/${id}`);
    return { success: true as const, series };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return { success: false as const, error: "A series with that name already exists" };
    }
    console.error("updateSeries error:", error instanceof Error ? error.message : String(error));
    return { success: false as const, error: "Failed to update series" };
  }
}

export async function deleteSeries(id: string) {
  await requireAuth();

  try {
    const series = await prisma.series.findUnique({ where: { id } });
    if (!series) {
      return { success: false as const, error: "Series not found" };
    }

    await prisma.$transaction([
      prisma.chart.updateMany({
        where: { seriesId: id },
        data: { seriesId: null },
      }),
      prisma.series.delete({ where: { id } }),
    ]);

    revalidatePath("/series");
    revalidatePath("/charts");
    return { success: true as const };
  } catch (error) {
    console.error("deleteSeries error:", error instanceof Error ? error.message : String(error));
    return { success: false as const, error: "Failed to delete series" };
  }
}

export async function getSeriesWithStats(): Promise<SeriesWithStats[]> {
  await requireAuth();

  try {
    const seriesList = await prisma.series.findMany({
      include: {
        charts: {
          select: {
            id: true,
            coverThumbnailUrl: true,
            coverImageUrl: true,
            focalPointX: true,
            focalPointY: true,
            project: { select: { status: true } },
          },
          orderBy: { name: "asc" },
        },
        designer: { select: { name: true } },
      },
      orderBy: { name: "asc" },
    });

    return seriesList.map((s) => ({
      id: s.id,
      name: s.name,
      totalCount: s.totalCount,
      designerId: s.designerId,
      designerName: s.designer?.name ?? null,
      notes: s.notes,
      progress: computeSeriesProgress(s.charts, s.totalCount),
      coverCharts: pickCoverCharts(s.charts),
    }));
  } catch (error) {
    console.error(
      "getSeriesWithStats error:",
      error instanceof Error ? error.message : String(error),
    );
    throw error;
  }
}

export async function getSeriesDetail(id: string): Promise<SeriesDetail | null> {
  await requireAuth();

  try {
    const series = await prisma.series.findUnique({
      where: { id },
      include: {
        designer: { select: { id: true, name: true } },
        charts: {
          select: {
            id: true,
            name: true,
            coverThumbnailUrl: true,
            coverImageUrl: true,
            focalPointX: true,
            focalPointY: true,
            stitchCount: true,
            stitchesWide: true,
            stitchesHigh: true,
            project: { select: { status: true, stitchesCompleted: true } },
          },
        },
      },
    });

    if (!series) return null;

    const charts: SeriesChart[] = series.charts.map((c) => ({
      id: c.id,
      name: c.name,
      coverThumbnailUrl: c.coverThumbnailUrl,
      coverImageUrl: c.coverImageUrl,
      ...mapFocalPoint(c.focalPointX, c.focalPointY),
      stitchCount: c.stitchCount,
      stitchesWide: c.stitchesWide,
      stitchesHigh: c.stitchesHigh,
      status: c.project?.status ?? null,
      stitchesCompleted: c.project?.stitchesCompleted ?? 0,
    }));

    return {
      id: series.id,
      name: series.name,
      totalCount: series.totalCount,
      designerId: series.designerId,
      designerName: series.designer?.name ?? null,
      notes: series.notes,
      progress: computeSeriesProgress(series.charts, series.totalCount),
      charts,
    };
  } catch (error) {
    console.error("getSeriesDetail error:", error instanceof Error ? error.message : String(error));
    throw error;
  }
}

/** Every chart that could be added to a series: those in no series, and those in another one. */
export async function getChartsOutsideSeries(seriesId: string): Promise<ChartToAdd[]> {
  const user = await requireAuth();

  const charts = await prisma.chart.findMany({
    where: {
      project: { userId: user.id },
      // Both arms are needed: in SQL a chart with no series is never "not this one"
      OR: [{ seriesId: null }, { seriesId: { not: seriesId } }],
    },
    select: { id: true, name: true, series: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  return charts.map(({ id, name, series }) => ({ id, name, seriesName: series?.name ?? null }));
}

const idSchema = z.string().trim().min(1);

function refreshAfterSeriesChange(chartId: string, seriesIds: (string | null)[]) {
  revalidatePath("/series");
  for (const id of seriesIds) {
    if (id) revalidatePath(`/series/${id}`);
  }
  revalidatePath("/charts");
  revalidatePath(`/charts/${chartId}`);
  revalidateTag("stats", { expire: 0 });
}

/** Puts a chart in a series. A chart holds one series, so this moves it out of any other. */
export async function addChartToSeries(seriesId: string, chartId: string) {
  const user = await requireAuth();

  try {
    idSchema.parse(seriesId);
    idSchema.parse(chartId);

    const chart = await prisma.chart.findUnique({
      where: { id: chartId },
      select: { seriesId: true, project: { select: { userId: true } } },
    });
    if (!chart?.project || chart.project.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }

    await prisma.chart.update({ where: { id: chartId }, data: { seriesId } });

    refreshAfterSeriesChange(chartId, [seriesId, chart.seriesId]);
    return { success: true as const };
  } catch (error) {
    console.error(
      "addChartToSeries error:",
      error instanceof Error ? error.message : String(error),
    );
    return { success: false as const, error: "Couldn't add the chart. Please try again." };
  }
}

/** Takes a chart out of a series. The chart itself stays. */
export async function removeChartFromSeries(seriesId: string, chartId: string) {
  const user = await requireAuth();

  try {
    idSchema.parse(seriesId);
    idSchema.parse(chartId);

    const chart = await prisma.chart.findUnique({
      where: { id: chartId },
      select: { seriesId: true, project: { select: { userId: true } } },
    });
    if (!chart?.project || chart.project.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }
    // A page left open can still show a chart that has moved; its new series is not this one's to clear
    if (chart.seriesId !== seriesId) {
      return { success: false as const, error: "That chart is no longer in this series." };
    }

    await prisma.chart.update({ where: { id: chartId }, data: { seriesId: null } });

    refreshAfterSeriesChange(chartId, [seriesId]);
    return { success: true as const };
  } catch (error) {
    console.error(
      "removeChartFromSeries error:",
      error instanceof Error ? error.message : String(error),
    );
    return { success: false as const, error: "Couldn't remove the chart. Please try again." };
  }
}
