import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { PaceCards } from "./pace-cards";
import { MonthlyStitchChart } from "./monthly-stitch-chart";
import { DayOfWeekChart } from "./day-of-week-chart";
import { StitchingCalendar } from "./stitching-calendar";
import { SessionHistoryTable } from "./session-history-table";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import type {
  MonthlyTotal,
  CalendarDayData,
  SessionHistoryData,
  PaceMetricsData,
  DayOfWeekData,
} from "@/types/stats";

interface ActivityOverviewProps {
  paceMetrics: PaceMetricsData | null;
  monthlyTotals: MonthlyTotal[] | null;
  dayOfWeekData: DayOfWeekData[] | null;
  calendarData: CalendarDayData[] | null;
  sessionHistory: SessionHistoryData | null;
  /** null when the project list failed to load */
  projects: { id: string; name: string }[] | null;
  /** The first year the chart's and the calendar's buttons go back to. */
  firstYear: number;
  currentYear: number;
  currentMonth: number;
  hasNoSessions: boolean;
}

export function ActivityOverview({
  paceMetrics,
  monthlyTotals,
  dayOfWeekData,
  calendarData,
  sessionHistory,
  projects,
  firstYear,
  currentYear,
  currentMonth,
  hasNoSessions,
}: ActivityOverviewProps) {
  if (hasNoSessions) {
    return (
      <div className="text-muted-foreground flex min-h-[40vh] flex-col items-center justify-center gap-2">
        <p className="text-lg font-semibold">No sessions logged yet</p>
        <p className="text-sm">
          Log your first stitching session to see activity trends, calendar views, and pace metrics
          here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {paceMetrics !== null ? (
        <PaceCards paceMetrics={paceMetrics} />
      ) : (
        <DataUnavailable label="Pace metrics" />
      )}

      {monthlyTotals !== null ? (
        <Card>
          <CardContent className="pt-6">
            <MonthlyStitchChart
              data={monthlyTotals}
              initialYear={currentYear}
              firstYear={firstYear}
              lastYear={currentYear}
            />
          </CardContent>
        </Card>
      ) : (
        <DataUnavailable label="Monthly stitches" />
      )}

      {dayOfWeekData !== null ? (
        <Card>
          <CardHeader>
            <h3 className="font-heading text-sm font-semibold">Stitching Patterns by Day</h3>
          </CardHeader>
          <CardContent>
            <DayOfWeekChart data={dayOfWeekData} />
          </CardContent>
        </Card>
      ) : (
        <DataUnavailable label="Day of week patterns" />
      )}

      {calendarData !== null ? (
        <Card>
          <CardContent className="pt-6">
            <StitchingCalendar
              data={calendarData}
              initialMonth={currentMonth}
              initialYear={currentYear}
              firstYear={firstYear}
              lastMonth={{ year: currentYear, month: currentMonth }}
            />
          </CardContent>
        </Card>
      ) : (
        <DataUnavailable label="Stitching calendar" />
      )}

      {sessionHistory !== null ? (
        <Card>
          <CardContent className="pt-6">
            <SessionHistoryTable data={sessionHistory} projects={projects} />
          </CardContent>
        </Card>
      ) : (
        <DataUnavailable label="Session history" />
      )}
    </div>
  );
}
