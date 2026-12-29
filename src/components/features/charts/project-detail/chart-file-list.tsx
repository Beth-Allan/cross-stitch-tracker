"use client";

import { useRef, useState, useTransition } from "react";
import { Files } from "lucide-react";
import { toast } from "sonner";
import { InfoCard } from "@/components/features/charts/info-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { ChartFileRow, type ChartFileRowFile } from "./chart-file-row";
import { DeleteFileDialog } from "./delete-file-dialog";
import { deleteChartFile } from "@/lib/actions/storage/chart-file-actions";
import { openWorkingCopy, uploadWorkingCopy, WORKING_COPY_ACCEPT } from "./working-copies";

interface ChartFileListProps {
  chartId: string;
  files: Array<{
    id: string;
    url: string;
    filename: string;
    mimeType: string;
    fileSize: number;
    label: string | null;
    notes: string | null;
    createdAt: Date;
  }>;
}

export function ChartFileList({ chartId, files }: ChartFileListProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChartFileRowFile | null>(null);
  const [isUploading, startUploadTransition] = useTransition();

  // Sort files newest first
  const sortedFiles = [...files].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  function handleAddFilesClick() {
    fileInputRef.current?.click();
  }

  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    startUploadTransition(async () => {
      for (const file of Array.from(selectedFiles)) {
        const result = await uploadWorkingCopy(chartId, file);
        if (result.success) toast.success(`Uploaded ${file.name}`);
        else toast.error(result.error);
      }
    });

    // Reset input so the same file can be re-selected
    e.target.value = "";
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    let result;
    try {
      result = await deleteChartFile(deleteTarget.id);
    } catch (error) {
      toast.error("Failed to delete file. Please try again.");
      throw error; // Keep dialog open
    }
    if (!result.success) {
      toast.error(result.error);
      throw new Error(result.error); // Keep dialog open
    }
    toast.success(`Deleted ${deleteTarget.filename}`);
    setDeleteTarget(null);
  }

  return (
    <>
      <InfoCard
        icon={Files}
        title="Working Copies"
        action={
          <Button variant="outline" size="sm" onClick={handleAddFilesClick} disabled={isUploading}>
            {isUploading ? "Uploading..." : "Add Files"}
          </Button>
        }
      >
        {sortedFiles.length === 0 ? (
          <EmptyState
            icon={Files}
            title="No working copies yet"
            description="Upload your digital pattern files — PDFs, images, or cross-stitch software files."
          >
            <Button variant="outline" onClick={handleAddFilesClick} disabled={isUploading}>
              Upload Files
            </Button>
          </EmptyState>
        ) : (
          <div className="divide-border divide-y">
            {sortedFiles.map((file) => (
              <ChartFileRow
                key={file.id}
                file={file}
                onDownload={openWorkingCopy}
                onDelete={(id) => {
                  const target = sortedFiles.find((f) => f.id === id);
                  if (target) setDeleteTarget(target);
                }}
              />
            ))}
          </div>
        )}
      </InfoCard>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={WORKING_COPY_ACCEPT}
        className="hidden"
        aria-label="Upload working copy files"
        onChange={handleFileInputChange}
      />

      <DeleteFileDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        filename={deleteTarget?.filename ?? ""}
        onConfirm={handleDeleteConfirm}
      />
    </>
  );
}
