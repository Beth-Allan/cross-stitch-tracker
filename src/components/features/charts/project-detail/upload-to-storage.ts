import { getPresignedUploadUrl } from "@/lib/actions/storage/upload-actions";
import type { StorageCategory } from "@/lib/validations/upload";

export const UPLOAD_FAILED = "Upload failed. Please try again.";

interface Upload {
  file: File;
  /** What the object is stored as */
  contentType: string;
  category: StorageCategory;
  /** The id of what the file is for: its key is filed under it */
  ownerId: string;
}

/** Sends one file to storage. Nothing records it yet: the caller gives its key to an action. */
export async function uploadToStorage({
  file,
  contentType,
  category,
  ownerId,
}: Upload): Promise<{ success: true; key: string } | { success: false; error: string }> {
  try {
    const presigned = await getPresignedUploadUrl({
      fileName: file.name,
      contentType,
      fileSize: file.size,
      category,
      projectId: ownerId,
    });
    if (!presigned.success) return { success: false, error: presigned.error || UPLOAD_FAILED };

    const response = await fetch(presigned.url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": contentType },
    });
    if (!response.ok) return { success: false, error: UPLOAD_FAILED };
    return { success: true, key: presigned.key };
  } catch (error) {
    console.error("File upload failed:", error);
    return { success: false, error: UPLOAD_FAILED };
  }
}
