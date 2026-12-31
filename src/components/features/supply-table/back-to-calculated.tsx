"use client";

import { RotateCcw } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";

/** Beside a need she typed: hands it back to the app, whose figure ("3 sk") it names. */
export function BackToCalculated({
  code,
  figure,
  onClick,
}: {
  code: string;
  figure: string;
  onClick: () => void;
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          type="button"
          onClick={onClick}
          className="text-muted-foreground hover:text-primary hover:bg-primary/5 rounded p-0.5 transition-colors"
          aria-label={`Back to calculated for ${code}`}
        >
          <RotateCcw className="h-3 w-3" />
        </TooltipTrigger>
        <TooltipContent>Back to calculated: {figure}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
