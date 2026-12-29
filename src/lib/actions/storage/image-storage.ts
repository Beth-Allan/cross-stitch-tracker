/**
 * What happens to a stored image once it has been uploaded: whether a session or a part may record
 * it, the smaller copy made from it, and its removal.
 *
 * Deliberately **not** a `"use server"` module: every export of one of those is a
 * callable POST endpoint, and these re-encode and remove the objects they are handed.
 * They belong to their callers, which resolve the row first.
 */
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { nanoid } from "nanoid";
import sharp from "sharp";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { discardStoredObjects, getReadTarget, getWriteTarget, isNotFound } from "@/lib/r2";
import {
  ALLOWED_IMAGE_FORMATS,
  COVER_NOT_ON_CHART_ERROR,
  IMAGE_TOO_LARGE_ERROR,
  INVALID_STORAGE_KEY_ERROR,
  keyOwnerSchema,
  MAX_FILE_SIZE,
  OPTIMIZED_MAX_WIDTH,
  OPTIMIZED_QUALITY,
  parseStorageKey,
  PICTURE_NOT_ON_PART_ERROR,
  type StorageCategory,
  storageKeySchema,
  THUMBNAIL_QUALITY,
  THUMBNAIL_SIZE,
  UNREADABLE_IMAGE_ERROR,
} from "@/lib/validations/upload";

function invalidKey() {
  return { success: false as const, error: INVALID_STORAGE_KEY_ERROR };
}

/**
 * Whether the photo a session's save submitted is one that session may record. Saving a
 * photo removes the upload it was made from, and deleting the session removes the photo, so
 * a key belonging to anything else would take that thing's picture with it.
 *
 * `savedKey` is what the session's own row names now (null for a new session), and keeping
 * it is always allowed. Any other key has to be a fresh upload: filed under one of the
 * user's projects, and named by no saved session. It may be a different project from the one
 * being saved, because the dialog uploads under whichever project is picked at that moment
 * and the project can be changed afterwards.
 */
export async function isSessionsOwnPhoto(
  key: string | null,
  savedKey: string | null,
  userId: string,
): Promise<boolean> {
  if (key === null || key === savedKey) return true;

  const parsed = parseStorageKey(key);
  if (parsed?.category !== "sessions") return false;

  const [project, recordedBy] = await Promise.all([
    prisma.project.findFirst({ where: { id: parsed.owner, userId }, select: { id: true } }),
    prisma.stitchSession.findFirst({ where: { photoKey: key }, select: { id: true } }),
  ]);
  return project !== null && recordedBy === null;
}

/**
 * Whether a key is a fresh upload filed under this part. The one its row already names is refused:
 * saving a picture removes the upload it was made from, which would then be the picture on show.
 */
export async function isPartsOwnUpload(partId: string, key: string): Promise<boolean> {
  const parsed = parseStorageKey(key);
  if (parsed?.category !== "parts" || parsed.owner !== partId) return false;

  const part = await prisma.projectPart.findUnique({
    where: { id: partId },
    select: { pictureKey: true, thumbnailKey: true },
  });
  return part !== null && key !== part.pictureKey && key !== part.thumbnailKey;
}

/**
 * Reads an object and returns it only if it is an image this app accepts: the
 * declared length is checked before the body is touched, the stream is bounded
 * again as it accumulates, and the bytes must decode as one of
 * `ALLOWED_IMAGE_FORMATS`. The decode is the only honest type check available.
 */
async function fetchImageBuffer(
  key: string,
): Promise<{ success: true; buffer: Buffer } | { success: false; error: string }> {
  const { client, bucket } = await getReadTarget(key);
  const getCommand = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  let response;
  try {
    response = await client.send(getCommand);
  } catch (error) {
    // Only a miss is reported as a missing object. Anything else — denied
    // credentials, an unreachable bucket — is rethrown into this function's own
    // caller, which reports it as a generic failure: calling it "not found" would
    // tell the cover backfill to name a chart whose picture is fine.
    if (!isNotFound(error)) throw error;
    return { success: false, error: "Original image not found in storage" };
  }

  if (!response.Body) {
    return { success: false, error: "Original image not found in storage" };
  }
  if (typeof response.ContentLength === "number" && response.ContentLength > MAX_FILE_SIZE) {
    // Nothing here consumes the body, so release the connection rather than
    // leaving it open until it times out. (Breaking out of the loop below does
    // this for us; returning before the loop does not.)
    (response.Body as { destroy?: () => void }).destroy?.();
    return { success: false, error: IMAGE_TOO_LARGE_ERROR };
  }

  const chunks: Uint8Array[] = [];
  let bytesRead = 0;
  const stream = response.Body as AsyncIterable<Uint8Array>;
  for await (const chunk of stream) {
    bytesRead += chunk.byteLength;
    // ContentLength is a header; the stream is the fact. Bound both.
    if (bytesRead > MAX_FILE_SIZE) {
      return { success: false, error: IMAGE_TOO_LARGE_ERROR };
    }
    chunks.push(chunk);
  }
  const buffer = Buffer.concat(chunks);

  let format: string;
  try {
    ({ format } = await sharp(buffer).metadata());
  } catch (error) {
    console.error("Stored image could not be read as a picture:", key, error);
    return { success: false, error: UNREADABLE_IMAGE_ERROR };
  }
  if (!(ALLOWED_IMAGE_FORMATS as readonly string[]).includes(format)) {
    return { success: false, error: UNREADABLE_IMAGE_ERROR };
  }

  return { success: true, buffer };
}

/**
 * Removes one object. The key is grammar-checked here; *which* object may be
 * removed is the caller's responsibility, and every caller resolves the key from
 * an ownership-checked database row before calling — including the raw originals
 * the optimizer below replaces, which by then belong to no row at all.
 */
export async function deleteFile(key: string) {
  await requireAuth();

  if (!storageKeySchema.safeParse(key).success) return invalidKey();

  try {
    // Write target, not read: on a preview deployment this is the scratch bucket, so
    // a delete aimed at a real key is a no-op there instead of removing the file.
    const { client, bucket } = getWriteTarget();
    const command = new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    await client.send(command);
    return { success: true as const };
  } catch (error) {
    console.error("deleteFile error:", error);
    return { success: false as const, error: "Failed to delete file" };
  }
}

const IMAGE_CATEGORIES = ["covers", "sessions", "parts"] as const satisfies StorageCategory[];
type ImageCategory = (typeof IMAGE_CATEGORIES)[number];

// On failure the raw original is preserved so the upload is still usable.
export async function processAndStoreImage(
  entityId: string,
  rawKey: string,
  category: ImageCategory,
): Promise<
  | { success: true; optimizedKey: string; thumbnailKey: string | null }
  | { success: false; error: string }
> {
  const user = await requireAuth();

  if (!keyOwnerSchema.safeParse(entityId).success) return invalidKey();
  if (!z.enum(IMAGE_CATEGORIES).safeParse(category).success) return invalidKey();
  const parsedKey = parseStorageKey(rawKey);
  if (!parsedKey || parsedKey.category !== category) return invalidKey();

  // Ownership comes from the row, and so does the key: the raw upload must be the
  // one the entity already records, or for a part one filed under it, so a caller cannot have an arbitrary object in
  // this namespace read, re-encoded and stored under something it happens to own.
  if (category === "covers") {
    const chart = await prisma.chart.findUnique({
      where: { id: entityId },
      select: { id: true, coverImageUrl: true, project: { select: { userId: true } } },
    });
    if (!chart || chart.project?.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }
    if (chart.coverImageUrl !== rawKey) {
      return { success: false as const, error: COVER_NOT_ON_CHART_ERROR };
    }
  } else if (category === "parts") {
    const part = await prisma.projectPart.findUnique({
      where: { id: entityId },
      select: { project: { select: { userId: true } } },
    });
    if (part?.project.userId !== user.id) {
      return { success: false as const, error: "Part not found" };
    }
    // Its row does not name the upload yet: a part records only the smaller copies
    if (!(await isPartsOwnUpload(entityId, rawKey))) {
      return { success: false as const, error: PICTURE_NOT_ON_PART_ERROR };
    }
  } else {
    const session = await prisma.stitchSession.findUnique({
      where: { id: entityId },
      select: { id: true, photoKey: true, project: { select: { userId: true } } },
    });
    if (!session || session.project?.userId !== user.id) {
      return { success: false as const, error: "Session not found" };
    }
    if (session.photoKey !== rawKey) {
      return { success: false as const, error: "Photo not found for this session" };
    }
  }

  try {
    const fetchResult = await fetchImageBuffer(rawKey);
    if (!fetchResult.success) {
      return { success: false as const, error: fetchResult.error };
    }
    const { buffer } = fetchResult;

    // A derivative nothing records is an orphan from the moment it is stored, and
    // nothing can ever name it again. A chart records two keys (`coverImageUrl`
    // and `coverThumbnailUrl`), and so does a part; a session records one, so one
    // is all it gets.
    const wantsThumbnail = category !== "sessions";

    const optimizedKey = `${category}/${entityId}/opt-${nanoid()}.webp`;
    const thumbnailKey = wantsThumbnail ? `${category}/${entityId}/thumb-${nanoid()}.webp` : null;

    let encoded: Buffer[];
    try {
      // Turned first: a phone stores a photo on its side with a note saying which way is up, and
      // the copies carry no notes
      const upright = () => sharp(buffer, { autoOrient: true });
      encoded = await Promise.all([
        upright()
          .resize(OPTIMIZED_MAX_WIDTH, null, { withoutEnlargement: true })
          .webp({ quality: OPTIMIZED_QUALITY })
          .toBuffer(),
        ...(thumbnailKey
          ? [
              upright()
                .resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, { fit: "cover", withoutEnlargement: true })
                .webp({ quality: THUMBNAIL_QUALITY })
                .toBuffer(),
            ]
          : []),
      ]);
    } catch (error) {
      // The format check above reads only the header, so a photo cut short partway through
      // passes it and fails here. Still the picture's fault, and not storage's.
      console.error("Stored image could not be decoded:", rawKey, error);
      return { success: false as const, error: UNREADABLE_IMAGE_ERROR };
    }
    const derivatives = [optimizedKey, ...(thumbnailKey ? [thumbnailKey] : [])].map(
      (key, index) => ({ key, body: encoded[index] }),
    );

    const { client, bucket } = getWriteTarget();
    const uploads = await Promise.allSettled(
      derivatives.map(({ key, body }) =>
        client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: body,
            ContentType: "image/webp",
          }),
        ),
      ),
    );
    const failedUpload = uploads.find((upload) => upload.status === "rejected");
    if (failedUpload) {
      // Every copy goes, the failed one included: an upload that timed out may have been stored
      // all the same, and no row will ever name any of them. One still on its way could land after
      // this, so the keys are logged as well.
      const unnamedKeys = derivatives.map(({ key }) => key);
      console.error("A smaller copy could not be stored, removing them all:", unnamedKeys);
      await discardStoredObjects(unnamedKeys, `${category} ${entityId} half-stored copies`);
      throw failedUpload.reason;
    }

    // Caller is responsible for deleting rawKey after confirming the DB write
    return { success: true as const, optimizedKey, thumbnailKey };
  } catch (error) {
    console.error("processAndStoreImage error:", error);
    return {
      success: false as const,
      error: "Failed to process image",
    };
  }
}
