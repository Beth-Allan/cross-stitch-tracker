"use client";

import { useRef, useState, useTransition } from "react";
import { useQueryStates } from "nuqs";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { PageControls } from "@/components/ui/page-controls";
import { cn } from "@/lib/utils";
import { sessionsSearchParams } from "@/app/(dashboard)/sessions/search-params";
import { SessionTable } from "./session-table";
import { LogSessionModal } from "./log-session-modal";
import type {
  ActiveProjectForPicker,
  SessionListPage,
  SessionSort,
  StitchSessionRow,
} from "@/types/session";

interface SessionsPageClientProps {
  /** null when the session query failed -- distinct from a total of 0, which means "none logged yet" */
  sessionList: SessionListPage | null;
  activeProjects: ActiveProjectForPicker[];
  projectsUnavailable: boolean;
  imageUrls: Record<string, string>;
}

export function SessionsPageClient({
  sessionList,
  activeProjects,
  projectsUnavailable,
  imageUrls,
}: SessionsPageClientProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editSession, setEditSession] = useState<{
    id: string;
    projectId: string;
    date: string;
    stitchCount: number;
    timeSpentMinutes: number | null;
    photoKey: string | null;
    projectName: string;
  } | null>(null);

  const listTopRef = useRef<HTMLDivElement>(null);
  const [isLoadingPage, startTransition] = useTransition();
  // Not shallow: the rows live on the server, and a shallow update would change only the address
  const [params, setParams] = useQueryStates(sessionsSearchParams, {
    shallow: false,
    startTransition,
  });

  const handleSortChange = ({ field, dir }: SessionSort) => {
    void setParams({ sort: field, dir, page: 1 });
  };

  const handlePageChange = (page: number) => {
    void setParams({ page });
    listTopRef.current?.scrollIntoView({ block: "start" });
  };

  const handleEditSession = (session: StitchSessionRow) => {
    setEditSession({
      id: session.id,
      projectId: session.projectId,
      date: session.date.toISOString().split("T")[0],
      stitchCount: session.stitchCount,
      timeSpentMinutes: session.timeSpentMinutes,
      photoKey: session.photoKey,
      projectName: session.projectName,
    });
    setModalOpen(true);
  };

  const handleOpenLog = () => {
    setEditSession(null);
    setModalOpen(true);
  };

  return (
    <div>
      {sessionList === null ? (
        <div className="space-y-4">
          <DataUnavailable label="Your sessions" />
          <div className="text-center">
            <Button onClick={handleOpenLog}>
              <Plus className="mr-1.5 size-4" />
              Log Session
            </Button>
          </div>
        </div>
      ) : sessionList.total > 0 ? (
        <div ref={listTopRef}>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-muted-foreground text-sm">
              {sessionList.total.toLocaleString()} session{sessionList.total !== 1 ? "s" : ""}{" "}
              logged
            </p>
            <Button onClick={handleOpenLog} size="sm">
              <Plus className="mr-1.5 size-3.5" />
              Log Session
            </Button>
          </div>

          <div
            aria-busy={isLoadingPage}
            className={cn("mb-4 transition-opacity", isLoadingPage && "opacity-60")}
          >
            <SessionTable
              sessions={sessionList.sessions}
              showProjectName={true}
              onEditSession={handleEditSession}
              serverSort={{
                sort: { field: params.sort, dir: params.dir },
                onSortChange: handleSortChange,
              }}
            />
          </div>

          <PageControls
            page={sessionList.page}
            totalPages={sessionList.totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-muted-foreground text-sm">
            No stitching sessions logged yet. Use the Log Stitches button to record your first
            session.
          </p>
          <div className="mt-4">
            <Button onClick={handleOpenLog}>
              <Plus className="mr-1.5 size-4" />
              Log Session
            </Button>
          </div>
        </div>
      )}

      <LogSessionModal
        isOpen={modalOpen}
        onOpenChange={setModalOpen}
        activeProjects={activeProjects}
        projectsUnavailable={projectsUnavailable}
        imageUrls={imageUrls}
        editSession={editSession}
      />
    </div>
  );
}
