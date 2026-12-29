import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SIZE_COLORS } from "@/lib/utils/size-category";
import { SIZE_TOOLTIP_TEXT } from "./gallery-format";
import type { GalleryCardData } from "./gallery-types";

interface GallerySizeLabelProps {
  size: GalleryCardData["sizeCategory"];
  className?: string;
}

export function GallerySizeLabel({ size, className }: GallerySizeLabelProps) {
  if (!size) return null;

  return (
    <Tooltip>
      <TooltipTrigger
        render={<span />}
        className={cn(
          SIZE_COLORS[size].bg,
          SIZE_COLORS[size].text,
          "cursor-default rounded-full px-2 py-0.5",
          className,
        )}
      >
        {size}
      </TooltipTrigger>
      <TooltipContent>{SIZE_TOOLTIP_TEXT[size]}</TooltipContent>
    </Tooltip>
  );
}
