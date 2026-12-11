"use client";

import { useQueryStates, parseAsInteger, parseAsString, parseAsStringLiteral } from "nuqs";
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
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatTime } from "@/lib/utils/format-time";
import { SORT_FIELDS, SORT_DIRS } from "@/app/(dashboard)/stats/search-params";
import type { SessionHistoryData } from "@/types/stats";

type SortField = (typeof SORT_FIELDS)[number];

interface SessionHistoryTableProps {
  data: SessionHistoryData;
  /** null when the project list failed to load -- distinct from [], which means "no projects" */
  projects: { id: string; name: string }[] | null;
}

export function SessionHistoryTable({ data, projects }: SessionHistoryTableProps) {
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    sort: parseAsStringLiteral([...SORT_FIELDS]).withDefault("date"),
    dir: parseAsStringLiteral([...SORT_DIRS]).withDefault("desc"),
    project: parseAsString.withDefault("all"),
  });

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

  return (
    <div className="space-y-4">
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

      <div className="border-border bg-card rounded-xl border">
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

      {data.totalPages > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-sm">
            Page {data.page} of {data.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void setParams({ page: params.page - 1 })}
              disabled={params.page <= 1}
              aria-label="Previous"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void setParams({ page: params.page + 1 })}
              disabled={params.page >= data.totalPages}
              aria-label="Next"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
