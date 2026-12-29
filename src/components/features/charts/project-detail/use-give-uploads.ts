import { useTransition } from "react";
import { toast } from "sonner";
import { givePartFiles } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import { useFilePicker } from "./use-file-picker";
import { savedButNotGiven, uploadWorkingCopy } from "./working-copies";

/**
 * Adding files to a part straight from the list: what she picks uploads and is given to the part in
 * one go.
 */
export function useGiveUploads(chartId: string, projectId: string, part: PartData) {
  const [isUploading, startTransition] = useTransition();

  function uploadAndGive(files: File[]) {
    if (files.length === 0) return;
    startTransition(async () => {
      const landed: { fileId: string; filename: string }[] = [];
      for (const file of files) {
        const result = await uploadWorkingCopy(chartId, file);
        if (result.success) landed.push({ fileId: result.fileId, filename: file.name });
        else toast.error(`${file.name}: ${result.error}`);
      }
      if (landed.length === 0) return;

      const names = landed.map(({ filename }) => filename);
      try {
        const fileIds = landed.map(({ fileId }) => fileId);
        const result = await givePartFiles(projectId, part.id, { fileIds });
        if (result.success) toast.success(`Uploaded ${names.join(", ")}`);
        else toast.error(savedButNotGiven(result.error, names, part.name));
      } catch (error) {
        console.error("Giving a file to its part failed:", error);
        toast.error(savedButNotGiven("Something went wrong", names, part.name));
      }
    });
  }

  return { isUploading, picker: useFilePicker(`Upload files for ${part.name}`, uploadAndGive) };
}
