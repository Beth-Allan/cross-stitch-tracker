"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ShoppingForBar } from "./shopping-for-bar";
import { ProjectAccordion } from "./project-accordion";
import { SupplyOverview } from "./supply-overview";
import { ShoppingListTab } from "./shopping-list-tab";
import { SearchInput } from "./search-input";
import { sayIfHeld } from "@/components/features/supply-table/say-if-held";
import { saveSharedHave } from "@/lib/actions/shared-supply-actions";
import { updateSupplyAcquired } from "@/lib/actions/shopping-cart-actions";
import { isStillToBuy } from "@/lib/utils/kitting";
import {
  countProjects,
  sharedNeedsAnything,
  shoppingEntries,
  shoppingLines,
} from "@/lib/utils/shopping-entries";
import type { ShoppingList } from "@/types/dashboard";
import type { ShoppingEntry } from "@/types/shopping";
import type { ShoppingGroup } from "./status-group";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "shopping-cart-selected-projects";
const VIEW_KEY = "shopping-cart-view-mode";

type ViewMode = "by-project" | "by-supply";

function usePersistedSelection(validProjectIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const hydratedRef = useRef(false);
  const initialRenderRef = useRef(true);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored) as string[];
      if (!Array.isArray(parsed)) return;
      const validSet = new Set(validProjectIds);
      const filtered = parsed.filter((id) => validSet.has(id));
      if (filtered.length > 0) setSelectedIds(new Set(filtered));
    } catch {
      // localStorage may be unavailable (private browsing, SSR)
    }
  }, [validProjectIds]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    // Skip the first post-hydration write — selectedIds hasn't re-rendered yet
    if (initialRenderRef.current) {
      initialRenderRef.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(selectedIds)));
    } catch {
      // localStorage may be unavailable (private browsing, SSR)
    }
  }, [selectedIds]);

  return [selectedIds, setSelectedIds] as const;
}

function usePersistedViewMode(): [ViewMode, (mode: ViewMode) => void] {
  const [viewMode, setViewMode] = useState<ViewMode>("by-project");
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const stored = localStorage.getItem(VIEW_KEY);
      if (stored === "by-supply") setViewMode("by-supply");
    } catch {
      // localStorage may be unavailable (private browsing, SSR)
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(VIEW_KEY, viewMode);
    } catch {
      // localStorage may be unavailable (private browsing, SSR)
    }
  }, [viewMode]);

  return [viewMode, setViewMode];
}

const idsOf = (entries: ShoppingEntry[]) => new Set(entries.map(({ id }) => id));

const projectIdsOf = (entries: ShoppingEntry[]) =>
  entries.flatMap(({ projects }) => projects.map(({ id }) => id));

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="bg-muted text-muted-foreground ml-1 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold">
      {count}
    </span>
  );
}

interface ShoppingCartProps {
  data: ShoppingList;
  imageUrls: Record<string, string>;
}

export function ShoppingCart({ data, imageUrls }: ShoppingCartProps) {
  const projects = useMemo(
    () =>
      data.unshared.projects.filter(
        (p) => p.threadCount + p.beadCount + p.specialtyCount > 0 || p.fabricNeeded,
      ),
    [data.unshared.projects],
  );
  const shared = useMemo(() => data.shared.filter(sharedNeedsAnything), [data.shared]);
  const lines = useMemo(() => shoppingLines(data), [data]);
  const entries = useMemo(() => shoppingEntries(shared, projects), [shared, projects]);
  const validProjectIds = useMemo(() => projectIdsOf(entries), [entries]);

  // Kept as projects, so a tick outlasts starting or stopping to share
  const [selectedProjectIds, setSelectedProjectIds] = usePersistedSelection(validProjectIds);
  const [viewMode, setViewMode] = usePersistedViewMode();
  const [, startTransition] = useTransition();
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const [supplySearchQuery, setSupplySearchQuery] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<ShoppingGroup>>(new Set());

  // Any one of them is enough: a project ticked before it shared is still being shopped for
  const selected = useMemo(
    () => entries.filter((entry) => entry.projects.some(({ id }) => selectedProjectIds.has(id))),
    [entries, selectedProjectIds],
  );
  const selectedIds = useMemo(() => idsOf(selected), [selected]);

  const visible = useMemo(() => {
    const lower = deferredSearch.toLowerCase();
    return entries.filter(({ name, projects }) =>
      [name, ...projects.map((project) => project.name)].some((found) =>
        found.toLowerCase().includes(lower),
      ),
    );
  }, [entries, deferredSearch]);
  const visibleIds = useMemo(() => idsOf(visible), [visible]);
  const visibleSelected = visible.filter(({ id }) => selectedIds.has(id));

  const isSearchActive = deferredSearch.length > 0;

  const select = useCallback(
    (chosen: ShoppingEntry[]) =>
      setSelectedProjectIds((prev) => new Set([...prev, ...projectIdsOf(chosen)])),
    [setSelectedProjectIds],
  );

  const deselect = useCallback(
    (chosen: ShoppingEntry[]) =>
      setSelectedProjectIds((prev) => {
        const dropped = new Set(projectIdsOf(chosen));
        return new Set([...prev].filter((id) => !dropped.has(id)));
      }),
    [setSelectedProjectIds],
  );

  const toggleEntry = (entryId: string) => {
    const change = selectedIds.has(entryId) ? deselect : select;
    change(entries.filter(({ id }) => id === entryId));
  };

  const removeEntry = (entryId: string) => deselect(entries.filter(({ id }) => id === entryId));

  const clearAll = useCallback(() => {
    setSelectedProjectIds(new Set());
  }, [setSelectedProjectIds]);

  const selectGroup = (entryIds: string[]) =>
    select(entries.filter(({ id }) => entryIds.includes(id)));

  const toggleGroup = useCallback((group: ShoppingGroup) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  }, []);

  const shoppingFor = useMemo(() => {
    const isIn = (entryId: string) => selectedIds.has(entryId) && visibleIds.has(entryId);
    return {
      threads: lines.threads.filter(({ projectId }) => isIn(projectId)),
      beads: lines.beads.filter(({ projectId }) => isIn(projectId)),
      specialty: lines.specialty.filter(({ projectId }) => isIn(projectId)),
      fabrics: lines.fabrics.filter(({ sharedIn, projectId }) => isIn(sharedIn?.id ?? projectId)),
    };
  }, [lines, selectedIds, visibleIds]);

  const sharedLines = useMemo(
    () =>
      new Map(
        [...lines.threads, ...lines.beads, ...lines.specialty]
          .filter(({ isShared }) => isShared)
          .map((line) => [line.junctionId, line]),
      ),
    [lines],
  );

  const handleUpdateAcquired = useCallback(
    (type: "thread" | "bead" | "specialty", junctionId: string, quantity: number) => {
      setFailedIds((prev) => {
        if (!prev.has(junctionId)) return prev;
        const next = new Set(prev);
        next.delete(junctionId);
        return next;
      });

      setPendingIds((prev) => new Set(prev).add(junctionId));

      startTransition(async () => {
        try {
          const sharedLine = sharedLines.get(junctionId);
          const result = sharedLine
            ? await saveSharedHave(sharedLine.projectId, {
                kind: type,
                supplyId: sharedLine.supplyId,
                have: quantity,
              })
            : await updateSupplyAcquired(type, junctionId, quantity);
          if (result.success) {
            if (!sayIfHeld(quantity, result.have)) toast.success("Supply quantity updated");
          } else {
            setFailedIds((prev) => new Set(prev).add(junctionId));
            toast.error(result.error ?? "Failed to update supply");
          }
        } catch (e) {
          console.error("updateSupplyAcquired failed:", e);
          setFailedIds((prev) => new Set(prev).add(junctionId));
          toast.error("Something went wrong. Try again.");
        } finally {
          setPendingIds((prev) => {
            const next = new Set(prev);
            next.delete(junctionId);
            return next;
          });
        }
      });
    },
    [sharedLines],
  );

  const hasSelection = selected.length > 0;

  const listBadge = useMemo(() => {
    const { threads, beads, specialty, fabrics } = shoppingFor;
    const supplyNeeds = [...threads, ...beads, ...specialty].filter(isStillToBuy).length;
    return supplyNeeds + fabrics.filter((f) => !f.hasFabric).length;
  }, [shoppingFor]);

  return (
    <div>
      <ShoppingForBar selected={selected} onRemove={removeEntry} onClearAll={clearAll} />

      <div className="mt-4">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search projects..."
          ariaLabel="Search projects"
        />
      </div>

      <Tabs defaultValue="projects" className="mt-4">
        <TabsList variant="line" className="w-full">
          <TabsTrigger value="projects">
            Projects
            <Badge count={entries.length} />
          </TabsTrigger>
          <TabsTrigger value="list" className={cn(!hasSelection && "opacity-50")}>
            Shopping List
            <Badge count={listBadge} />
          </TabsTrigger>
        </TabsList>

        <div className="pt-6 pb-12">
          <TabsContent value="projects">
            <div
              className="bg-muted mb-5 inline-flex rounded-lg p-1"
              role="group"
              aria-label="View mode"
            >
              <button
                type="button"
                aria-pressed={viewMode === "by-project"}
                onClick={() => setViewMode("by-project")}
                className={cn(
                  "focus-visible:ring-ring rounded-md px-3.5 py-1.5 text-sm font-medium transition-all outline-none focus-visible:ring-2",
                  viewMode === "by-project"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                By Project
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "by-supply"}
                onClick={() => setViewMode("by-supply")}
                className={cn(
                  "focus-visible:ring-ring rounded-md px-3.5 py-1.5 text-sm font-medium transition-all outline-none focus-visible:ring-2",
                  viewMode === "by-supply"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                By Supply Type
              </button>
            </div>

            {viewMode === "by-project" ? (
              <ProjectAccordion
                projects={projects.filter(({ projectId }) => visibleIds.has(projectId))}
                shared={shared.filter(({ sharedProjectsId }) => visibleIds.has(sharedProjectsId))}
                selectedIds={selectedIds}
                imageUrls={imageUrls}
                {...lines}
                onToggle={toggleEntry}
                onSelectAll={() => select(visible)}
                selectAllLabel={isSearchActive ? "Select visible" : "Select all"}
                onSelectGroup={selectGroup}
                onUpdateAcquired={handleUpdateAcquired}
                pendingIds={pendingIds}
                failedIds={failedIds}
                collapsedGroups={collapsedGroups}
                onToggleGroup={toggleGroup}
                isSearchActive={isSearchActive}
                selectedCount={countProjects(selected)}
                totalCount={countProjects(entries)}
                visibleCount={countProjects(visible)}
                visibleSelectedCount={countProjects(visibleSelected)}
              />
            ) : (
              <SupplyOverview
                {...shoppingFor}
                onUpdateAcquired={handleUpdateAcquired}
                pendingIds={pendingIds}
                failedIds={failedIds}
                supplySearchQuery={supplySearchQuery}
                onSupplySearchChange={setSupplySearchQuery}
              />
            )}
          </TabsContent>

          <TabsContent value="list">
            <ShoppingListTab {...shoppingFor} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
