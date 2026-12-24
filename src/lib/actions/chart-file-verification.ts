/**
 * What a chart file has to pass before a row records it, shared by the two paths that
 * write one: adding a file to a saved chart, and saving a new chart with files attached.
 *
 * Deliberately **not** a `"use server"` module: every export of one of those is a
 * callable POST endpoint, and this one removes the objects it is handed. It belongs to
 * its callers, which have already established who is asking.
 */
import { DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "@/lib/db";
import { getReadTarget, getWriteTarget, isNotFound } from "@/lib/r2";
import {
  ACCEPTED_CHART_FILE_LABEL,
  isChartsOwnKey,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_LABEL,
  resolveChartFileContentType,
} from "@/lib/validations/upload";

const DEFAULT_MIME_TYPE = "application/octet-stream";

type SubmittedFile = { key: string; filename: string };

/** A chart file as storage describes it, ready to be recorded. */
export type VerifiedChartFile = SubmittedFile & { mimeType: string; fileSize: number };

type Verification =
  | { status: "verified"; file: VerifiedChartFile }
  /** Something is wrong with this file; `error` says what. */
  | { status: "refused"; error: string }
  /** Storage did not answer, which says nothing about the file. */
  | { status: "unreachable"; error: string };

type StoredObject =
  | { status: "found"; contentLength: number; contentType: string }
  | { status: "missing" }
  | { status: "unreachable" };

/**
 * What R2 actually holds under a key. A presigned PUT signs neither the size nor
 * the type of the bytes that follow it, so this is the first point at which
 * either is a fact rather than a claim.
 */
async function describeStoredObject(key: string): Promise<StoredObject> {
  try {
    const { client, bucket } = await getReadTarget(key);
    const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    // Zero counts as absent: an aborted PUT leaves an empty object, and a record
    // pointing at one is a file Beth can see in the list and cannot open.
    if (typeof head.ContentLength !== "number" || head.ContentLength <= 0) {
      return { status: "missing" };
    }
    return {
      status: "found",
      contentLength: head.ContentLength,
      contentType: head.ContentType ?? DEFAULT_MIME_TYPE,
    };
  } catch (error) {
    console.error("Failed to inspect uploaded object:", key, error);
    return { status: isNotFound(error) ? "missing" : "unreachable" };
  }
}

/** Removes one object whose row is gone, or that never earned one. A failure is logged, never thrown. */
export async function discardStoredObject(key: string): Promise<void> {
  try {
    const { client, bucket } = getWriteTarget();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch (error) {
    console.error("Failed to remove chart file from storage:", key, error);
  }
}

/**
 * The first of these keys a saved file already names, or null. Two rows naming one
 * object make deleting either of them delete the other's file, so a caller asks this
 * before it records a key.
 */
export async function findRecordedChartFileKey(keys: string[]): Promise<string | null> {
  const recorded = await prisma.chartFile.findFirst({
    where: { url: { in: keys } },
    select: { url: true },
  });
  return recorded?.url ?? null;
}

/**
 * Removes an upload that failed its check, since no row will ever name it. One a saved
 * file names is left alone: the same key can be sent again with a filename that now
 * fails, and removing it then would strand the row that still uses it.
 */
async function discardRefusedUpload(key: string): Promise<void> {
  if (await findRecordedChartFileKey([key])) return;
  await discardStoredObject(key);
}

/**
 * Checks an upload against what storage holds, and removes one that is too large or
 * not a chart file.
 */
export async function verifyStoredChartFile({
  key,
  filename,
}: SubmittedFile): Promise<Verification> {
  const stored = await describeStoredObject(key);
  if (stored.status === "unreachable") {
    return {
      status: "unreachable",
      error:
        "File storage could not be reached to check that upload. Please try again in a moment.",
    };
  }
  if (stored.status === "missing") {
    return { status: "refused", error: "That upload could not be found in storage." };
  }

  if (stored.contentLength > MAX_FILE_SIZE) {
    await discardRefusedUpload(key);
    return {
      status: "refused",
      error: `That file is too large. Maximum size is ${MAX_FILE_SIZE_LABEL}.`,
    };
  }
  // The same rule `getPresignedUploadUrl` applies, now against what actually
  // arrived. The stored type has to be exactly what the rule would produce for
  // this name — an extension alone would let any object in by being named
  // `.pdf`, and a type alone is what let the browser and this step disagree.
  if (resolveChartFileContentType(filename, stored.contentType) !== stored.contentType) {
    await discardRefusedUpload(key);
    return {
      status: "refused",
      error: `Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}`,
    };
  }

  return {
    status: "verified",
    file: { key, filename, mimeType: stored.contentType, fileSize: stored.contentLength },
  };
}

/** Why one of these files is not a new chart's to name, or null when all of them are. */
async function describeFileNotOwn(files: SubmittedFile[]): Promise<string | null> {
  const seen = new Set<string>();
  for (const file of files) {
    if (!isChartsOwnKey(file.key, null)) return `“${file.filename}” belongs to another chart.`;
    if (seen.has(file.key)) return `“${file.filename}” is attached twice.`;
    seen.add(file.key);
  }

  const recorded = await findRecordedChartFileKey([...seen]);
  const taken = files.find((file) => file.key === recorded);
  return taken ? `“${taken.filename}” is already attached to a chart.` : null;
}

/**
 * Checks every file attached to a chart that is about to be created. All of them pass
 * or the chart is not saved, and the error names each file at fault, so Beth can take
 * it off the form that is still in front of her.
 */
export async function verifyNewChartFiles(
  files: SubmittedFile[],
): Promise<{ success: true; files: VerifiedChartFile[] } | { success: false; error: string }> {
  if (files.length === 0) return { success: true, files: [] };

  const notOwn = await describeFileNotOwn(files);
  if (notOwn) {
    return {
      success: false,
      error: `The chart was not saved. ${notOwn} Remove it, then save again.`,
    };
  }

  const results = await Promise.all(files.map(verifyStoredChartFile));

  const refusals = results.flatMap((result, index) =>
    result.status === "refused" ? [`“${files[index].filename}”: ${result.error}`] : [],
  );
  if (refusals.length > 0) {
    return {
      success: false,
      error: `The chart was not saved. ${refusals.join(" ")} Remove what is named here, then save again.`,
    };
  }

  const unreachable = results.find((result) => result.status === "unreachable");
  if (unreachable) {
    return {
      success: false,
      error:
        "The chart was not saved: file storage could not be reached to check its files. Please try again in a moment.",
    };
  }

  return {
    success: true,
    files: results.flatMap((result) => (result.status === "verified" ? [result.file] : [])),
  };
}
