"use client";

import { Fragment, useCallback, useMemo, useState } from "react";
import { CheckSquare, ChevronRight, Search, Square } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { getObjectPositionStyle } from "@/lib/utils/focal-point";
import { formatNumber } from "@/lib/utils/format-number";
import { isStillToBuy } from "@/lib/utils/kitting";
import { getEffectiveStitchCount } from "@/lib/utils/size-category";
import { KitUpFirstBag } from "@/components/features/charts/kit-up-first-bag";
import { SizeBadge } from "@/components/features/charts/size-badge";
import { StatusBadge } from "@/components/features/charts/status-badge";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { StatusGroup, SHOPPING_GROUP_ORDER, type ShoppingGroup } from "./status-group";
import { SelectionCounter } from "./selection-counter";
import { EmptyState } from "@/components/ui/empty-state";
import { QuantityControl } from "./quantity-control";
import type {
  ShoppingCartProject,
  ShoppingSupplyNeed,
  ShoppingFabricNeed,
} from "@/types/dashboard";
import type { OnUpdateAcquired } from "@/types/shopping";
import { brandWithLine } from "@/lib/utils/supply-label";
import { DiscontinuedLine } from "@/components/features/supplies/discontinued-mark";

function buildIndex<T extends { projectId: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const arr = map.get(item.projectId);
    if (arr) arr.push(item);
    else map.set(item.projectId, [item]);
  }
  return map;
}

/** What the row says is left to buy, or null for a project with nothing listed. */
function leftToBuyLabel(
  project: ShoppingCartProject,
  supplies: ShoppingSupplyNeed[],
): string | null {
  const left = supplies.filter(isStillToBuy).length + (project.fabricNeeded ? 1 : 0);
  if (left > 0) return `${left} item${left !== 1 ? "s" : ""} needed`;
  if (supplies.length === 0) return null;
  // Fabric is a line on the list only once the chart's size is known, so its absence is said here.
  return project.hasFabric ? "all bought" : "all bought but the fabric";
}

interface ProjectAccordionProps {
  projects: ShoppingCartProject[];
  selectedIds: Set<string>;
  imageUrls: Record<string, string>;
  /** Every project's supplies, ticked or not: a row opens to what it needs before it is ticked. */
  threads: ShoppingSupplyNeed[];
  beads: ShoppingSupplyNeed[];
  specialty: ShoppingSupplyNeed[];
  fabrics: ShoppingFabricNeed[];
  onToggle: (projectId: string) => void;
  onSelectAll: () => void;
  selectAllLabel: string;
  onSelectGroup: (projectIds: string[]) => void;
  onUpdateAcquired: OnUpdateAcquired;
  pendingIds: Set<string>;
  failedIds: Set<string>;
  collapsedGroups: Set<ShoppingGroup>;
  onToggleGroup: (group: ShoppingGroup) => void;
  isSearchActive: boolean;
  selectedCount: number;
  totalCount: number;
  visibleCount: number;
  visibleSelectedCount: number;
}

export function ProjectAccordion({
  projects,
  selectedIds,
  imageUrls,
  threads,
  beads,
  specialty,
  fabrics,
  onToggle,
  onSelectAll,
  selectAllLabel,
  onSelectGroup,
  onUpdateAcquired,
  pendingIds,
  failedIds,
  collapsedGroups,
  onToggleGroup,
  isSearchActive,
  selectedCount,
  totalCount,
  visibleCount,
  visibleSelectedCount,
}: ProjectAccordionProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const toggleExpand = useCallback((projectId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  }, []);

  const groupedProjects = useMemo(() => {
    const map = new Map<ShoppingGroup, ShoppingCartProject[]>();
    for (const project of projects) {
      const group = project.kitUpFirst ? "KIT_UP_FIRST" : project.status;
      map.set(group, [...(map.get(group) ?? []), project]);
    }
    return map;
  }, [projects]);

  const threadsByProject = useMemo(() => buildIndex(threads), [threads]);
  const beadsByProject = useMemo(() => buildIndex(beads), [beads]);
  const specialtyByProject = useMemo(() => buildIndex(specialty), [specialty]);
  const fabricsByProject = useMemo(() => buildIndex(fabrics), [fabrics]);

  const counterHeader = (
    <div className="mb-4 flex items-center justify-between">
      <SelectionCounter
        selectedCount={selectedCount}
        totalCount={totalCount}
        visibleCount={visibleCount}
        visibleSelectedCount={visibleSelectedCount}
        isSearchActive={isSearchActive}
      />
      <button
        type="button"
        onClick={onSelectAll}
        className="text-progress-foreground hover:text-selected-foreground text-xs font-medium transition-colors"
      >
        {selectAllLabel}
      </button>
    </div>
  );

  if (projects.length === 0) {
    return (
      <div>
        {counterHeader}
        <EmptyState
          icon={Search}
          title={isSearchActive ? "No projects match your search" : "No projects need supplies"}
          description={
            isSearchActive
              ? "Try a different name or clear the search"
              : "Projects with supply needs will appear here"
          }
        />
      </div>
    );
  }

  return (
    <div>
      {counterHeader}

      <div className="flex flex-col gap-4">
        {SHOPPING_GROUP_ORDER.map((group) => {
          const groupProjects = groupedProjects.get(group);
          if (!groupProjects || groupProjects.length === 0) return null;

          return (
            <StatusGroup
              key={group}
              group={group}
              count={groupProjects.length}
              isExpanded={!collapsedGroups.has(group)}
              onToggle={() => onToggleGroup(group)}
              onSelectAll={() => onSelectGroup(groupProjects.map((p) => p.projectId))}
            >
              <div className="flex flex-col gap-2">
                {groupProjects.map((project) => {
                  const isSelected = selectedIds.has(project.projectId);
                  const isExpanded = expandedIds.has(project.projectId);
                  const imageUrl = imageUrls[project.coverThumbnailUrl ?? ""];

                  const projectThreads = threadsByProject.get(project.projectId) ?? [];
                  const projectBeads = beadsByProject.get(project.projectId) ?? [];
                  const projectSpecialty = specialtyByProject.get(project.projectId) ?? [];
                  const projectFabric = fabricsByProject.get(project.projectId)?.[0];

                  const { count: totalStitches, approximate } = getEffectiveStitchCount(
                    project.stitchCount,
                    project.stitchesWide,
                    project.stitchesHigh,
                  );
                  const details = [
                    project.designerName,
                    leftToBuyLabel(project, [
                      ...projectThreads,
                      ...projectBeads,
                      ...projectSpecialty,
                    ]),
                    totalStitches > 0
                      ? `${formatNumber(totalStitches)} stitches${approximate ? " (approx.)" : ""}`
                      : null,
                  ].filter((detail) => detail !== null);

                  return (
                    <div
                      key={project.projectId}
                      className={cn(
                        "overflow-hidden rounded-xl border",
                        isSelected ? "border-selected-border" : "border-border",
                      )}
                    >
                      <div className="bg-card flex items-center gap-3 p-3">
                        <button
                          type="button"
                          onClick={() => onToggle(project.projectId)}
                          role="checkbox"
                          aria-checked={isSelected}
                          className={cn(
                            "shrink-0",
                            isSelected ? "text-progress-foreground" : "text-muted-foreground/40",
                          )}
                          aria-label={
                            isSelected
                              ? `Deselect ${project.projectName}`
                              : `Select ${project.projectName}`
                          }
                        >
                          {isSelected ? (
                            <CheckSquare className="h-5 w-5" />
                          ) : (
                            <Square className="h-5 w-5" />
                          )}
                        </button>

                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={project.projectName}
                            width={40}
                            height={40}
                            className="shrink-0 rounded object-cover"
                            style={getObjectPositionStyle(project.focalPointX, project.focalPointY)}
                            loading="lazy"
                            unoptimized
                          />
                        ) : (
                          <div className="bg-muted h-10 w-10 shrink-0 rounded" />
                        )}

                        <button
                          type="button"
                          onClick={() => toggleExpand(project.projectId)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${project.projectName} supplies`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-foreground truncate text-sm font-semibold">
                                {project.projectName}
                              </span>
                              <StatusBadge status={project.status} />
                            </div>
                            <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
                              {details.map((detail, index) => (
                                <Fragment key={detail}>
                                  {index > 0 && <span aria-hidden="true">·</span>}
                                  <span>{detail}</span>
                                </Fragment>
                              ))}
                              <SizeBadge
                                stitchCount={project.stitchCount}
                                stitchesWide={project.stitchesWide}
                                stitchesHigh={project.stitchesHigh}
                              />
                            </div>
                          </div>
                          <ChevronRight
                            className={cn(
                              "text-muted-foreground h-4 w-4 shrink-0 transition-transform",
                              isExpanded && "rotate-90",
                            )}
                          />
                        </button>

                        <div className="-my-1 -mr-1 w-11 shrink-0">
                          {project.canKitUpFirst && (
                            <KitUpFirstBag
                              chartId={project.chartId}
                              chartName={project.projectName}
                              marked={project.kitUpFirst}
                            />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-border/60 border-t">
                          {projectThreads.length > 0 && (
                            <SupplyGroup
                              label="Threads"
                              count={projectThreads.length}
                              supplies={projectThreads}
                              type="thread"
                              allSelectedProjectIds={selectedIds}
                              allSupplies={threads}
                              onUpdateAcquired={onUpdateAcquired}
                              pendingIds={pendingIds}
                              failedIds={failedIds}
                            />
                          )}
                          {projectBeads.length > 0 && (
                            <SupplyGroup
                              label="Beads"
                              count={projectBeads.length}
                              supplies={projectBeads}
                              type="bead"
                              allSelectedProjectIds={selectedIds}
                              allSupplies={beads}
                              onUpdateAcquired={onUpdateAcquired}
                              pendingIds={pendingIds}
                              failedIds={failedIds}
                            />
                          )}
                          {projectSpecialty.length > 0 && (
                            <SupplyGroup
                              label="Specialty"
                              count={projectSpecialty.length}
                              supplies={projectSpecialty}
                              type="specialty"
                              allSelectedProjectIds={selectedIds}
                              allSupplies={specialty}
                              onUpdateAcquired={onUpdateAcquired}
                              pendingIds={pendingIds}
                              failedIds={failedIds}
                            />
                          )}
                          {projectFabric && (
                            <div className="border-border/30 border-t px-4 py-3">
                              <div className="text-muted-foreground mb-2 text-[11px] font-bold tracking-wider uppercase">
                                Fabric
                              </div>
                              <div className="text-sm">
                                <span>
                                  <span className="text-warning font-medium">Needs fabric</span>{" "}
                                  <span className="text-muted-foreground">
                                    · {projectFabric.stitchesWide} × {projectFabric.stitchesHigh}{" "}
                                    stitches
                                  </span>
                                </span>
                              </div>
                            </div>
                          )}
                          {projectThreads.length === 0 &&
                            projectBeads.length === 0 &&
                            projectSpecialty.length === 0 &&
                            !projectFabric && (
                              <div className="text-muted-foreground px-4 py-6 text-center text-sm">
                                No supply data for this project
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </StatusGroup>
          );
        })}
      </div>
    </div>
  );
}

function SupplyGroup({
  label,
  count,
  supplies,
  type,
  allSelectedProjectIds,
  allSupplies,
  onUpdateAcquired,
  pendingIds,
  failedIds,
}: {
  label: string;
  count: number;
  supplies: ShoppingSupplyNeed[];
  type: "thread" | "bead" | "specialty";
  allSelectedProjectIds: Set<string>;
  allSupplies: ShoppingSupplyNeed[];
  onUpdateAcquired: OnUpdateAcquired;
  pendingIds: Set<string>;
  failedIds: Set<string>;
}) {
  return (
    <div className="border-border/30 border-t px-4 py-3">
      <div className="text-muted-foreground mb-2 text-[11px] font-bold tracking-wider uppercase">
        {label} ({count})
      </div>
      <div className="flex flex-col gap-0.5">
        {supplies.map((supply) => {
          const otherProjects = allSupplies
            .filter(
              (s) =>
                s.supplyId === supply.supplyId &&
                s.projectId !== supply.projectId &&
                allSelectedProjectIds.has(s.projectId),
            )
            .map((s) => s.projectName);

          return (
            <div key={supply.junctionId} className="flex items-center gap-2.5 py-1.5">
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
                    <span className="bg-progress inline-block h-1.5 w-1.5 rounded-full" />
                    Also in {otherProjects.join(", ")}
                  </div>
                )}
              </div>
              <QuantityControl
                acquired={supply.quantityAcquired}
                required={supply.quantityRequired}
                isPending={pendingIds.has(supply.junctionId)}
                hasError={failedIds.has(supply.junctionId)}
                onChange={(newValue) => onUpdateAcquired(type, supply.junctionId, newValue)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
