"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { getPresignedUploadUrl } from "@/lib/actions/storage/upload-actions";
import {
  ACCEPTED_CHART_FILE_LABEL,
  ALLOWED_CHART_FILE_EXTENSIONS,
  EMPTY_FILE,
  resolveChartFileContentType,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_LABEL,
} from "@/lib/validations/upload";
import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/utils/format-file-size";

export interface UploadedFile {
  key: string;
  filename: string;
  mimeType: string;
  fileSize: number;
}

interface ChartFileUploadProps {
  chartId?: string;
  uploadedFiles: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  /** Told whenever an upload starts or the last one ends, so the form can hold its save. */
  onUploadingChange?: (uploading: boolean) => void;
}

type FileUploadState = "uploading" | "error";

interface InProgressFile {
  id: string;
  filename: string;
  state: FileUploadState;
  error?: string;
}

/**
 * What this file will be stored as, or `null` with the reason it is refused.
 * The rule is the validation layer's, so the browser cannot accept a file the
 * server then refuses — the disagreement that made `.xsd` charts fail.
 */
function resolveUpload(file: File): { contentType: string } | { error: string } {
  const contentType = resolveChartFileContentType(file.name, file.type);
  if (contentType === null) {
    return { error: `Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}` };
  }

  if (file.size === 0) return { error: EMPTY_FILE };

  if (file.size > MAX_FILE_SIZE) {
    return { error: `File exceeds ${MAX_FILE_SIZE_LABEL} limit.` };
  }

  return { contentType };
}

let fileIdCounter = 0;
function generateFileId(): string {
  fileIdCounter += 1;
  return `upload-${fileIdCounter}-${Date.now()}`;
}

const UPLOAD_FAILED = "Upload failed. Please try again.";

export function ChartFileUpload({
  chartId,
  uploadedFiles,
  onFilesChange,
  onUploadingChange,
}: ChartFileUploadProps) {
  const [inProgress, setInProgress] = useState<InProgressFile[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  // A batch finishes after awaits, by which time a file may have been removed; it adds
  // to the list as it stands then, not the list it started with.
  const latestFilesRef = useRef(uploadedFiles);
  // Counted in the upload handler, not read from state in an effect: the create form
  // hides this box inside an <Activity> while its supplies view shows, and a hidden
  // Activity runs no effects, so an effect would never report the upload's end.
  const activeBatchesRef = useRef(0);

  const isUploading = inProgress.some((f) => f.state === "uploading");

  useEffect(() => {
    latestFilesRef.current = uploadedFiles;
  }, [uploadedFiles]);

  const changeFiles = useCallback(
    (files: UploadedFile[]) => {
      latestFilesRef.current = files;
      onFilesChange(files);
    },
    [onFilesChange],
  );

  const markFailed = useCallback((localId: string, error: string) => {
    setInProgress((prev) =>
      prev.map((f) => (f.id === localId ? { ...f, state: "error" as const, error } : f)),
    );
  }, []);

  const handleDismiss = useCallback((localId: string) => {
    setInProgress((prev) => prev.filter((f) => f.id !== localId));
  }, []);

  const handleRemove = useCallback(
    (key: string) => {
      changeFiles(latestFilesRef.current.filter((f) => f.key !== key));
    },
    [changeFiles],
  );

  const uploadSingleFile = useCallback(
    async (file: File, localId: string, contentType: string) => {
      try {
        const result = await getPresignedUploadUrl({
          fileName: file.name,
          contentType,
          fileSize: file.size,
          category: "files",
          projectId: chartId || "unsaved",
        });

        if (!result.success) {
          markFailed(localId, result.error);
          return null;
        }

        const uploadResponse = await fetch(result.url, {
          method: "PUT",
          body: file,
          // The signed URL commits to this exact type, so it is also what the
          // stored object carries and what the record will read back.
          headers: { "Content-Type": contentType },
        });

        if (!uploadResponse.ok) {
          throw new Error("Upload failed");
        }

        return {
          key: result.key,
          filename: file.name,
          mimeType: contentType,
          fileSize: file.size,
        } satisfies UploadedFile;
      } catch (error) {
        console.error(`File upload failed for ${file.name}:`, error);
        markFailed(localId, UPLOAD_FAILED);
        return null;
      }
    },
    [chartId, markFailed],
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []);
      e.target.value = "";

      if (selectedFiles.length === 0) return;

      // Validate all files first
      const errors: string[] = [];
      const validFiles: { file: File; contentType: string }[] = [];

      for (const file of selectedFiles) {
        const resolved = resolveUpload(file);
        if ("error" in resolved) {
          errors.push(resolved.error);
        } else {
          validFiles.push({ file, contentType: resolved.contentType });
        }
      }

      // Show unique errors
      const uniqueErrors = [...new Set(errors)];
      setValidationErrors(uniqueErrors);

      if (validFiles.length === 0) return;

      // Clear validation errors for valid files
      if (errors.length === 0) {
        setValidationErrors([]);
      }

      // Start uploading valid files
      const newInProgress: InProgressFile[] = validFiles.map(({ file }) => ({
        id: generateFileId(),
        filename: file.name,
        state: "uploading" as const,
      }));

      setInProgress((prev) => [...prev, ...newInProgress]);
      activeBatchesRef.current += 1;
      if (activeBatchesRef.current === 1) onUploadingChange?.(true);

      const results: UploadedFile[] = [];
      try {
        for (let i = 0; i < validFiles.length; i++) {
          const uploaded = await uploadSingleFile(
            validFiles[i].file,
            newInProgress[i].id,
            validFiles[i].contentType,
          );
          if (uploaded) {
            results.push(uploaded);
            setInProgress((prev) => prev.filter((f) => f.id !== newInProgress[i].id));
          }
        }

        if (results.length > 0) {
          changeFiles([...latestFilesRef.current, ...results]);
        }
      } finally {
        activeBatchesRef.current -= 1;
        if (activeBatchesRef.current === 0) onUploadingChange?.(false);
      }
    },
    [changeFiles, uploadSingleFile, onUploadingChange],
  );

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_CHART_FILE_EXTENSIONS.join(",")}
        onChange={handleFileSelect}
        className="hidden"
        aria-label="Upload working copy files"
      />

      <Button
        type="button"
        variant="outline"
        disabled={isUploading}
        onClick={() => inputRef.current?.click()}
      >
        {isUploading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Uploading...
          </>
        ) : (
          <>
            <Upload className="size-4" />
            Upload Working Copies
          </>
        )}
      </Button>

      {validationErrors.length > 0 && (
        <div aria-live="polite">
          {validationErrors.map((error, i) => (
            <p key={i} className="text-destructive text-xs">
              {error}
            </p>
          ))}
        </div>
      )}

      {inProgress.map((file) => (
        <div
          key={file.id}
          className="border-border flex items-center gap-2 rounded-lg border px-3 py-2"
        >
          {file.state === "uploading" && (
            <Loader2 className="text-muted-foreground size-4 shrink-0 animate-spin" />
          )}
          <span className="text-foreground flex-1 truncate text-sm">{file.filename}</span>
          {file.state === "error" && (
            <>
              <span className="text-destructive text-xs">{file.error}</span>
              <button
                type="button"
                onClick={() => handleDismiss(file.id)}
                className="text-muted-foreground hover:text-foreground rounded p-0.5 transition-colors"
                aria-label={`Dismiss ${file.filename}`}
              >
                <X className="size-4" />
              </button>
            </>
          )}
        </div>
      ))}

      {uploadedFiles.map((file) => (
        <div
          key={file.key}
          className="border-border flex items-center gap-2 rounded-lg border px-3 py-2"
        >
          <span className="text-foreground flex-1 truncate text-sm">{file.filename}</span>
          <span className="text-muted-foreground text-xs">{formatFileSize(file.fileSize)}</span>
          <button
            type="button"
            onClick={() => handleRemove(file.key)}
            className="text-muted-foreground hover:text-foreground rounded p-0.5 transition-colors"
            aria-label={`Remove ${file.filename}`}
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
