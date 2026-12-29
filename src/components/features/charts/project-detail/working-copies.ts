import { toast } from "sonner";
import { addChartFile, getChartFileDownloadUrl } from "@/lib/actions/storage/chart-file-actions";
import { getPresignedUploadUrl } from "@/lib/actions/storage/upload-actions";
import {
  ACCEPTED_CHART_FILE_LABEL,
  ALLOWED_CHART_FILE_EXTENSIONS,
  EMPTY_FILE,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_LABEL,
  resolveChartFileContentType,
} from "@/lib/validations/upload";
import type { ChartFileData } from "@/types/chart";

/** What a file box on the project's page lets her choose. */
export const WORKING_COPY_ACCEPT = ALLOWED_CHART_FILE_EXTENSIONS.join(",");

export type UploadResult = { success: true; fileId: string } | { success: false; error: string };

const UPLOAD_FAILED = "Upload failed. Please try again.";
const refused = (error: string): UploadResult => ({ success: false, error });

/** Uploads one file and records it on the chart. It belongs to no part until it is given to one. */
export async function uploadWorkingCopy(chartId: string, file: File): Promise<UploadResult> {
  // The validation layer's rule, so the browser and the server cannot disagree about what a chart
  // file is, and the type it returns is what the object is stored as
  const contentType = resolveChartFileContentType(file.name, file.type);
  if (contentType === null) {
    return refused(`Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}`);
  }
  if (file.size === 0) return refused(EMPTY_FILE);
  if (file.size > MAX_FILE_SIZE) return refused(`File exceeds ${MAX_FILE_SIZE_LABEL} limit.`);

  try {
    const presigned = await getPresignedUploadUrl({
      fileName: file.name,
      contentType,
      fileSize: file.size,
      category: "files",
      projectId: chartId,
    });
    if (!presigned.success) return refused(presigned.error || UPLOAD_FAILED);

    const response = await fetch(presigned.url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": contentType },
    });
    if (!response.ok) return refused(UPLOAD_FAILED);

    // Size and type are read back from the stored object by the server: what the browser knows
    // about the file is not evidence
    const added = await addChartFile({
      chartId,
      url: presigned.key,
      filename: file.name,
      label: null,
    });
    if (!added.success) return refused(added.error || "Failed to save file record.");
    return { success: true, fileId: added.file.id };
  } catch (error) {
    console.error("Chart file upload failed:", error);
    return refused(UPLOAD_FAILED);
  }
}

/** Opens a PDF in a new tab, and downloads anything else. */
export async function openWorkingCopy(fileId: string) {
  try {
    const result = await getChartFileDownloadUrl(fileId);
    if (!result.success) {
      toast.error(result.error || "Failed to get download URL.");
      return;
    }
    if (result.mimeType === "application/pdf") {
      window.open(result.url, "_blank");
      return;
    }
    const link = document.createElement("a");
    link.href = result.url;
    link.download = result.filename;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error("Download chart file failed:", error);
    toast.error("Failed to download file.");
  }
}

/**
 * One part's files, the first she added first. Files attached while making the chart share one
 * moment, and their ids run in the order she attached them.
 */
export function filesOfPart(chartFiles: ChartFileData[], partId: string): ChartFileData[] {
  return chartFiles
    .filter((file) => file.partId === partId)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1));
}

/** Why files that did upload are not the part's, or no part's, and where she will find them. */
export function savedButNotGiven(error: string, filenames: string[], partName?: string): string {
  const owner = partName === undefined ? "given to a part" : `${partName}'s`;
  const names = new Intl.ListFormat("en").format(filenames);
  const [are, arent] = filenames.length === 1 ? ["is", "it isn't"] : ["are", "they aren't"];
  return `${error.replace(/\.$/, "")}. ${names} ${are} saved in Working Copies on the Overview, but ${arent} ${owner} yet.`;
}
