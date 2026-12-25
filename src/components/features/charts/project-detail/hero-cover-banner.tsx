"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { FocalPointEditor } from "./focal-point-editor";

interface HeroCoverBannerProps {
  imageUrl: string | null;
  chartName: string;
  chartId: string;
  focalPointX: number | null;
  focalPointY: number | null;
}

/**
 * Full-width cover banner for the project detail hero.
 * Renders the cover image with object-contain over a blurred background
 * fill for visual weight. Returns null when no image.
 *
 * overflow-hidden is on the inner image wrapper so the focal point
 * action bar (rendered by FocalPointEditor) appears below the image
 * in normal document flow and is not clipped. The image is passed to
 * FocalPointEditor as children, with a ref to it, so its click area is
 * sized to the picture and not to the blurred fill either side.
 */
export function HeroCoverBanner({
  imageUrl,
  chartName,
  chartId,
  focalPointX,
  focalPointY,
}: HeroCoverBannerProps) {
  const [imgError, setImgError] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  if (!imageUrl || imgError) return null;

  return (
    <div className="bg-muted w-full rounded-lg">
      <FocalPointEditor
        chartId={chartId}
        initialFocalPoint={
          focalPointX != null && focalPointY != null ? { x: focalPointX, y: focalPointY } : null
        }
        imageUrl={imageUrl}
        imageRef={imageRef}
      >
        <div className="relative max-h-64 overflow-hidden rounded-lg max-[767px]:max-h-40 md:max-h-48">
          <Image
            src={imageUrl}
            alt=""
            fill
            aria-hidden="true"
            className="scale-110 object-cover opacity-60 blur-[20px]"
            unoptimized
          />
          <Image
            ref={imageRef}
            src={imageUrl}
            alt={`Cover for ${chartName}`}
            width={1200}
            height={800}
            priority
            className="relative mx-auto max-h-64 w-full object-contain max-[767px]:max-h-40 md:max-h-48"
            onError={() => setImgError(true)}
            unoptimized
          />
        </div>
      </FocalPointEditor>
    </div>
  );
}
