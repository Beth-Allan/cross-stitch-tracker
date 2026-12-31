"use client";

import { useQueryState, parseAsStringLiteral } from "nuqs";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TAB_VALUES, type TabValue } from "./types";

interface ProjectTabsProps {
  overviewContent: React.ReactNode;
  /** Left out where the project has no Parts tab. */
  partsContent?: React.ReactNode;
  suppliesContent: React.ReactNode;
  sessionsContent: React.ReactNode;
  partsTabRef?: React.Ref<HTMLButtonElement>;
  sessionsTabRef?: React.Ref<HTMLButtonElement>;
}

export function ProjectTabs({
  overviewContent,
  partsContent,
  suppliesContent,
  sessionsContent,
  partsTabRef,
  sessionsTabRef,
}: ProjectTabsProps) {
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsStringLiteral([...TAB_VALUES]).withDefault("overview"),
  );

  // An address can still ask for parts on a project that has none
  const shownTab = tab === "parts" && !partsContent ? "overview" : tab;

  return (
    <Tabs value={shownTab} onValueChange={(val) => setTab(val as TabValue)}>
      <TabsList variant="line">
        <TabsTrigger value="overview" className="min-h-11">
          Overview
        </TabsTrigger>
        {partsContent && (
          <TabsTrigger ref={partsTabRef} value="parts" className="min-h-11">
            Parts
          </TabsTrigger>
        )}
        <TabsTrigger value="supplies" className="min-h-11">
          Supplies
        </TabsTrigger>
        <TabsTrigger ref={sessionsTabRef} value="sessions" className="min-h-11">
          Sessions
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="pt-6">
        {overviewContent}
      </TabsContent>
      {partsContent && (
        <TabsContent value="parts" className="pt-6">
          {partsContent}
        </TabsContent>
      )}
      <TabsContent value="supplies" className="pt-6">
        {suppliesContent}
      </TabsContent>
      <TabsContent value="sessions" className="pt-6">
        {sessionsContent}
      </TabsContent>
    </Tabs>
  );
}
