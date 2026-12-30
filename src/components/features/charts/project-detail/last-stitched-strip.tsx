"use client";

import { useState } from "react";
import { Clock, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  LogSessionModal,
  type LogSessionModalProps,
} from "@/components/features/sessions/log-session-modal";
import type { ChartFileData, PartData } from "@/types/chart";
import { partLine, partPercent } from "./part-size";
import { openWorkingCopy } from "./working-copies";

interface LastStitchedStripProps {
  part: PartData;
  /** The part's pattern: its first file, where it has any */
  file: ChartFileData | undefined;
  /** What the logging box needs to open on this project */
  logging: Omit<LogSessionModalProps, "isOpen" | "onOpenChange">;
}

/** The part she last stitched, with its pattern and the logging box one tap away. */
export function LastStitchedStrip({ part, file, logging }: LastStitchedStripProps) {
  const [isLogging, setIsLogging] = useState(false);
  const percent = partPercent(part);

  return (
    <section
      aria-label="Last stitched"
      className="border-border bg-card flex flex-wrap items-center gap-3 rounded-lg border p-3"
    >
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-muted-foreground text-[11px] font-bold tracking-wider uppercase">
          Last stitched
        </p>
        <p className="font-heading text-foreground text-sm font-semibold wrap-anywhere">
          {part.name}
        </p>
        <p className="text-muted-foreground text-xs">
          {partLine(part)}
          {percent !== null && (
            <>
              {" · "}
              <span className="font-mono tabular-nums">{percent}%</span>
            </>
          )}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {file && (
          <Button
            variant="outline"
            onClick={() => void openWorkingCopy(file.id)}
            className="min-h-11 md:min-h-0"
          >
            <FileText className="size-4" data-icon="inline-start" />
            Open pattern
          </Button>
        )}
        <Button onClick={() => setIsLogging(true)} className="min-h-11 md:min-h-0">
          <Clock className="size-4" data-icon="inline-start" />
          Log Stitches
        </Button>
      </div>
      <LogSessionModal {...logging} isOpen={isLogging} onOpenChange={setIsLogging} />
    </section>
  );
}
