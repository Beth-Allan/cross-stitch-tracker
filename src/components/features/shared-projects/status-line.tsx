import type { ProjectStatus } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";
import { STATUS_CONFIG } from "@/lib/utils/status";

/** A project's status in one quiet line: its dot and its name. */
export function StatusLine({ status }: { status: ProjectStatus }) {
  const { label, dotClass, textClass } = STATUS_CONFIG[status];
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", dotClass)} />
      <span className={cn("font-medium", textClass)}>{label}</span>
    </span>
  );
}
