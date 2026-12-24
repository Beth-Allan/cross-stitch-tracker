"use server";

import { PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { nanoid } from "nanoid";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { getReadTarget, getWriteTarget } from "@/lib/r2";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import {
  uploadRequestSchema,
  type UploadRequestInput,
  storageKeySchema,
  parseStorageKey,
  resolveChartFileContentType,
  sanitizeUploadFileName,
  ACCEPTED_CHART_FILE_LABEL,
  ALLOWED_IMAGE_TYPES,
  INVALID_STORAGE_KEY_ERROR,
  MAX_IMAGE_KEYS_PER_REQUEST,
} from "@/lib/validations/upload";

// A presigned PUT constrains method, bucket, key and expiry — and nothing else.
// `content-type` is unsignable and the payload hash is `UNSIGNED_PAYLOAD`, so the
// type and size a client declares when asking for the URL are claims, not limits:
// whatever bytes it then sends land under that key. Enforcement therefore happens
// where the object is consumed — in `image-storage.ts` when an image is read, and in
// `chart-file-verification.ts` before a chart file is recorded.

export async function getPresignedUploadUrl(input: UploadRequestInput) {
  await requireAuth();

  let validated;
  try {
    validated = uploadRequestSchema.parse(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    return { success: false as const, error: "Invalid upload request" };
  }

  if (validated.category === "files") {
    // The shared rule, applied to what the caller declared: a chart file is signed
    // only under the exact type that rule would have produced for it, so the
    // browser cannot accept a file this step then refuses — and every object in
    // the namespace carries a type from `ALLOWED_CHART_FILE_TYPES`.
    if (
      resolveChartFileContentType(validated.fileName, validated.contentType) !==
      validated.contentType
    ) {
      return {
        success: false as const,
        error: `Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}`,
      };
    }
  } else if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(validated.contentType)) {
    return {
      success: false as const,
      error: `Invalid image type. Allowed: ${ALLOWED_IMAGE_TYPES.join(", ")}`,
    };
  }

  try {
    const key = `${validated.category}/${validated.projectId}/${nanoid()}-${sanitizeUploadFileName(validated.fileName)}`;

    const { client, bucket } = getWriteTarget();
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: validated.contentType,
    });

    const url = await getSignedUrl(client, command, {
      expiresIn: 600,
    });

    return { success: true as const, url, key };
  } catch (error) {
    console.error("getPresignedUploadUrl R2 error:", error);
    if (
      error instanceof Error &&
      error.message.includes("R2 environment variables not configured")
    ) {
      return {
        success: false as const,
        error: "File storage is not configured. Cover photo and file uploads are unavailable.",
      };
    }
    return { success: false as const, error: "Failed to generate upload URL" };
  }
}

/**
 * A short-lived read URL for one object. Grammar-checked but not row-resolved:
 * the cover editor asks for keys under `covers/unsaved/…`, which by definition
 * belong to no row yet. The ownership-scoped read path for objects that *do*
 * have a row is `chart-file-actions.getChartFileDownloadUrl`.
 */
export async function getPresignedDownloadUrl(key: string) {
  await requireAuth();

  if (!storageKeySchema.safeParse(key).success) {
    return { success: false as const, error: INVALID_STORAGE_KEY_ERROR };
  }

  try {
    const { client, bucket } = await getReadTarget(key);
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const url = await getSignedUrl(client, command, {
      expiresIn: 3600,
    });

    return { success: true as const, url };
  } catch (error) {
    console.error("getPresignedDownloadUrl R2 error:", error);
    if (
      error instanceof Error &&
      error.message.includes("R2 environment variables not configured")
    ) {
      return {
        success: false as const,
        error: "File storage is not configured. Downloads are unavailable.",
      };
    }
    return { success: false as const, error: "Failed to generate download URL" };
  }
}

export async function getPresignedImageUrls(
  keys: (string | null | undefined)[],
): Promise<Record<string, string>> {
  await requireAuth();

  // Anything that is not one of this app's own object keys is dropped rather than
  // presigned: the caller renders the result as an image src, so a key it did not
  // get from the database is a key it has no business asking for.
  const validKeys = [...new Set(keys.filter((k): k is string => parseStorageKey(k) !== null))];
  if (validKeys.length === 0) return {};
  if (validKeys.length > MAX_IMAGE_KEYS_PER_REQUEST) {
    console.error(
      "getPresignedImageUrls: refused a list longer than any screen sends:",
      validKeys.length,
    );
    return {};
  }

  try {
    const results = await Promise.allSettled(
      validKeys.map(async (key) => {
        const { client, bucket } = await getReadTarget(key);
        const command = new GetObjectCommand({
          Bucket: bucket,
          Key: key,
        });
        const url = await getSignedUrl(client, command, { expiresIn: 3600 });
        return { key, url };
      }),
    );

    const urlMap: Record<string, string> = {};
    for (const result of results) {
      if (result.status === "fulfilled") {
        urlMap[result.value.key] = result.value.url;
      } else {
        console.warn("Failed to generate presigned URL:", result.reason);
      }
    }
    return urlMap;
  } catch (error) {
    // R2 not configured or other top-level error — graceful degradation
    console.warn("getPresignedImageUrls: R2 unavailable, returning empty map:", error);
    return {};
  }
}
