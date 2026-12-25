import type { CSSProperties } from "react";

/**
 * Converts stored focal point (0-1 normalized) to CSS object-position value.
 * Returns undefined when no focal point is set (browser defaults to 50% 50%).
 */
export function getObjectPositionStyle(
  focalPointX: number | null | undefined,
  focalPointY: number | null | undefined,
): CSSProperties | undefined {
  if (focalPointX == null || focalPointY == null) return undefined;
  return { objectPosition: `${focalPointX * 100}% ${focalPointY * 100}%` };
}

export interface Size {
  width: number;
  height: number;
}

export interface PictureBox extends Size {
  left: number;
  top: number;
}

/**
 * Where a frame draws a picture under `object-fit: contain`: scaled to fit, and centred.
 * Null until the picture has a size, which is before it loads.
 */
export function containedPictureBox(frame: Size, picture: Size): PictureBox | null {
  if (picture.width <= 0 || picture.height <= 0) return null;
  const scale = Math.min(frame.width / picture.width, frame.height / picture.height);
  const width = picture.width * scale;
  const height = picture.height * scale;
  return { left: (frame.width - width) / 2, top: (frame.height - height) / 2, width, height };
}
