"use client";

import { useState } from "react";
import { Scissors } from "lucide-react";
import { STATUS_GRADIENT_CLASSES } from "@/components/features/gallery/gallery-utils";
import { useSteadyImageUrl } from "@/components/hooks/use-steady-image-url";
import type { ProjectStatus } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

/** A project's cover beside its name, or the scissors where it has none that can be shown. */
export function SmallCover({
  url,
  status,
  className,
}: {
  url: string | null;
  status: ProjectStatus;
  className: string;
}) {
  const steadyUrl = useSteadyImageUrl(url);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const isShown = steadyUrl !== null && steadyUrl !== failedUrl;

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-md",
        !isShown && STATUS_GRADIENT_CLASSES[status],
        className,
      )}
    >
      {isShown ? (
        <img
          src={steadyUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(steadyUrl)}
          className="size-full object-cover"
        />
      ) : (
        <Scissors aria-hidden="true" className="text-muted-foreground/20 size-4" strokeWidth={1} />
      )}
    </span>
  );
}
