/**
 * A part's picture: what saving one does to storage, around the write that records it.
 *
 * Deliberately **not** a `"use server"` module: every export of one of those is a callable POST
 * endpoint, and this re-points a part's row and removes what it named. It belongs to the part
 * actions, which check the part is hers first.
 */
import type { Prisma } from "@/generated/prisma/client";
import { isPartsOwnUpload, processAndStoreImage } from "@/lib/actions/storage/image-storage";
import { prisma } from "@/lib/db";
import { discardStoredObjects } from "@/lib/r2";
import {
  IMAGE_TOO_LARGE_ERROR,
  PICTURE_NOT_ON_PART_ERROR,
  UNREADABLE_IMAGE_ERROR,
} from "@/lib/validations/upload";

const PICTURE_NOT_SAVED = "The picture couldn't be saved. Please try again.";

/** Her picture was refused. The message is one to show her. */
export class PartPictureError extends Error {}

type SetPicture = (tx: Prisma.TransactionClient) => Promise<void>;

/**
 * Runs a write that changes a part's picture among other things. `uploadKey` is the picture she
 * uploaded, null to take the one it has off, or undefined to leave it alone. `write` calls
 * `setPicture` inside its transaction, once it holds the project: that is what keeps two saves at
 * once from leaving a picture no part names.
 *
 * The upload is shrunk before the write, so a picture that cannot be is refused with nothing saved,
 * unlike a cover, which is kept at full size. Old pictures go only after the write is in.
 */
export async function withPartPicture<Result>(
  partId: string,
  uploadKey: string | null | undefined,
  write: (setPicture: SetPicture) => Promise<Result>,
): Promise<Result> {
  if (uploadKey === undefined) return write(async () => {});

  const picture = uploadKey === null ? NO_PICTURE : await shrink(partId, uploadKey);
  const superseded: (string | null)[] = [uploadKey];

  let result: Result;
  try {
    result = await write(async (tx) => {
      const old = await tx.projectPart.findUniqueOrThrow({
        where: { id: partId },
        select: { pictureKey: true, thumbnailKey: true },
      });
      superseded.push(old.pictureKey, old.thumbnailKey);
      await tx.projectPart.update({ where: { id: partId }, data: picture });
    });
  } catch (error) {
    await discardUnnamed(partId, [...superseded, picture.pictureKey, picture.thumbnailKey]);
    throw error;
  }

  await discardStoredObjects(superseded, `part ${partId}`);
  return result;
}

/**
 * After a write that failed, or whose answer was lost once the database had saved it: only the row
 * can say which, so whatever it names now stays.
 */
async function discardUnnamed(partId: string, keys: (string | null)[]) {
  let named: (string | null)[];
  try {
    const row = await prisma.projectPart.findUnique({
      where: { id: partId },
      select: { pictureKey: true, thumbnailKey: true },
    });
    named = row ? [row.pictureKey, row.thumbnailKey] : [];
  } catch (error) {
    console.error(
      "Picture cleanup skipped, the part could not be read again:",
      partId,
      keys,
      error,
    );
    return;
  }
  await discardStoredObjects(
    keys.filter((key) => !named.includes(key)),
    `part ${partId} unrecorded picture`,
  );
}

const NO_PICTURE = { pictureKey: null, thumbnailKey: null };

/** The upload's two smaller copies. A refused upload is removed: nothing will ever name it. */
async function shrink(partId: string, uploadKey: string) {
  if (!(await isPartsOwnUpload(partId, uploadKey))) {
    throw new PartPictureError(PICTURE_NOT_ON_PART_ERROR);
  }

  const result = await processAndStoreImage(partId, uploadKey, "parts");
  if (!result.success) {
    await discardStoredObjects([uploadKey], `part ${partId} refused picture`);
    const isPicturesFault =
      result.error === UNREADABLE_IMAGE_ERROR || result.error === IMAGE_TOO_LARGE_ERROR;
    throw new PartPictureError(isPicturesFault ? result.error : PICTURE_NOT_SAVED);
  }
  return { pictureKey: result.optimizedKey, thumbnailKey: result.thumbnailKey };
}
