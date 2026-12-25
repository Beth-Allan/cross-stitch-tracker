"use client";

import { Button } from "@/components/ui/button";

interface StickySaveBarProps {
  chartName: string;
  /** Create mode only: the edit page has its own way back to the project. */
  onCancel?: () => void;
  onSaveDraft?: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  /** A working copy is still uploading: a save now would leave it behind. */
  isUploading?: boolean;
  isSavingDraft?: boolean;
  saveDraftLabel?: string;
  mode?: "create" | "edit";
}

export function StickySaveBar({
  chartName,
  onCancel,
  onSaveDraft,
  onSubmit,
  isSubmitting,
  isUploading = false,
  isSavingDraft,
  saveDraftLabel,
  mode,
}: StickySaveBarProps) {
  const isEdit = mode === "edit";
  const canSave = !!chartName.trim();
  const hint = !canSave
    ? "Enter a chart name to enable saving"
    : isUploading
      ? "Wait for the working copies to finish uploading"
      : "Ready to save at any point";

  return (
    <div
      role="toolbar"
      aria-label="Form actions"
      className="border-border bg-card fixed right-0 bottom-0 left-[var(--sidebar-width,0px)] z-30 border-t transition-[left] duration-200 ease-out motion-reduce:transition-none"
    >
      <div className="mx-auto flex max-w-[720px] items-center px-4 py-3">
        <p className="text-muted-foreground mr-auto text-xs">{hint}</p>
        <div className="flex items-center gap-3">
          {!isEdit && onCancel && (
            <Button type="button" variant="ghost" disabled={isSubmitting} onClick={onCancel}>
              Cancel
            </Button>
          )}
          {!isEdit && onSaveDraft && (
            <Button
              type="button"
              variant="ghost"
              disabled={!canSave || !!isSavingDraft}
              onClick={onSaveDraft}
            >
              {saveDraftLabel}
            </Button>
          )}
          <Button
            type="button"
            disabled={!canSave || isSubmitting || isUploading}
            onClick={onSubmit}
          >
            {isEdit
              ? isSubmitting
                ? "Saving..."
                : "Save Changes"
              : isSubmitting
                ? "Creating..."
                : "Create"}
          </Button>
        </div>
      </div>
    </div>
  );
}
