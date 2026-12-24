"use client";

import { useState } from "react";
import { Plus, Activity, Hash, TrendingUp, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataUnavailable } from "@/components/ui/data-unavailable";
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
}: ProjectSessionsTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editSession, setEditSession] = useState<{
    id: string;
    projectId: string;
    date: string;
    stitchCount: number;
    timeSpentMinutes: number | null;
    photoKey: string | null;
  } | null>(null);

  const handleEditSession = (session: StitchSessionRow) => {
    setEditSession({
      id: session.id,
      projectId: session.projectId,
      date: session.date.toISOString().split("T")[0],
      stitchCount: session.stitchCount,
      timeSpentMinutes: session.timeSpentMinutes,
      photoKey: session.photoKey,
    });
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

      <div className="mb-3 flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          {sessions.length} session{sessions.length !== 1 ? "s" : ""} logged
        </p>
        <Button onClick={handleOpenLog} size="sm" className="min-h-11 md:min-h-0">
          <Plus className="mr-1.5 size-3.5" />
          Log Session
        </Button>
      </div>

      <SessionTable sessions={sessions} onEditSession={handleEditSession} />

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
