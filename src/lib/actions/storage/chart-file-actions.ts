"use server";

import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  discardStoredObject,
  findRecordedChartFileKey,
  verifyStoredChartFile,
} from "@/lib/actions/storage/chart-file-verification";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { getReadTarget } from "@/lib/r2";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import {
  addChartFileSchema,
  type AddChartFileInput,
  parseStorageKey,
} from "@/lib/validations/upload";

export async function addChartFile(input: AddChartFileInput) {
  const user = await requireAuth();

  let validated;
  try {
    validated = addChartFileSchema.parse(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    return { success: false as const, error: "Invalid input" };
  }

  // Verify ownership
  const chart = await prisma.chart.findUnique({
    where: { id: validated.chartId },
    select: { id: true, project: { select: { userId: true } } },
  });
  if (!chart || chart.project?.userId !== user.id) {
    return { success: false as const, error: "Chart not found" };
  }

  // A `files/` key is only this chart's if it sits in this chart's namespace.
  if (parseStorageKey(validated.url)?.owner !== validated.chartId) {
    return { success: false as const, error: "Invalid file path" };
  }

  if (await findRecordedChartFileKey([validated.url])) {
    return { success: false as const, error: "That upload is already attached to this chart." };
  }

  const verified = await verifyStoredChartFile({
    key: validated.url,
    filename: validated.filename,
  });
  if (verified.status !== "verified") {
    return { success: false as const, error: verified.error };
  }

  const file = await prisma.chartFile.create({
    data: {
      chartId: validated.chartId,
      url: validated.url,
      filename: validated.filename,
      mimeType: verified.file.mimeType,
      fileSize: verified.file.fileSize,
      label: validated.label,
    },
  });

  revalidatePath(`/charts/${validated.chartId}`);
  return { success: true as const, file };
}

export async function deleteChartFile(fileId: string) {
  const user = await requireAuth();

  if (!fileId || typeof fileId !== "string") {
    return { success: false as const, error: "Invalid file ID" };
  }

  try {
    const file = await prisma.chartFile.findUnique({
      where: { id: fileId },
      include: { chart: { select: { id: true, project: { select: { userId: true } } } } },
    });

    if (!file || file.chart.project?.userId !== user.id) {
      return { success: false as const, error: "File not found" };
    }

    await prisma.chartFile.delete({ where: { id: fileId } });

    // The record goes first: if the object removal then fails, what is left is an
    // orphan — the failure this app already tolerates and sweeps — rather than a
    // record pointing at a file that is gone. The write target is the scratch
    // bucket on a preview deployment, so a preview cannot remove the real file.
    await discardStoredObject(file.url);

    revalidatePath(`/charts/${file.chart.id}`);
    return { success: true as const };
  } catch (error) {
    console.error("deleteChartFile error:", error);
    return { success: false as const, error: "Failed to delete file. Please try again." };
  }
}

export async function getChartFileDownloadUrl(fileId: string) {
  const user = await requireAuth();

  if (!fileId || typeof fileId !== "string") {
    return { success: false as const, error: "Invalid file ID" };
  }

  const file = await prisma.chartFile.findUnique({
    where: { id: fileId },
    include: { chart: { select: { id: true, project: { select: { userId: true } } } } },
  });

  if (!file || file.chart.project?.userId !== user.id) {
    return { success: false as const, error: "File not found" };
  }
  if (parseStorageKey(file.url)?.category !== "files") {
    return { success: false as const, error: "File not found" };
  }

  try {
    const { client, bucket } = await getReadTarget(file.url);
    const url = await getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: file.url,
      }),
      { expiresIn: 3600 },
    );

    return {
      success: true as const,
      url,
      filename: file.filename,
      mimeType: file.mimeType,
    };
  } catch (error) {
    console.error("getChartFileDownloadUrl R2 error:", error);
    if (
      error instanceof Error &&
      error.message.includes("R2 environment variables not configured")
    ) {
      return { success: false as const, error: "File storage is not configured." };
    }
    return { success: false as const, error: "Failed to generate download URL" };
  }
}
