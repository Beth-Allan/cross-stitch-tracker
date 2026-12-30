"use client";

import { useState, useMemo } from "react";
import { Camera, ChevronUp, ChevronDown, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCalendarDate } from "@/lib/utils/calendar-date";
import { formatNumber } from "@/lib/utils/format-number";
import type { LoggingPart, SessionSort, StitchSessionRow } from "@/types/session";
import { partsOfSession, SessionPartNames } from "./session-part-names";

type SortField = SessionSort["field"];
type SortDir = SessionSort["dir"];

const NO_PARTS: LoggingPart[] = [];

/** Tick boxes on every row, in place of the edit buttons. */
interface SessionSelection {
  ids: ReadonlySet<string>;
  onToggle: (sessionId: string) => void;
}

interface SessionTableProps {
  sessions: StitchSessionRow[];
  /** The one project's parts, where the rows are all its own; rows of many projects carry theirs */
  parts?: LoggingPart[];
  selection?: SessionSelection;
  showProjectName?: boolean;
  onEditSession?: (session: StitchSessionRow) => void;
  /**
   * For a list that arrives one page at a time, already in order: sorting here would only
   * reorder the page, so a header asks for a new order instead. Left out, the table sorts itself.
   */
  serverSort?: { sort: SessionSort; onSortChange: (sort: SessionSort) => void };
}

function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function SortHeader({
  field,
  label,
  activeField,
  activeDir,
  onSort,
  align = "left",
}: {
  field: SortField;
  label: string;
  activeField: SortField;
  activeDir: SortDir;
  onSort: (field: SortField) => void;
  align?: "left" | "right";
}) {
  const isActive = activeField === field;
  const ArrowIcon = activeDir === "asc" ? ChevronUp : ChevronDown;

  return (
    <th
      role="columnheader"
      aria-sort={isActive ? (activeDir === "asc" ? "ascending" : "descending") : undefined}
      onClick={() => onSort(field)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSort(field);
        }
      }}
      tabIndex={0}
      className={`cursor-pointer px-4 py-3 text-xs font-semibold tracking-wider uppercase select-none ${
        align === "right" ? "text-right" : "text-left"
      } text-muted-foreground`}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {isActive && <ArrowIcon className="size-3 text-emerald-500" />}
      </span>
    </th>
  );
}

/** What the row shows, so that two sessions on one date do not sound the same. */
function selectLabel(session: StitchSessionRow, projectParts: LoggingPart[]): string {
  const names = partsOfSession(session, projectParts).map(({ name }) => name);
  return [
    `Select the session of ${formatCalendarDate(session.date)}`,
    `${formatNumber(session.stitchCount)} stitches`,
    session.timeSpentMinutes !== null && formatTime(session.timeSpentMinutes),
    names.join(" and "),
  ]
    .filter(Boolean)
    .join(", ");
}

function SelectBox({
  session,
  projectParts,
  selection,
}: {
  session: StitchSessionRow;
  projectParts: LoggingPart[];
  selection: SessionSelection;
}) {
  return (
    <input
      type="checkbox"
      checked={selection.ids.has(session.id)}
      onChange={() => selection.onToggle(session.id)}
      aria-label={selectLabel(session, projectParts)}
      className="border-border accent-primary size-4 shrink-0 rounded"
    />
  );
}

export function SessionTable({
  sessions,
  parts = NO_PARTS,
  selection,
  showProjectName = false,
  onEditSession,
  serverSort,
}: SessionTableProps) {
  const [localSort, setLocalSort] = useState<SessionSort>({ field: "date", dir: "desc" });
  const sort = serverSort?.sort ?? localSort;
  const changeSort = serverSort?.onSortChange ?? setLocalSort;
  const isSortedByServer = serverSort !== undefined;

  const handleSort = (field: SortField) => {
    changeSort({ field, dir: sort.field === field && sort.dir === "desc" ? "asc" : "desc" });
  };

  const sortedSessions = useMemo(() => {
    if (isSortedByServer) return sessions;
    return [...sessions].sort((a, b) => {
      let cmp = 0;
      switch (sort.field) {
        case "date":
          cmp = a.date.getTime() - b.date.getTime();
          break;
        case "stitches":
          cmp = a.stitchCount - b.stitchCount;
          break;
        case "time":
          cmp = (a.timeSpentMinutes ?? 0) - (b.timeSpentMinutes ?? 0);
          break;
      }
      return sort.dir === "desc" ? -cmp : cmp;
    });
  }, [sessions, sort, isSortedByServer]);

  const partsOf = (session: StitchSessionRow) => session.projectParts ?? parts;
  const showParts = sessions.some((session) => partsOf(session).length > 0);

  if (sessions.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground text-sm">No sessions logged yet.</p>
      </div>
    );
  }

  // While picking, a tap anywhere on a phone's card ticks it
  const Card = selection ? "label" : "div";

  return (
    <>
      <div className="bg-card border-border hidden overflow-x-auto rounded-xl border md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-border border-b">
              {selection && <th className="w-10" aria-label="Select" />}
              <SortHeader
                field="date"
                label="Date"
                activeField={sort.field}
                activeDir={sort.dir}
                onSort={handleSort}
              />
              {showProjectName && (
                <th
                  role="columnheader"
                  className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold tracking-wider uppercase"
                >
                  Project
                </th>
              )}
              {showParts && (
                <th
                  role="columnheader"
                  className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold tracking-wider uppercase"
                >
                  Part
                </th>
              )}
              <SortHeader
                field="stitches"
                label="Stitches"
                activeField={sort.field}
                activeDir={sort.dir}
                onSort={handleSort}
              />
              <SortHeader
                field="time"
                label="Time"
                activeField={sort.field}
                activeDir={sort.dir}
                onSort={handleSort}
              />
              <th
                role="columnheader"
                className="text-muted-foreground w-10 px-4 py-3"
                aria-label="Photo"
              >
                <Camera className="size-3.5" />
              </th>
              {!selection && <th className="w-10" aria-label="Actions" />}
            </tr>
          </thead>
          <tbody>
            {sortedSessions.map((session) => (
              <tr
                key={session.id}
                className="group border-border/50 hover:bg-muted/50 border-b transition-colors last:border-b-0"
              >
                {selection && (
                  <td>
                    <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                      <SelectBox
                        session={session}
                        projectParts={partsOf(session)}
                        selection={selection}
                      />
                    </label>
                  </td>
                )}
                <td className="text-foreground px-4 py-3 whitespace-nowrap tabular-nums">
                  {formatCalendarDate(session.date)}
                </td>
                {showProjectName && (
                  <td className="text-foreground px-4 py-3">{session.projectName}</td>
                )}
                {showParts && (
                  <td className="text-foreground px-4 py-3">
                    <SessionPartNames session={session} projectParts={partsOf(session)} />
                  </td>
                )}
                <td className="text-foreground px-4 py-3 whitespace-nowrap tabular-nums">
                  {session.stitchCount.toLocaleString()}
                </td>
                <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
                  {session.timeSpentMinutes != null
                    ? formatTime(session.timeSpentMinutes)
                    : "\u2014"}
                </td>
                <td className="px-4 py-3">
                  {session.photoKey && (
                    <Camera className="size-3.5 text-emerald-500" strokeWidth={1.5} />
                  )}
                </td>
                {!selection && (
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onEditSession?.(session)}
                      className="hover:bg-muted text-muted-foreground flex min-h-11 min-w-11 items-center justify-center rounded-md p-1.5 transition-all md:opacity-0 md:group-hover:opacity-100"
                      aria-label="Edit session"
                    >
                      <Pencil className="size-3.5" strokeWidth={1.5} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 md:hidden">
        {sortedSessions.map((session) => (
          <Card
            key={session.id}
            className={cn(
              "bg-card border-border flex items-center gap-3 rounded-xl border px-4 py-3",
              selection && "cursor-pointer",
            )}
          >
            {selection && (
              <SelectBox session={session} projectParts={partsOf(session)} selection={selection} />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-foreground text-sm font-medium tabular-nums">
                  {formatCalendarDate(session.date)}
                </span>
                {session.photoKey && (
                  <Camera className="size-3 text-emerald-500" strokeWidth={1.5} />
                )}
              </div>
              {showProjectName && session.projectName && (
                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                  {session.projectName}
                </p>
              )}
              {partsOf(session).length > 0 && (
                <p className="text-foreground mt-0.5 text-xs">
                  <SessionPartNames session={session} projectParts={partsOf(session)} />
                </p>
              )}
              <div className="text-muted-foreground mt-1 flex items-center gap-3 text-xs tabular-nums">
                <span>{session.stitchCount.toLocaleString()} stitches</span>
                <span>
                  {session.timeSpentMinutes != null
                    ? formatTime(session.timeSpentMinutes)
                    : "\u2014"}
                </span>
              </div>
            </div>
            {!selection && (
              <button
                type="button"
                onClick={() => onEditSession?.(session)}
                className="hover:bg-muted text-muted-foreground flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md transition-colors"
                aria-label="Edit session"
              >
                <Pencil className="size-4" strokeWidth={1.5} />
              </button>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
