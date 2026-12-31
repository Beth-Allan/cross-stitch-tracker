"use client";

import { useRef, useState } from "react";
import { Plus, Activity, Hash, TrendingUp, Calendar } from "lucide-react";
import { useHandBack } from "@/components/hooks/use-keyboard-place";
import { Button } from "@/components/ui/button";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { editSessionOf, type EditSessionData } from "./edit-session";
import { GiveSessionsBar } from "./give-sessions-bar";
import { stitchesForNoPart } from "./session-part-names";
import { SessionTable } from "./session-table";
import { LogSessionModal, type LogSessionModalProps } from "./log-session-modal";
import type {
  StitchSessionRow,
  ProjectSessionStats,
  ActiveProjectForPicker,
} from "@/types/session";

import { ProjectCompletionEstimate } from "@/components/features/stats/project-completion-estimate";
import { formatCalendarDate } from "@/lib/utils/calendar-date";
import type { CompletionEstimateState } from "@/types/stats";

interface ProjectSessionsTabProps {
  /** null when the session query failed -- distinct from [], which means "none logged yet" */
  sessions: StitchSessionRow[] | null;
  /** null when the stats query failed -- zeros would read as a project never stitched */
  stats: ProjectSessionStats | null;
  imageUrls: Record<string, string>;
  activeProjects: ActiveProjectForPicker[];
  projectId: string;
  /**
   * This project's own figures. `activeProjects` only carries active statuses, so a
   * finished or unstarted project is missing from it -- and this tab logs against the
   * project regardless of status, so the over-total question needs them from here.
   */
  projectTotals?: LogSessionModalProps["lockedProjectTotals"];
  completionEstimate?: CompletionEstimateState;
  /** Lists only the sessions with stitches for no part, until `onShowAll` */
  isOnlyNoPart?: boolean;
  onShowAll?: () => void;
}

const NO_ESTIMATE_LINE = {
  "not-enough-logged": "Not enough stitching logged yet to estimate",
  failed: "Couldn't work out an estimate right now",
} as const;

function formatActiveSince(date: Date | null): string {
  if (!date) return "\u2014";
  return formatCalendarDate(date, { month: "short", year: "numeric" });
}

interface MiniStatCardProps {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  mono: boolean;
}

function MiniStatCard({ label, value, icon: Icon, mono }: MiniStatCardProps) {
  return (
    <div className="rounded-lg bg-stone-50 p-4 dark:bg-stone-800/50">
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icon className="text-muted-foreground size-[13px]" strokeWidth={1.5} />
        <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          {label}
        </span>
      </div>
      <p
        className={`text-foreground text-lg font-semibold ${mono ? "font-mono tabular-nums" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}

export function ProjectSessionsTab({
  sessions,
  stats,
  imageUrls,
  activeProjects,
  projectId,
  projectTotals,
  completionEstimate,
  isOnlyNoPart = false,
  onShowAll,
}: ProjectSessionsTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editSession, setEditSession] = useState<EditSessionData | null>(null);
  /** The sessions ticked to give to a part; null while she is not picking any */
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string> | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [selectRef, backToSelect] = useHandBack<HTMLButtonElement>();
  const parts = projectTotals?.parts ?? [];
  const hasParts = parts.length > 0;
  const picking = hasParts ? selectedIds : null;

  const handleToggle = (sessionId: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (!next.delete(sessionId)) next.add(sessionId);
      return next;
    });
  };

  const handleEditSession = (session: StitchSessionRow) => {
    setEditSession(editSessionOf(session));
    setModalOpen(true);
  };

  const handleOpenLog = () => {
    setEditSession(null);
    setModalOpen(true);
  };

  if (sessions === null) {
    return (
      <div className="space-y-4">
        <DataUnavailable label="This project's sessions" />
        <div className="text-center">
          <Button onClick={handleOpenLog}>
            <Plus className="mr-1.5 size-4" />
            Log Session
          </Button>
        </div>
        <LogSessionModal
          isOpen={modalOpen}
          onOpenChange={setModalOpen}
          activeProjects={activeProjects}
          imageUrls={imageUrls}
          lockedProjectId={projectId}
          lockedProjectTotals={projectTotals}
        />
      </div>
    );
  }

  const hasSessions = sessions.length > 0;

  // Empty state
  if (!hasSessions) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground text-sm">No sessions logged for this project yet.</p>
        <div className="mt-4">
          <Button onClick={handleOpenLog}>
            <Plus className="mr-1.5 size-4" />
            Log Session
          </Button>
        </div>
        <LogSessionModal
          isOpen={modalOpen}
          onOpenChange={setModalOpen}
          activeProjects={activeProjects}
          imageUrls={imageUrls}
          lockedProjectId={projectId}
          lockedProjectTotals={projectTotals}
        />
      </div>
    );
  }

  const forNoPart = sessions.filter(
    (session) => !session.parts.some(({ partId }) => parts.some(({ id }) => id === partId)),
  ).length;

  const listed = isOnlyNoPart
    ? sessions.filter((session) => stitchesForNoPart(session, parts) > 0)
    : sessions;

  const handleShowAll = () => {
    onShowAll?.();
    // The link goes once it is used, so the keyboard is handed to the button beside it
    backToSelect(headerRef.current);
  };

  const summaryStats: MiniStatCardProps[] | null =
    stats === null
      ? null
      : [
          {
            label: "TOTAL STITCHES",
            value: stats.totalStitches.toLocaleString(),
            icon: Activity,
            mono: true,
          },
          {
            label: "SESSIONS LOGGED",
            value: String(stats.sessionsLogged),
            icon: Hash,
            mono: true,
          },
          {
            label: "AVG PER SESSION",
            value: stats.avgPerSession.toLocaleString(),
            icon: TrendingUp,
            mono: true,
          },
          {
            label: "ACTIVE SINCE",
            value: formatActiveSince(stats.activeSince),
            icon: Calendar,
            mono: false,
          },
        ];

  return (
    <div>
      {summaryStats !== null ? (
        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {summaryStats.map((stat) => (
            <MiniStatCard key={stat.label} {...stat} />
          ))}
        </div>
      ) : (
        <div className="mb-6">
          <DataUnavailable label="This project's session totals" />
        </div>
      )}

      {completionEstimate && (
        <div className="mb-6">
          {typeof completionEstimate === "string" ? (
            <p className="text-muted-foreground text-sm">{NO_ESTIMATE_LINE[completionEstimate]}</p>
          ) : (
            <ProjectCompletionEstimate estimate={completionEstimate} />
          )}
        </div>
      )}

      <div ref={headerRef}>
        {picking ? (
          <GiveSessionsBar
            projectId={projectId}
            parts={parts}
            selected={sessions.filter(({ id }) => picking.has(id))}
            onClose={() => {
              setSelectedIds(null);
              backToSelect(headerRef.current);
            }}
          />
        ) : (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground text-sm">
              {isOnlyNoPart ? (
                <>
                  Showing the {listed.length} with no part ·{" "}
                  <button
                    type="button"
                    onClick={handleShowAll}
                    className="text-primary focus-visible:ring-ring min-h-11 rounded-md font-medium outline-none hover:underline focus-visible:ring-2 md:min-h-6"
                  >
                    Show all {sessions.length}
                  </button>
                </>
              ) : (
                <>
                  {sessions.length} session{sessions.length !== 1 ? "s" : ""} logged
                  {hasParts && forNoPart > 0 && ` · ${forNoPart} for no part`}
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              {hasParts && (
                <Button
                  ref={selectRef}
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedIds(new Set())}
                  className="min-h-11 md:min-h-0"
                >
                  Select
                </Button>
              )}
              {!isOnlyNoPart && (
                <Button onClick={handleOpenLog} size="sm" className="min-h-11 md:min-h-0">
                  <Plus className="mr-1.5 size-3.5" />
                  Log Session
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <SessionTable
        sessions={listed}
        parts={parts}
        selection={picking ? { ids: picking, onToggle: handleToggle } : undefined}
        onEditSession={handleEditSession}
      />

      <LogSessionModal
        isOpen={modalOpen}
        onOpenChange={setModalOpen}
        activeProjects={activeProjects}
        imageUrls={imageUrls}
        editSession={editSession}
        lockedProjectId={projectId}
        lockedProjectTotals={projectTotals}
      />
    </div>
  );
}
