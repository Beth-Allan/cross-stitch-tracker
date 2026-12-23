"use client";

import { useEffect, useEffectEvent, useRef, useTransition } from "react";
import { useQueryStates } from "nuqs";
import Link from "next/link";
import { ArrowUpDown, Camera } from "lucide-react";
import { format, parseISO } from "date-fns";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { PageControls } from "@/components/ui/page-controls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/utils/format-time";
import { sessionHistorySearchParams } from "@/app/(dashboard)/stats/search-params";
import type { SESSION_SORT_FIELDS } from "@/lib/validations/session";
import type { SessionHistoryData } from "@/types/stats";

type SortField = (typeof SESSION_SORT_FIELDS)[number];

interface SessionHistoryTableProps {
  data: SessionHistoryData;
  /** null when the project list failed to load -- distinct from [], which means "no projects" */
  projects: { id: string; name: string }[] | null;
}

export function SessionHistoryTable({ data, projects }: SessionHistoryTableProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const [isLoadingPage, startTransition] = useTransition();
  // Not shallow: the rows live on the server, and a shallow update would change only the address
  const [params, setParams] = useQueryStates(sessionHistorySearchParams, {
    shallow: false,
    startTransition,
  });
  // The page asked for, not the one delivered, so a quick second click on Next is not lost
  const requestedPage = Math.max(1, Math.min(params.page, data.totalPages));

  // A page can stop existing, when its last session is deleted say; its rows would be none at all
  const goToLastPage = useEffectEvent(() => void setParams({ page: data.totalPages }));
  const isPastEnd = data.totalPages > 0 && data.page > data.totalPages;
  useEffect(() => {
    if (isPastEnd) goToLastPage();
  }, [isPastEnd]);

  function handleSort(field: SortField) {
    if (params.sort === field) {
      void setParams({ dir: params.dir === "asc" ? "desc" : "asc", page: 1 });
    } else {
      void setParams({ sort: field, dir: "desc", page: 1 });
    }
  }

  // The trigger shows a label from `items`; without it Base UI shows the raw value ("all", an id)
  const filterItems = [
    { value: "all", label: "All Projects" },
    ...(projects ?? []).map((p) => ({ value: p.id, label: p.name })),
  ];

  function handleProjectFilter(value: string | null) {
    void setParams({ project: value ?? "all", page: 1 });
  }

  function handlePageChange(page: number) {
    void setParams({ page });
    topRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div ref={topRef} className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-sm font-semibold">Session History</h3>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">Project</span>
          {projects === null && (
            <span role="status" className="text-muted-foreground text-xs">
              Couldn&apos;t load your projects
            </span>
          )}
          <Select value={params.project} onValueChange={handleProjectFilter} items={filterItems}>
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {filterItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        aria-busy={isLoadingPage}
        className={cn(
          "border-border bg-card rounded-xl border transition-opacity",
          isLoadingPage && "opacity-60",
        )}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <button onClick={() => handleSort("date")} className="flex items-center gap-1">
                  Date
                  {params.sort === "date" && <ArrowUpDown className="text-success h-3 w-3" />}
                </button>
              </TableHead>
              <TableHead>Project</TableHead>
              <TableHead>
                <button onClick={() => handleSort("stitches")} className="flex items-center gap-1">
                  Stitches
                  {params.sort === "stitches" && <ArrowUpDown className="text-success h-3 w-3" />}
                </button>
              </TableHead>
              <TableHead>
                <button onClick={() => handleSort("time")} className="flex items-center gap-1">
                  Time
                  {params.sort === "time" && <ArrowUpDown className="text-success h-3 w-3" />}
                </button>
              </TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.sessions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center">
                  <span className="text-muted-foreground text-sm">
                    No sessions match your filters
                  </span>
                </TableCell>
              </TableRow>
            ) : (
              data.sessions.map((item) => (
                <TableRow key={item.id} className="hover:bg-accent">
                  <TableCell className="text-muted-foreground whitespace-nowrap tabular-nums">
                    {format(parseISO(item.date), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/charts/${item.chartId}`}
                      className="decoration-muted-foreground/50 hover:decoration-foreground inline-block max-w-[200px] truncate underline"
                    >
                      {item.projectName}
                    </Link>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {item.stitchCount.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.timeSpentMinutes ? formatTime(item.timeSpentMinutes) : "--"}
                  </TableCell>
                  <TableCell className="text-center">
                    {item.hasPhoto && (
                      <Camera data-testid="photo-indicator" className="text-success h-3.5 w-3.5" />
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PageControls
        page={requestedPage}
        totalPages={data.totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
