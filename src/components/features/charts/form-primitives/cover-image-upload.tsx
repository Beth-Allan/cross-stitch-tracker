"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import {
  getPresignedUploadUrl,
  getPresignedDownloadUrl,
} from "@/lib/actions/storage/upload-actions";
import {
  ALLOWED_IMAGE_TYPES,
  EMPTY_FILE,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_LABEL,
} from "@/lib/validations/upload";
import { cn } from "@/lib/utils";

type UploadState = "idle" | "uploading" | "complete" | "error" | "resolving" | "loadFailed";

const LINK_FAILED =
  "This chart has a cover, but it couldn't be loaded just now. It hasn't been removed.";
const PICTURE_FAILED = "The cover picture couldn't be opened. Try again, or choose another.";

/** Check if a URL string looks like an R2 object key (not a displayable URL). */
function isR2Key(url: string): boolean {
  return !url.startsWith("http") && !url.startsWith("blob:") && !url.startsWith("data:");
}

interface CoverImageUploadProps {
  currentImageUrl?: string | null;
  onUploadComplete: (key: string) => void;
  onRemove: () => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function CoverImageUpload({
  currentImageUrl,
  onUploadComplete,
  onRemove,
  onUploadingChange,
}: CoverImageUploadProps) {
  const needsResolving = !!currentImageUrl && isR2Key(currentImageUrl);
  const [state, setState] = useState<UploadState>(
    needsResolving ? "resolving" : currentImageUrl ? "complete" : "idle",
  );
  const [preview, setPreview] = useState<string | null>(
    needsResolving ? null : (currentImageUrl ?? null),
  );
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadedKeyRef = useRef<string | null>(null);

  // Resolve R2 key to presigned URL on mount when editing an existing chart
  useEffect(() => {
    if (!currentImageUrl || !isR2Key(currentImageUrl)) return;
    // The picture just uploaded from here is already on screen
    if (currentImageUrl === uploadedKeyRef.current) return;

    let cancelled = false;
    // Only a box with nothing else to show: a picture on screen or an upload under way stays
    const showLoadFailed = () =>
      setState((now) => (now === "resolving" || now === "idle" ? "loadFailed" : now));
    async function resolve() {
      try {
        const result = await getPresignedDownloadUrl(currentImageUrl!);
        if (cancelled) return;
        if (result.success) {
          setPreview(result.url);
          setState("complete");
        } else {
          showLoadFailed();
        }
      } catch (error) {
        console.error("Load cover image preview failed:", error);
        if (!cancelled) showLoadFailed();
      }
    }
    void resolve();
    return () => {
      cancelled = true;
    };
  }, [currentImageUrl, loadAttempt]);

  const validateFile = useCallback((file: File): string | null => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      return "Invalid file type. Please upload a PNG, JPG, or WebP image.";
    }
    if (file.size === 0) return EMPTY_FILE;
    if (file.size > MAX_FILE_SIZE) {
      return `File is too large. Maximum size is ${MAX_FILE_SIZE_LABEL}.`;
    }
    return null;
  }, []);

  const uploadFile = useCallback(
    async (file: File) => {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        setState("error");
        return;
      }

      setState("uploading");
      onUploadingChange?.(true);
      setError(null);

      try {
        const result = await getPresignedUploadUrl({
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
          category: "covers",
          projectId: "unsaved",
        });

        if ("success" in result && !result.success) {
          setError(result.error);
          setState("error");
          return;
        }

        if (!("url" in result)) {
          setError("Failed to get upload URL.");
          setState("error");
          return;
        }

        const uploadResponse = await fetch(result.url, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type },
        });

        if (!uploadResponse.ok) {
          throw new Error("Upload failed");
        }

        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);
        setAspectRatio(null);
        setImgError(false);
        setState("complete");
        uploadedKeyRef.current = result.key;
        onUploadComplete(result.key);
      } catch (error) {
        console.error("Cover image upload failed:", error);
        setError("Upload failed. Please try again.");
        setState("error");
      } finally {
        onUploadingChange?.(false);
      }
    },
    [onUploadComplete, onUploadingChange, validateFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) {
        void uploadFile(file);
      }
    },
    [uploadFile],
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        void uploadFile(file);
      }
      // Reset so the same file can be re-selected
      e.target.value = "";
    },
    [uploadFile],
  );

  const handleRemove = useCallback(() => {
    if (preview && preview.startsWith("blob:")) {
      URL.revokeObjectURL(preview);
    }
    setPreview(null);
    setAspectRatio(null);
    setState("idle");
    setError(null);
    onRemove();
  }, [preview, onRemove]);

  const coverNotShown = state === "loadFailed" || (state === "complete" && imgError);

  const failure = !coverNotShown ? error : imgError ? PICTURE_FAILED : LINK_FAILED;

  function handleTryAgain() {
    setError(null);
    if (!coverNotShown) {
      setState(currentImageUrl ? "loadFailed" : "idle");
      return;
    }
    setImgError(false);
    if (!currentImageUrl || !isR2Key(currentImageUrl)) {
      setState("complete");
      return;
    }
    // Ask storage even for a picture just uploaded: the copy in hand is the one that failed
    uploadedKeyRef.current = null;
    setState("resolving");
    setLoadAttempt((n) => n + 1);
  }

  const openFilePicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openFilePicker();
      }
    },
    [openFilePicker],
  );

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={handleFileSelect}
        className="hidden"
        aria-hidden="true"
      />

      {state === "resolving" ? (
        <div className="border-border flex h-48 items-center justify-center rounded-lg border-2 border-dashed">
          <Loader2 className="text-muted-foreground/50 size-6 animate-spin" />
        </div>
      ) : state === "complete" && preview && !imgError ? (
        <div
          className={cn(
            "border-border bg-muted relative overflow-hidden rounded-lg border-2",
            !aspectRatio && "h-48",
          )}
          style={aspectRatio ? { aspectRatio, maxHeight: "18rem" } : undefined}
        >
          <img
            src={preview}
            alt="Cover image preview"
            className="h-full w-full object-contain"
            onLoad={(e) => {
              const img = e.currentTarget;
              setAspectRatio(`${img.naturalWidth}/${img.naturalHeight}`);
            }}
            onError={() => setImgError(true)}
          />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-2 right-2 rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
            aria-label="Remove cover image"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          aria-label={failure ? `Upload cover image. ${failure}` : "Upload cover image"}
          onClick={openFilePicker}
          onKeyDown={handleKeyDown}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={cn(
            "flex h-48 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors",
            isDragOver
              ? "border-primary bg-primary/10"
              : "border-border hover:border-primary/50 hover:bg-primary/5",
            (state === "error" || coverNotShown) && "border-destructive",
          )}
        >
          {state === "uploading" ? (
            <>
              <Loader2 className="text-muted-foreground/50 mb-2 size-6 animate-spin" />
              <span className="text-muted-foreground text-sm">Uploading...</span>
            </>
          ) : state === "error" || coverNotShown ? (
            <div className="px-4 text-center">
              <p className="text-destructive text-sm">{failure}</p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTryAgain();
                }}
                onKeyDown={(e) => e.stopPropagation()}
                className="text-destructive mt-1 text-xs underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <Upload className="text-muted-foreground/50 mb-2 size-6" strokeWidth={1.5} />
              <span className="text-muted-foreground text-sm">
                Drop an image here or click to upload
              </span>
              <span className="text-muted-foreground/70 text-xs">
                PNG, JPG up to {MAX_FILE_SIZE_LABEL}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
