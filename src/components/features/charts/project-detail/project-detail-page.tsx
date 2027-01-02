"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryState } from "nuqs";
import { ProjectDetailHero } from "./project-detail-hero";
import { ProjectTabs } from "./project-tabs";
import { OverviewTab } from "./overview-tab";
import { SuppliesTab } from "./supplies-tab";
import { coloursInUse, projectColours, sharedRowOf, suppliesToKit } from "./part-colours";
import { LastStitchedStrip } from "./last-stitched-strip";
import { PartsCard } from "./parts-card";
import { PartsTab } from "./parts-tab";
import { AddPartsDialog } from "./add-parts-dialog";
import { FinishProjectDialog, type ProjectOffer } from "./finish-project-dialog";
import { ShareSuppliesDialog } from "@/components/features/shared-projects/share-supplies-dialog";
import { SharedProjectsCard } from "@/components/features/shared-projects/shared-projects-card";
import { StopSharingDialog } from "@/components/features/shared-projects/stop-sharing-dialog";
import { TakeOutDialog } from "@/components/features/shared-projects/take-out-dialog";
import { ProjectSessionsTab } from "@/components/features/sessions/project-sessions-tab";
import { stitchesForNoPart } from "@/components/features/sessions/session-part-names";
import { canKitUpFirst } from "@/lib/utils/kitting";
import { lastStitchedPart, partsForLogging } from "@/lib/utils/logging-parts";
import { partsOut } from "@/lib/utils/parts-out";
import { sharedProjectsPath } from "@/lib/utils/shared-projects";
import { chartTotalStitches, countDisagreement } from "@/lib/utils/size-category";
import { filesOfPart } from "./working-copies";
import type { ProjectDetailProps } from "./types";
import type { ChartWithProject } from "@/types/chart";
import type { ProjectStatus } from "@/generated/prisma/client";
import type {
  StitchSessionRow,
  ProjectSessionStats,
  ActiveProjectForPicker,
} from "@/types/session";
import type { CompletionEstimateState } from "@/types/stats";
import type { SharedProjects, SharedSupplyRow } from "@/types/shared-projects";
import type { FabricOption } from "@/components/features/supply-table";

interface ProjectDetailPageProps {
  chart: ChartWithProject;
  imageUrls: Record<string, string>;
  supplies: ProjectDetailProps["supplies"];
  /** null when the query failed -- [] means the project genuinely has no sessions */
  sessions: StitchSessionRow[] | null;
  /** null when the query failed -- zeros would read as a project never stitched */
  sessionStats: ProjectSessionStats | null;
  activeProjects: ActiveProjectForPicker[];
  completionEstimate?: CompletionEstimateState;
  /** null when the fabric query failed -- [] means no unassigned fabric to pick */
  fabricOptions?: FabricOption[] | null;
  /** The shared projects it is in, itself included */
  sharedWith?: SharedProjects | null;
  /** The one supply list those have */
  sharedSupplies?: SharedSupplyRow[];
}

export function ProjectDetailPage({
  chart,
  imageUrls,
  supplies,
  sessions,
  sessionStats,
  activeProjects,
  completionEstimate,
  fabricOptions,
  sharedWith = null,
  sharedSupplies,
}: ProjectDetailPageProps) {
  const router = useRouter();
  // Track status locally so overview tab reorders sections on status change
  const [currentStatus, setCurrentStatus] = useState<ProjectStatus>(
    chart.project?.status ?? "UNSTARTED",
  );

  const handleStatusChange = useCallback(
    (newStatus: ProjectStatus) => {
      setCurrentStatus(newStatus);
      router.refresh(); // Revalidate server data
    },
    [router],
  );

  // Build chart data with current status for overview tab section ordering
  // Narrow overCount from Prisma's `number` to the domain-valid `1 | 2` at this boundary
  const project = useMemo(
    () =>
      chart.project
        ? { ...chart.project, status: currentStatus, overCount: chart.project.overCount as 1 | 2 }
        : null,
    [chart.project, currentStatus],
  );

  const [, setTab] = useQueryState("tab");
  const partsTabRef = useRef<HTMLButtonElement>(null);
  const sessionsTabRef = useRef<HTMLButtonElement>(null);
  const [isOnlyNoPart, setIsOnlyNoPart] = useState(false);
  const [addingParts, setAddingParts] = useState(false);
  const [justAdded, setJustAdded] = useState<{ count: number; isListed: boolean } | null>(null);
  const [offer, setOffer] = useState<ProjectOffer | null>(null);
  const parts = project?.parts ?? [];
  const inUse = supplies && coloursInUse(supplies, parts);
  const sharedList = (sharedWith && sharedSupplies) ?? null;
  const hasPartsTab = project !== null && (chart.isSAL || parts.length > 0);
  const lastStitched = lastStitchedPart(parts);
  const loggingParts = partsForLogging(parts);
  const noPartStitches =
    parts.length === 0
      ? 0
      : (sessions ?? []).reduce((sum, each) => sum + stitchesForNoPart(each, loggingParts), 0);

  // Once none is left the list is whole again, and must not shorten itself when more are logged
  if (isOnlyNoPart && noPartStitches === 0) setIsOnlyNoPart(false);

  // Once the parts she added have come in, any other number means the list has changed since, and
  // the note about them must not come back when the number does
  const allListed = justAdded?.count === parts.length;
  if (justAdded && allListed !== justAdded.isListed) {
    setJustAdded(allListed ? { ...justAdded, isListed: true } : null);
  }
  const openAddParts = () => setAddingParts(true);

  const [isSharing, setIsSharing] = useState(false);
  const canShare = project !== null && project.groupId === null && !chart.isFormalKit;
  const openShareSupplies = canShare ? () => setIsSharing(true) : undefined;
  const [isStoppingSharing, setIsStoppingSharing] = useState(false);

  const handleSeeAllParts = () => {
    void setTab("parts");
    // The link goes with the Overview, so the keyboard is handed to the tab it opened
    partsTabRef.current?.focus();
  };

  const handleGiveToPart = () => {
    setIsOnlyNoPart(true);
    void setTab("sessions");
    sessionsTabRef.current?.focus();
  };

  const handlePartsAdded = (count: number) => {
    setJustAdded({ count, isListed: false });
    void setTab("parts");
  };

  const chartWithCurrentStatus = useMemo(() => ({ ...chart, project }), [chart, project]);

  const projectTotals = project
    ? {
        chartName: chart.name,
        stitchesCompleted: project.stitchesCompleted,
        // The same total the picker and the server's over-total check use, so the
        // session box asks exactly when the server would warn
        totalStitches: chartTotalStitches(chart, project),
        parts: loggingParts,
      }
    : undefined;

  return (
    <div className="space-y-6">
      <ProjectDetailHero
        chart={chart}
        imageUrls={imageUrls}
        canKitUpFirst={
          chart.project !== null &&
          inUse !== null &&
          canKitUpFirst({
            status: chart.project.status,
            isFormalKit: chart.isFormalKit,
            hasFabric: chart.project.fabric !== null,
            supplies: suppliesToKit(inUse.supplies, chart.project, sharedList),
          })
        }
        onStatusChange={handleStatusChange}
        onAddParts={project && !hasPartsTab ? openAddParts : undefined}
        onShareSupplies={openShareSupplies}
        onStopSharing={sharedWith ? () => setIsStoppingSharing(true) : undefined}
      />

      {project && lastStitched && (
        <LastStitchedStrip
          part={lastStitched}
          file={filesOfPart(chart.files, lastStitched.id)[0]}
          logging={{
            activeProjects,
            imageUrls,
            lockedProjectId: project.id,
            lockedProjectTotals: projectTotals,
          }}
        />
      )}

      <ProjectTabs
        partsTabRef={partsTabRef}
        sessionsTabRef={sessionsTabRef}
        overviewContent={
          <OverviewTab
            chart={chartWithCurrentStatus}
            supplies={inUse && inUse.supplies}
            sharedSupplies={sharedList}
            sessionCount={sessions?.length ?? null}
            partsCard={
              project &&
              parts.length > 0 && (
                <PartsCard
                  parts={parts}
                  partsExpected={project.partsExpected}
                  partsOut={partsOut(chart, project)}
                  lastStitched={lastStitched}
                  imageUrls={imageUrls}
                  noPartStitches={noPartStitches}
                  onSeeAll={handleSeeAllParts}
                  onGiveToPart={handleGiveToPart}
                />
              )
            }
            sharedCard={
              project &&
              sharedWith && (
                <SharedProjectsCard
                  shared={sharedWith}
                  projectId={project.id}
                  imageUrls={imageUrls}
                />
              )
            }
          />
        }
        partsContent={
          hasPartsTab ? (
            <PartsTab
              projectId={project.id}
              chartId={chart.id}
              parts={inUse?.parts ?? parts}
              partsAsSaved={parts}
              chart={chart}
              threads={(inUse?.supplies.threads ?? []).map((thread) => ({
                ...thread,
                shared: sharedRowOf(sharedList, "thread", thread.threadId),
              }))}
              files={chart.files}
              colours={inUse ? projectColours(inUse.supplies) : []}
              imageUrls={imageUrls}
              partsExpected={project.partsExpected}
              disagreement={countDisagreement(chart, project)}
              justAdded={justAdded?.count ?? 0}
              onAddParts={openAddParts}
              onFinished={setOffer}
            />
          ) : undefined
        }
        suppliesContent={
          project && supplies ? (
            <SuppliesTab
              project={project}
              supplies={supplies}
              onShareSupplies={openShareSupplies}
              sharedWith={sharedWith}
              sharedSupplies={sharedSupplies}
              calculator={
                fabricOptions !== undefined
                  ? { fabricOptions, chartId: chart.id, design: chart }
                  : undefined
              }
            />
          ) : (
            <div className="text-muted-foreground py-12 text-center">
              <p className="font-heading text-lg font-semibold">No project linked</p>
              <p className="mt-1 text-sm">Create a project to manage supplies.</p>
            </div>
          )
        }
        sessionsContent={
          project ? (
            <ProjectSessionsTab
              sessions={sessions}
              stats={sessionStats}
              imageUrls={imageUrls}
              activeProjects={activeProjects}
              projectId={project.id}
              projectTotals={projectTotals}
              completionEstimate={completionEstimate}
              isOnlyNoPart={isOnlyNoPart}
              onShowAll={() => setIsOnlyNoPart(false)}
            />
          ) : (
            <div className="text-muted-foreground py-12 text-center">
              <p className="font-heading text-lg font-semibold">No project linked</p>
              <p className="mt-1 text-sm">Create a project to manage sessions.</p>
            </div>
          )
        }
      />

      {project && (
        <>
          <AddPartsDialog
            open={addingParts}
            onOpenChange={setAddingParts}
            projectId={project.id}
            partsExpected={project.partsExpected}
            onAdded={handlePartsAdded}
          />
          {canShare && (
            <ShareSuppliesDialog
              open={isSharing}
              onOpenChange={setIsSharing}
              target={{ startFrom: project.id }}
              onDone={(sharedProjectsId) => router.push(sharedProjectsPath(sharedProjectsId))}
            />
          )}
          {sharedWith &&
            (sharedWith.projects.length === 1 ? (
              <StopSharingDialog
                open={isStoppingSharing}
                onOpenChange={setIsStoppingSharing}
                sharedProjects={sharedWith}
              />
            ) : (
              <TakeOutDialog
                open={isStoppingSharing}
                onOpenChange={setIsStoppingSharing}
                sharedProjects={sharedWith}
                project={{ id: project.id, name: chart.name }}
              />
            ))}
          <FinishProjectDialog
            projectId={project.id}
            projectName={chart.name}
            offer={offer}
            onClose={() => setOffer(null)}
            onFinished={() => handleStatusChange("FINISHED")}
          />
        </>
      )}
    </div>
  );
}
