import { useState, type RefObject } from "react";
import { toast } from "sonner";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import {
  MAX_FILES_PER_SAVE,
  partSchema,
  TOO_MANY_FILES,
  type PartInput,
  type UpdatePartInput,
} from "@/lib/validations/part";
import type { ChartFileData } from "@/types/chart";
import type { PictureChoice } from "./use-part-picture";
import type { PartWrite, WriteResult } from "./use-part-write";
import { savedButNotGiven, uploadWorkingCopy } from "./working-copies";

/** A file waiting for Save: one from her device, one already on the chart, or one since uploaded. */
interface PickedFile {
  filename: string;
  file: File | null;
  /** Null until it is on the chart */
  fileId: string | null;
}

type FileChanges = Pick<UpdatePartInput, "fileIds" | "takenFileIds" | "pictureKey">;

interface PartSave {
  /** The part as typed, checked before anything is uploaded */
  part: PartInput;
  /** What the part is called on the page, for a message about it */
  partName: string;
  /** The form, so a failure that comes after she has left it or folded it away is said elsewhere */
  formRef: RefObject<HTMLFormElement | null>;
  /** Left out where the form has no picture */
  picture?: PictureChoice;
  write: PartWrite;
  /** Saves the part, with the files and picture that changed */
  action: (changes: FileChanges) => Promise<WriteResult>;
  onDone: () => void;
}

export const isOnScreen = (form: HTMLFormElement | null) =>
  form !== null && !form.closest("[hidden]");

export type PartFiles = ReturnType<typeof usePartFiles>;

/** The files of a part being edited or added. Nothing is uploaded, given or taken away until `save`. */
export function usePartFiles(chartId: string, current: ChartFileData[] = []) {
  const [picked, setPicked] = useState<PickedFile[]>([]);
  const [takenIds, setTakenIds] = useState<string[]>([]);

  const kept = current.filter(({ id }) => !takenIds.includes(id));

  function pickFromDevice(files: File[]) {
    setPicked((now) => [
      ...now,
      ...files.map((file) => ({ filename: file.name, file, fileId: null })),
    ]);
  }

  function pickFromChart({ id, filename }: ChartFileData) {
    setTakenIds((now) => now.filter((taken) => taken !== id));
    // One she took off comes back by itself, unless it has been given to another part since
    if (current.some((file) => file.id === id)) return;
    setPicked((now) => [...now, { filename, file: null, fileId: id }]);
  }

  /**
   * Uploads what came from her device, then saves the part with its files and picture. Files that did upload are
   * remembered, so saving again after a refusal never sends one twice.
   */
  async function save({ part, partName, formRef, picture, write, action, onDone }: PartSave) {
    const files = [...picked];

    const fail = (reason: string): Extract<WriteResult, { success: false }> => {
      const landed = files.filter(({ file, fileId }) => file && fileId);
      const names = landed.map(({ filename }) => filename);
      const error = names.length > 0 ? savedButNotGiven(reason, names, partName) : reason;
      if (!isOnScreen(formRef.current)) toast.error(`${partName} wasn't saved. ${error}`);
      return { success: false, error };
    };

    /** What the action needs beside the part itself: what went to storage, and what goes. */
    async function upload(): Promise<
      { success: true; changes: FileChanges } | { success: false; error: string }
    > {
      const checked = partSchema.safeParse(part);
      if (!checked.success) return fail(firstValidationMessage(checked.error));
      if (files.length > MAX_FILES_PER_SAVE) return fail(TOO_MANY_FILES);

      for (const [index, { file, fileId, filename }] of files.entries()) {
        if (!file || fileId) continue;
        const result = await uploadWorkingCopy(chartId, file);
        if (!result.success) return fail(`${filename}: ${result.error}`);
        files[index] = { filename, file, fileId: result.fileId };
        setPicked([...files]);
      }
      const uploadedPicture = await picture?.upload();
      if (uploadedPicture?.success === false) return fail(uploadedPicture.error);

      const fileIds = files.flatMap(({ fileId }) => fileId ?? []);
      return {
        success: true,
        changes: {
          ...(fileIds.length > 0 && { fileIds }),
          ...(takenIds.length > 0 && { takenFileIds: takenIds }),
          ...uploadedPicture?.change,
        },
      };
    }

    write.hold();
    const uploaded = await upload();
    write.run(async () => {
      if (!uploaded.success) return uploaded;
      try {
        const result = await action(uploaded.changes);
        return result.success ? result : fail(result.error);
      } catch (error) {
        console.error("Part write failed:", error);
        return fail("Something went wrong. Please try again.");
      }
    }, onDone);
  }

  return {
    kept,
    picked,
    pickFromDevice,
    pickFromChart,
    unpick: (choice: PickedFile) => setPicked((now) => now.filter((other) => other !== choice)),
    takeAway: (id: string) => setTakenIds((now) => [...now, id]),
    save,
  };
}
