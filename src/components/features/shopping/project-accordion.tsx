"use client";

import { Fragment, useCallback, useMemo, useState } from "react";
import { Search } from "lucide-react";
import Image from "next/image";
import { getObjectPositionStyle } from "@/lib/utils/focal-point";
import { formatNumber } from "@/lib/utils/format-number";
import { isStillToBuy, type SupplyLine } from "@/lib/utils/kitting";
import { FINISHED_STATUSES } from "@/lib/utils/series-progress";
import { KitUpFirstBag } from "@/components/features/charts/kit-up-first-bag";
import { SizeBadge } from "@/components/features/charts/size-badge";
import { StatusBadge } from "@/components/features/charts/status-badge";
import { StatusGroup, SHOPPING_GROUP_ORDER, type ShoppingGroup } from "./status-group";
import { SelectionCounter } from "./selection-counter";
import { EmptyState } from "@/components/ui/empty-state";
import { EntryRow, FabricGroup, SupplyGroup } from "./entry-row";
import { SharedEntryRow } from "./shared-entry-row";
import type { SharedShoppingEntry, ShoppingCartProject } from "@/types/dashboard";
import type { OnUpdateAcquired, ShoppingFabricLine, ShoppingLine } from "@/types/shopping";

function buildIndex<T>(items: T[], entryIdOf: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const entryId = entryIdOf(item);
    const arr = map.get(entryId);
    if (arr) arr.push(item);
    else map.set(entryId, [item]);
  }
  return map;
}

const entryOfLine = ({ projectId }: ShoppingLine) => projectId;
const entryOfFabric = ({ sharedIn, projectId }: ShoppingFabricLine) => sharedIn?.id ?? projectId;

/** What a row says is left to buy, or null where nothing is listed. */
function leftToBuyLabel(
  supplies: SupplyLine[],
  { fabrics, hasFabric }: { fabrics: number; hasFabric: boolean },
): string | null {
  const left = supplies.filter(isStillToBuy).length + fabrics;
  if (left > 0) return `${left} item${left !== 1 ? "s" : ""} needed`;
  if (supplies.length === 0) return null;
  // Fabric is a line on the list only once the chart's size is known, so its absence is said here.
  return hasFabric ? "all bought" : "all bought but the fabric";
}

interface ProjectAccordionProps {
  projects: ShoppingCartProject[];
  shared: SharedShoppingEntry[];
  /** What is ticked: a project's id, or shared projects' own */
  selectedIds: Set<string>;
  imageUrls: Record<string, string>;
  /** Every row's supplies, ticked or not: it opens to what it needs before it is ticked. */
  threads: ShoppingLine[];
  beads: ShoppingLine[];
  specialty: ShoppingLine[];
  fabrics: ShoppingFabricLine[];
  onToggle: (entryId: string) => void;
  onSelectAll: () => void;
  selectAllLabel: string;
  onSelectGroup: (entryIds: string[]) => void;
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
  shared,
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

  const threadsByEntry = useMemo(() => buildIndex(threads, entryOfLine), [threads]);
  const beadsByEntry = useMemo(() => buildIndex(beads, entryOfLine), [beads]);
  const specialtyByEntry = useMemo(() => buildIndex(specialty, entryOfLine), [specialty]);
  const fabricsByEntry = useMemo(() => buildIndex(fabrics, entryOfFabric), [fabrics]);

  const supplyContext = { selectedIds, onUpdateAcquired, pendingIds, failedIds };
  const suppliesOf = (entryId: string) => (
    <>
      <SupplyGroup
        {...supplyContext}
        label="Threads"
        type="thread"
        supplies={threadsByEntry.get(entryId) ?? []}
        allSupplies={threads}
      />
      <SupplyGroup
        {...supplyContext}
        label="Beads"
        type="bead"
        supplies={beadsByEntry.get(entryId) ?? []}
        allSupplies={beads}
      />
      <SupplyGroup
        {...supplyContext}
        label="Specialty"
        type="specialty"
        supplies={specialtyByEntry.get(entryId) ?? []}
        allSupplies={specialty}
      />
      <FabricGroup fabrics={fabricsByEntry.get(entryId) ?? []} />
    </>
  );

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

  if (projects.length + shared.length === 0) {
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
        {shared.length > 0 && (
          <StatusGroup
            group="SHARED"
            count={shared.length}
            isExpanded={!collapsedGroups.has("SHARED")}
            onToggle={() => onToggleGroup("SHARED")}
            onSelectAll={() => onSelectGroup(shared.map((entry) => entry.sharedProjectsId))}
          >
            <div className="flex flex-col gap-2">
              {shared.map((entry) => {
                const id = entry.sharedProjectsId;
                return (
                  <SharedEntryRow
                    key={id}
                    entry={entry}
                    imageUrls={imageUrls}
                    leftToBuy={leftToBuyLabel(
                      [...entry.threads, ...entry.beads, ...entry.specialty],
                      {
                        fabrics: entry.fabrics.length,
                        hasFabric: entry.projects.every(
                          ({ hasFabric, status }) => hasFabric || FINISHED_STATUSES.has(status),
                        ),
                      },
                    )}
                    isSelected={selectedIds.has(id)}
                    onToggle={() => onToggle(id)}
                    isExpanded={expandedIds.has(id)}
                    onToggleExpand={() => toggleExpand(id)}
                  >
                    {suppliesOf(id)}
                  </SharedEntryRow>
                );
              })}
            </div>
          </StatusGroup>
        )}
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
                  const imageUrl = imageUrls[project.coverThumbnailUrl ?? ""];

                  const projectThreads = threadsByEntry.get(project.projectId) ?? [];
                  const projectBeads = beadsByEntry.get(project.projectId) ?? [];
                  const projectSpecialty = specialtyByEntry.get(project.projectId) ?? [];

                  const { count: totalStitches, approximate } = project.total;
                  const details = [
                    project.designerName,
                    leftToBuyLabel([...projectThreads, ...projectBeads, ...projectSpecialty], {
                      fabrics: project.fabricNeeded ? 1 : 0,
                      hasFabric: project.hasFabric,
                    }),
                    totalStitches > 0
                      ? `${formatNumber(totalStitches)} stitches${approximate ? " (approx.)" : ""}`
                      : null,
                  ].filter((detail) => detail !== null);

                  return (
                    <EntryRow
                      key={project.projectId}
                      name={project.projectName}
                      isSelected={selectedIds.has(project.projectId)}
                      onToggle={() => onToggle(project.projectId)}
                      isExpanded={expandedIds.has(project.projectId)}
                      onToggleExpand={() => toggleExpand(project.projectId)}
                      cover={
                        imageUrl ? (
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
                        )
                      }
                      badge={<StatusBadge status={project.status} />}
                      details={
                        <>
                          {details.map((detail, index) => (
                            <Fragment key={detail}>
                              {index > 0 && <span aria-hidden="true">·</span>}
                              <span>{detail}</span>
                            </Fragment>
                          ))}
                          <SizeBadge total={project.total} />
                        </>
                      }
                      mark={
                        <div className="-my-1 -mr-1 w-11 shrink-0">
                          {project.canKitUpFirst && (
                            <KitUpFirstBag
                              chartId={project.chartId}
                              chartName={project.projectName}
                              marked={project.kitUpFirst}
                            />
                          )}
                        </div>
                      }
                    >
                      {suppliesOf(project.projectId)}
                      {projectThreads.length +
                        projectBeads.length +
                        projectSpecialty.length +
                        (fabricsByEntry.get(project.projectId)?.length ?? 0) ===
                        0 && (
                        <div className="text-muted-foreground px-4 py-6 text-center text-sm">
                          No supply data for this project
                        </div>
                      )}
                    </EntryRow>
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
