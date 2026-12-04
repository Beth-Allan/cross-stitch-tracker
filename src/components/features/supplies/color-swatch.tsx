import { cn } from "@/lib/utils";

/* ─── Luminance Check ───────────────────────────────────────────────────────── */

export function needsBorder(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.85;
}

/* ─── Size Config ───────────────────────────────────────────────────────────── */

const sizeConfig = {
  sm: { classes: "h-5 w-5 rounded-full", label: "20px" },
  md: { classes: "h-7 w-7 rounded-full", label: "28px" },
  lg: { classes: "h-12 w-12 rounded-lg", label: "48px" },
} as const;

/* ─── Component ─────────────────────────────────────────────────────────────── */

interface ColorSwatchProps {
  /** Null when the maker publishes no colour value. */
  hexColor: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * A filled circle in the supply's colour. With no published colour it is the ring alone, never a
 * stand-in shade, and since the ring is then the only sign it carries a name for screen readers.
 */
export function ColorSwatch({ hexColor, size = "md", className }: ColorSwatchProps) {
  const config = sizeConfig[size];

  if (hexColor === null) {
    return (
      <div
        role="img"
        aria-label="No published colour"
        className={cn(config.classes, "ring-border shrink-0 ring-1", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        config.classes,
        "shrink-0 shadow-sm",
        needsBorder(hexColor) && "ring-border ring-1",
        className,
      )}
      style={{ backgroundColor: hexColor }}
      aria-hidden="true"
    />
  );
}
