import { CheckSquare, ChevronRight, Square } from "lucide-react";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";
import { cn } from "@/lib/utils";
import { brandWithLine } from "@/lib/utils/supply-label";
import type { OnUpdateAcquired, ShoppingFabricLine, ShoppingLine } from "@/types/shopping";
import { QuantityControl } from "./quantity-control";

interface EntryRowProps {
  name: string;
  isSelected: boolean;
  onToggle: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  cover: React.ReactNode;
  badge?: React.ReactNode;
  details: React.ReactNode;
  /** At the end of the row, outside what opens it */
  mark?: React.ReactNode;
  /** What it opens to */
  children: React.ReactNode;
}

/** One thing to shop for: its tick, its cover and name, and what it opens to. */
export function EntryRow({
  name,
  isSelected,
  onToggle,
  isExpanded,
  onToggleExpand,
  cover,
  badge,
  details,
  mark,
  children,
}: EntryRowProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border",
        isSelected ? "border-selected-border" : "border-border",
      )}
    >
      <div className="bg-card flex items-center gap-3 p-3">
        <button
          type="button"
          onClick={onToggle}
          role="checkbox"
          aria-checked={isSelected}
          className={cn(
            "shrink-0",
            isSelected ? "text-progress-foreground" : "text-muted-foreground/40",
          )}
          aria-label={isSelected ? `Deselect ${name}` : `Select ${name}`}
        >
          {isSelected ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
        </button>

        {cover}

        <button
          type="button"
          onClick={onToggleExpand}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          aria-expanded={isExpanded}
          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${name} supplies`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-foreground truncate text-sm font-semibold">{name}</span>
              {badge}
            </div>
            <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
              {details}
            </div>
          </div>
          <ChevronRight
            className={cn(
              "text-muted-foreground h-4 w-4 shrink-0 transition-transform",
              isExpanded && "rotate-90",
            )}
          />
        </button>

        {mark}
      </div>

      {isExpanded && <div className="border-border/60 border-t">{children}</div>}
    </div>
  );
}

export function EntrySection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-border/30 border-t px-4 py-3">
      <div className="text-muted-foreground mb-2 text-[11px] font-bold tracking-wider uppercase">
        {label}
      </div>
      {children}
    </div>
  );
}

export interface SupplyGroupContext {
  /** The ids of what is ticked, a project's or shared projects' */
  selectedIds: Set<string>;
  onUpdateAcquired: OnUpdateAcquired;
  pendingIds: Set<string>;
  failedIds: Set<string>;
}

export function SupplyGroup({
  label,
  supplies,
  type,
  allSupplies,
  selectedIds,
  onUpdateAcquired,
  pendingIds,
  failedIds,
}: SupplyGroupContext & {
  label: string;
  supplies: ShoppingLine[];
  type: "thread" | "bead" | "specialty";
  allSupplies: ShoppingLine[];
}) {
  if (supplies.length === 0) return null;

  return (
    <EntrySection label={`${label} (${supplies.length})`}>
      <div className="flex flex-col gap-0.5">
        {supplies.map((supply) => {
          const otherProjects = allSupplies
            .filter(
              (s) =>
                s.supplyId === supply.supplyId &&
                s.projectId !== supply.projectId &&
                selectedIds.has(s.projectId),
            )
            .map((s) => s.projectName);

          return (
            <div key={supply.junctionId} className="py-1.5">
              <div className="flex items-center gap-2.5">
                <ColorSwatch hexColor={supply.hexColor} size="sm" />
                <div className="min-w-0 flex-1">
                  <span className="text-foreground text-sm font-medium">
                    {brandWithLine(supply.brandName, supply.lineName)} {supply.code}
                  </span>{" "}
                  <span className="text-muted-foreground text-xs">{supply.colorName}</span>
                  <DiscontinuedLine
                    discontinued={supply.discontinued}
                    substituteNote={supply.substituteNote}
                  />
                  {otherProjects.length > 0 && (
                    <div className="text-progress-foreground mt-0.5 flex items-center gap-1 text-[11px]">
                      <span className="bg-progress inline-block h-1.5 w-1.5 shrink-0 rounded-full" />
                      Also in {otherProjects.join(", ")}
                    </div>
                  )}
                </div>
                <QuantityControl
                  acquired={supply.quantityAcquired}
                  required={supply.quantityRequired}
                  soFar={!!supply.soFar}
                  isPending={pendingIds.has(supply.junctionId)}
                  hasError={failedIds.has(supply.junctionId)}
                  onChange={(newValue) => onUpdateAcquired(type, supply.junctionId, newValue)}
                />
              </div>
              {supply.soFar && (
                <p className="text-muted-foreground pl-[30px] text-xs">{supply.soFar}</p>
              )}
            </div>
          );
        })}
      </div>
    </EntrySection>
  );
}

/** A line for each project with no piece, named where several share the row. */
export function FabricGroup({ fabrics }: { fabrics: ShoppingFabricLine[] }) {
  if (fabrics.length === 0) return null;

  return (
    <EntrySection label="Fabric">
      {fabrics.map((fabric) => (
        <div key={fabric.projectId} className="py-0.5 text-sm">
          <span className="text-warning font-medium">Needs fabric</span>{" "}
          <span className="text-muted-foreground">
            · {fabric.sharedIn && `${fabric.projectName} · `}
            {fabric.stitchesWide} × {fabric.stitchesHigh} stitches
          </span>
        </div>
      ))}
    </EntrySection>
  );
}
