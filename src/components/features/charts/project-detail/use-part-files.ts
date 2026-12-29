import { useState } from "react";
import type { UpdatePartInput } from "@/lib/validations/part";
import type { ChartFileData } from "@/types/chart";
import type { WriteResult } from "./use-part-write";
import { savedButNotGiven, uploadWorkingCopy } from "./working-copies";

/** A file waiting for Save: one from her device, one already on the chart, or one since uploaded. */
interface PickedFile {
  filename: string;
  file: File | null;
  /** Null until it is on the chart */
  fileId: string | null;
}

type FileChanges = Pick<UpdatePartInput, "fileIds" | "takenFileIds">;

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
    if (takenIds.includes(id)) setTakenIds((now) => now.filter((taken) => taken !== id));
    else setPicked((now) => [...now, { filename, file: null, fileId: id }]);
  }

  /**
   * Uploads what came from her device, then runs `write` with the changes. Files that did upload are
   * remembered, so saving again after a refusal never sends one twice.
   */
  async function save(
    partName: string,
    write: (changes: FileChanges) => Promise<WriteResult>,
  ): Promise<WriteResult> {
    const files = [...picked];
    const fail = (error: string): WriteResult => {
      const landed = files.filter(({ file, fileId }) => file && fileId);
      const names = landed.map(({ filename }) => filename);
      return {
        success: false,
        error: names.length > 0 ? savedButNotGiven(error, names, partName) : error,
      };
    };

    for (const [index, { file, fileId, filename }] of files.entries()) {
      if (!file || fileId) continue;
      const result = await uploadWorkingCopy(chartId, file);
      if (!result.success) return fail(`${filename}: ${result.error}`);
      files[index] = { filename, file, fileId: result.fileId };
      setPicked([...files]);
    }

    const fileIds = files.flatMap(({ fileId }) => fileId ?? []);
    try {
      const result = await write({
        ...(fileIds.length > 0 && { fileIds }),
        ...(takenIds.length > 0 && { takenFileIds: takenIds }),
      });
      return result.success ? result : fail(result.error);
    } catch (error) {
      console.error("Part write failed:", error);
      return fail("Something went wrong. Please try again.");
    }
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
