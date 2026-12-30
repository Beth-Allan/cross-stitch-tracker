"use client";

import { useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPresignedDownloadUrl } from "@/lib/actions/storage/upload-actions";
import { useSteadyImageUrl } from "@/components/hooks/use-steady-image-url";
import { cn } from "@/lib/utils";
import { FormField } from "../form-primitives/form-field";
import { FileChoice } from "./part-files-field";
import { useFilePicker } from "./use-file-picker";
import { PICTURE_BOX, type PictureChoice } from "./use-part-picture";

/** A picture the part has: its key in storage, and its address, null when none could be made. */
export interface SavedPictureData {
  pictureKey: string;
  url: string | null;
}

/** A picture kept through a page refresh, or words in its place when it cannot be shown. */
function SavedPicture({
  picture: { pictureKey, url },
  alt,
  className,
}: {
  picture: SavedPictureData;
  alt: string;
  className?: string;
}) {
  const steadyUrl = useSteadyImageUrl(url);
  /** What stands in for an address that failed: a fresh one, or null once that fails too */
  const [standIn, setStandIn] = useState<{ failed: string; url: string | null } | null>(null);
  const isStandIn = standIn !== null && standIn.failed === steadyUrl;
  const shownUrl = isStandIn ? standIn.url : steadyUrl;

  /** An address works for an hour, and a part can be opened on a page left open longer than that. */
  async function handleError(failed: string) {
    if (isStandIn) {
      setStandIn({ ...standIn, url: null });
      return;
    }
    try {
      const fresh = await getPresignedDownloadUrl(pictureKey);
      setStandIn({ failed, url: fresh.success ? fresh.url : null });
    } catch (error) {
      console.error("Asking for a picture's address again failed:", error);
      setStandIn({ failed, url: null });
    }
  }

  return (
    <div
      className={cn(
        "bg-muted flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg",
        className,
      )}
    >
      {steadyUrl && shownUrl ? (
        <img
          src={shownUrl}
          alt={alt}
          // Every part's panel is on the page, folded away: only an open one's picture downloads
          loading="lazy"
          onError={() => void handleError(steadyUrl)}
          className="size-full object-contain"
        />
      ) : (
        <p className="text-muted-foreground px-3 text-center text-xs">
          The picture couldn&apos;t be loaded just now.
        </p>
      )}
    </div>
  );
}

/** The open part's picture. */
export function PartPicture({
  name,
  picture,
  isUploading,
  onChange,
}: {
  name: string;
  /** Null when the part has none */
  picture: SavedPictureData | null;
  isUploading: boolean;
  onChange: () => void;
}) {
  if (!picture) {
    return (
      <button
        type="button"
        onClick={onChange}
        disabled={isUploading}
        className="border-border text-muted-foreground hover:bg-accent focus-visible:ring-ring flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs outline-none focus-visible:ring-2 disabled:opacity-50"
      >
        <Camera className="size-5" strokeWidth={1.5} aria-hidden="true" />
        {isUploading ? "Uploading..." : "Add picture"}
      </button>
    );
  }
  return (
    <div className="text-center">
      <SavedPicture picture={picture} alt={name} className="w-full" />
      <button
        type="button"
        onClick={onChange}
        disabled={isUploading}
        className="text-primary focus-visible:ring-ring mt-1.5 min-h-11 rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 disabled:opacity-50 md:min-h-6"
      >
        {isUploading ? "Uploading..." : "Change photo"}
      </button>
    </div>
  );
}

interface PictureFieldProps {
  choice: PictureChoice;
  disabled: boolean;
  label: string;
  /** What the button says while there is no picture */
  addLabel: string;
  /** What the hidden file box is called */
  pickerLabel: string;
  hint?: string;
  /** The picture the part has now, where the form shows it and lets her take it off */
  saved?: { picture: SavedPictureData; name: string };
}

/** A picture in a form: the one she picked, else the one the part has, else a way to add one. */
export function PictureField({
  choice,
  disabled,
  label,
  addLabel,
  pickerLabel,
  hint,
  saved,
}: PictureFieldProps) {
  const picker = useFilePicker(pickerLabel, choice.pick, PICTURE_BOX);
  const { file } = choice;

  return (
    <div className="min-w-0">
      <FormField label={label} hint={hint} error={choice.problem ?? undefined}>
        {file ? (
          <ul>
            <FileChoice
              filename={file.name}
              icon={<Camera className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />}
              onRemove={choice.unpick}
              disabled={disabled}
            />
          </ul>
        ) : saved && !choice.takenOff ? (
          <div className="flex items-center gap-2">
            <SavedPicture picture={saved.picture} alt={saved.name} className="w-28 shrink-0" />
            <Button
              type="button"
              variant="ghost"
              onClick={picker.open}
              disabled={disabled}
              className="min-h-11 md:min-h-0"
            >
              Change photo
            </Button>
            <button
              type="button"
              onClick={choice.takeOff}
              disabled={disabled}
              aria-label="Take the picture off this part"
              className="text-muted-foreground hover:bg-accent focus-visible:ring-ring ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2 disabled:opacity-50 md:size-8"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={picker.open}
            disabled={disabled}
            className="border-border text-muted-foreground hover:bg-accent focus-visible:ring-ring flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm outline-none focus-visible:ring-2 disabled:opacity-50 md:min-h-0"
          >
            <Camera className="size-4" aria-hidden="true" />
            {addLabel}
          </button>
        )}
        {picker.input}
      </FormField>
    </div>
  );
}
