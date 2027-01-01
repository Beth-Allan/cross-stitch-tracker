"use client";

import { ChevronDown, ChevronRight, Link2, ShoppingBag } from "lucide-react";
import { FILLED_BAG } from "@/components/features/charts/chart-mark-button";
import { cn } from "@/lib/utils";
import { STATUS_CONFIG } from "@/lib/utils/status";
import type { ProjectStatus } from "@/generated/prisma/client";

export const STATUS_GROUP_ORDER: ProjectStatus[] = [
  "KITTING",
  "IN_PROGRESS",
  "ON_HOLD",
  "UNSTARTED",
  "KITTED",
];

/**
 * Shared projects are under a heading of their own, and a project marked "Kit up first" is under
 * that one, whatever its status.
 */
export type ShoppingGroup = ProjectStatus | "KIT_UP_FIRST" | "SHARED";

const OWN_HEADINGS = { SHARED: "Shared projects", KIT_UP_FIRST: "Kit up first" };

export const SHOPPING_GROUP_ORDER: ShoppingGroup[] = ["KIT_UP_FIRST", ...STATUS_GROUP_ORDER];

interface StatusGroupProps {
  group: ShoppingGroup;
  count: number;
  isExpanded: boolean;
  onToggle: () => void;
  onSelectAll: () => void;
  children: React.ReactNode;
}

export function StatusGroup({
  group,
  count,
  isExpanded,
  onToggle,
  onSelectAll,
  children,
}: StatusGroupProps) {
  const label =
    group === "SHARED" || group === "KIT_UP_FIRST"
      ? OWN_HEADINGS[group]
      : STATUS_CONFIG[group].label;

  return (
    <div role="group" aria-labelledby={`group-${group}`}>
      <div className="flex items-center justify-between py-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          className="flex items-center gap-2"
          id={`group-${group}`}
        >
          {isExpanded ? (
            <ChevronDown className="text-muted-foreground h-4 w-4" />
          ) : (
            <ChevronRight className="text-muted-foreground h-4 w-4" />
          )}
          {group === "SHARED" ? (
            <Link2 aria-hidden="true" className="text-muted-foreground size-4" />
          ) : group === "KIT_UP_FIRST" ? (
            <ShoppingBag
              aria-hidden="true"
              strokeWidth={1.75}
              className={cn(
                "size-4 fill-[var(--status-kitting-dot)] text-[var(--status-kitting-text)]",
                FILLED_BAG,
              )}
            />
          ) : (
            <span
              aria-hidden="true"
              className={cn("h-2 w-2 rounded-full", STATUS_CONFIG[group].dotClass)}
            />
          )}
          <span className="text-[11px] font-semibold tracking-wider uppercase">{label}</span>
          <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold">
            {count}
          </span>
        </button>
        <button
          type="button"
          onClick={onSelectAll}
          className="text-progress-foreground hover:text-selected-foreground text-xs font-medium transition-colors"
          aria-label={
            group === "SHARED" ? "Select all shared projects" : `Select all ${label} projects`
          }
        >
          Select all
        </button>
      </div>
      {isExpanded && children}
    </div>
  );
}
