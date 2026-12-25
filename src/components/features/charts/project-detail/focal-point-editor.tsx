"use client";

import { useState, useTransition, useRef, useCallback, useEffect } from "react";
import { Crosshair } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateFocalPoint } from "@/lib/actions/focal-point-actions";
import { containedPictureBox, type PictureBox } from "@/lib/utils/focal-point";
import { FocalPointClickArea } from "./focal-point-click-area";

interface FocalPointEditorProps {
  chartId: string;
  initialFocalPoint: { x: number; y: number } | null;
  imageUrl: string | null;
  /** The cover itself, so the click area can be laid over it and not the banner around it */
  imageRef?: React.RefObject<HTMLImageElement | null>;
  children?: React.ReactNode;
}

/**
 * Focal point editor for the hero banner.
 * Provides click-to-set interface with crosshair marker, crop guide preview,
 * and save/cancel/reset controls. `children` is the image; it is wrapped in
 * its own positioned box together with the edit button and the click area,
 * so the click area covers the image alone (`imageRef` narrows it to the
 * picture, for a cover that does not fill the banner). The action bar renders after
 * that box — inside it, the click area would sit on top of Save and Cancel.
 */
export function FocalPointEditor({
  chartId,
  initialFocalPoint,
  imageUrl,
  imageRef,
  children,
}: FocalPointEditorProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [pendingPoint, setPendingPoint] = useState<{
    x: number;
    y: number;
  } | null>(initialFocalPoint);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [pictureBox, setPictureBox] = useState<PictureBox | null>(null);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isEditMode || !containerRef.current) return;
    const el = containerRef.current;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize({ width: rect.width, height: rect.height });
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isEditMode]);

  useEffect(() => {
    const image = imageRef?.current;
    if (!isEditMode || !image) return;

    const measure = () => {
      const { width, height } = image.getBoundingClientRect();
      const box = containedPictureBox(
        { width, height },
        { width: image.naturalWidth, height: image.naturalHeight },
      );
      setPictureBox(box);
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(image);
    image.addEventListener("load", measure);
    return () => {
      observer.disconnect();
      image.removeEventListener("load", measure);
    };
  }, [isEditMode, imageRef]);

  const handleImageClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!isEditMode) return;
      const target = event.currentTarget;
      const rect = target.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      setPendingPoint({ x, y });
    },
    [isEditMode],
  );

  function handleEnterEditMode() {
    setIsEditMode(true);
    setPendingPoint(initialFocalPoint);
  }

  function handleSave() {
    if (!pendingPoint) return;
    startTransition(async () => {
      try {
        const result = await updateFocalPoint(chartId, pendingPoint.x, pendingPoint.y);
        if (result.success) {
          setIsEditMode(false);
          toast.success("Focal point saved");
        } else {
          toast.error(result.error ?? "Couldn't save focal point. Try again.");
        }
      } catch (error) {
        console.error("Focal point save failed:", error);
        toast.error("Couldn't save focal point. Try again.");
      }
    });
  }

  function handleCancel() {
    setPendingPoint(initialFocalPoint);
    setIsEditMode(false);
  }

  function handleReset() {
    startTransition(async () => {
      try {
        const result = await updateFocalPoint(chartId, null, null);
        if (result.success) {
          setPendingPoint(null);
          setIsEditMode(false);
          toast.success("Focal point reset");
        } else {
          toast.error(result.error ?? "Couldn't reset focal point. Try again.");
        }
      } catch (error) {
        console.error("Focal point reset failed:", error);
        toast.error("Couldn't reset focal point. Try again.");
      }
    });
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape" && isEditMode) {
      handleCancel();
    }
  }

  if (!imageUrl) return <>{children}</>;

  return (
    <>
      <div className="relative">
        {children}
        {!isEditMode && (
          <button
            onClick={handleEnterEditMode}
            className="absolute top-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/70 hover:text-white"
            aria-label="Set focal point for cover image"
            title="Set Focal Point"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
        )}

        {isEditMode && (
          <FocalPointClickArea
            pendingPoint={pendingPoint}
            containerSize={pictureBox ?? containerSize}
            pictureBox={pictureBox}
            onImageClick={handleImageClick}
            onKeyDown={handleKeyDown}
            onPlace={() => setPendingPoint({ x: 0.5, y: 0.5 })}
            containerRef={containerRef}
          />
        )}
      </div>

      {isEditMode && (
        <div
          className="border-border bg-card/90 animate-in slide-in-from-bottom-1 flex items-center gap-2 border-t p-2 backdrop-blur-sm duration-200"
          onKeyDown={handleKeyDown}
        >
          <Button size="sm" onClick={handleSave} disabled={isPending || !pendingPoint}>
            {isPending ? "Saving..." : "Save"}
          </Button>
          <Button size="sm" variant="outline" onClick={handleCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleReset}
            disabled={isPending}
            className="ml-auto"
          >
            Reset to Center
          </Button>
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {pendingPoint &&
          `Focal point set at ${Math.round(pendingPoint.x * 100)}%, ${Math.round(pendingPoint.y * 100)}%`}
      </div>
    </>
  );
}
