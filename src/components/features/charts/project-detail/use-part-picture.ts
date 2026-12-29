import { useState } from "react";
import { toast } from "sonner";
import { changePartPicture } from "@/lib/actions/part-actions";
import { ALLOWED_IMAGE_TYPES, imageFileProblem } from "@/lib/validations/upload";
import type { PartData } from "@/types/chart";
import { useFilePicker } from "./use-file-picker";
import { uploadToStorage } from "./upload-to-storage";

export const PICTURE_BOX = { accept: ALLOWED_IMAGE_TYPES.join(","), multiple: false };

const uploadPicture = (partId: string, file: File) =>
  uploadToStorage({ file, contentType: file.type, category: "parts", ownerId: partId });

/** Changing the open part's picture: what she picks uploads and is the part's straight away. */
export function useChangePicture(projectId: string, part: PartData) {
  const [isUploading, setIsUploading] = useState(false);

  // Not a transition: one that ran as long as the upload would hold up every page change
  async function change([file]: File[]) {
    if (!file) return;
    const problem = imageFileProblem(file);
    if (problem) {
      toast.error(problem);
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await uploadPicture(part.id, file);
      const result = uploaded.success
        ? await changePartPicture(projectId, part.id, { pictureKey: uploaded.key })
        : uploaded;
      if (!result.success) toast.error(result.error);
    } catch (error) {
      console.error("Changing a part's picture failed:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }

  return {
    isUploading,
    picker: useFilePicker(`Choose a picture for ${part.name}`, change, PICTURE_BOX),
  };
}

/** What a save says of the picture: the new one's key, null to take it off, or nothing. */
type PictureChange = { pictureKey?: string | null };
type PictureUpload = { success: true; change: PictureChange } | { success: false; error: string };

export type PictureChoice = ReturnType<typeof usePictureChoice>;

/** The picture of a form she has not saved yet. Nothing is uploaded or taken off until `upload`. */
export function usePictureChoice(partId: string) {
  const [file, setFile] = useState<File | null>(null);
  const [takenOff, setTakenOff] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function pick([picked]: File[]) {
    if (!picked) return;
    const refusal = imageFileProblem(picked);
    setProblem(refusal);
    if (!refusal) setFile(picked);
  }

  /** Uploads afresh each time it is asked: a picture whose save was refused is gone from storage. */
  async function upload(): Promise<PictureUpload> {
    if (!file) return { success: true, change: takenOff ? { pictureKey: null } : {} };
    const uploaded = await uploadPicture(partId, file);
    if (!uploaded.success) return { success: false, error: `${file.name}: ${uploaded.error}` };
    return { success: true, change: { pictureKey: uploaded.key } };
  }

  return {
    file,
    takenOff,
    problem,
    pick,
    unpick: () => setFile(null),
    takeOff: () => setTakenOff(true),
    upload,
  };
}
