"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { debounce, throttle, useQueryStates } from "nuqs";
import { Search, Grid3X3, List, Plus, CircleDot, Gem, Sparkles, Tags } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Input } from "@/components/ui/input";
import { PageControls } from "@/components/ui/page-controls";
import { cn } from "@/lib/utils";
import { suppliesSearchParams, type SUPPLY_VIEWS } from "@/app/(dashboard)/supplies/search-params";
import { SupplyGridView } from "./supply-grid-view";
import { SupplyTableView } from "./supply-table-view";
import { SupplyFormModal, type InitialData } from "./supply-form-modal";
import { DeleteConfirmationDialog } from "@/components/features/designers/delete-confirmation-dialog";
import { deleteThread, deleteBead, deleteSpecialtyItem } from "@/lib/actions/supply-actions";
import { COLOR_FAMILIES, COLOR_FAMILY_LABELS, UNCLASSIFIED_LABEL } from "@/types/supply";
import { optionFrom } from "@/lib/utils/select-option";
import {
  FAMILY_FILTERS,
  SUPPLY_SORT_FIELDS,
  UNCLASSIFIED,
  colorFamilyText,
} from "@/lib/utils/supply-catalog-page";
import type {
  SupplyBrandWithLines,
  SupplyCatalogCounts,
  SupplyCatalogList,
  SupplyTab,
} from "@/types/supply";
import { brandWithLine, lineNameOf } from "@/lib/utils/supply-label";
import type { ColorFamily } from "@/generated/prisma/client";

type ViewMode = (typeof SUPPLY_VIEWS)[number];

interface SupplyCatalogProps {
  /** The page shown. While another tab is on its way it still holds the last one's rows. */
  list: SupplyCatalogList;
  counts: SupplyCatalogCounts;
  brands: SupplyBrandWithLines[];
  /** The view the address names, for the tab it opens on. */
  initialView?: ViewMode;
}

/** Long enough to type a code without asking the server for each character. */
const SEARCH_DELAY_MS = 300;

const DEFAULT_VIEWS: Record<SupplyTab, ViewMode> = {
  threads: "grid",
  beads: "table",
  specialty: "table",
};

const STORAGE_KEYS: Record<SupplyTab, string> = {
  threads: "supply-view-threads",
  beads: "supply-view-beads",
  specialty: "supply-view-specialty",
};

const TAB_CONFIG: {
  key: SupplyTab;
  label: string;
  icon: typeof CircleDot;
  addLabel: string;
  supplyType: "thread" | "bead" | "specialty";
}[] = [
  {
    key: "threads",
    label: "Threads",
    icon: CircleDot,
    addLabel: "Add Thread",
    supplyType: "thread",
  },
  { key: "beads", label: "Beads", icon: Gem, addLabel: "Add Bead", supplyType: "bead" },
  {
    key: "specialty",
    label: "Specialty Items",
    icon: Sparkles,
    addLabel: "Add Item",
    supplyType: "specialty",
  },
];

const THREAD_COLUMNS = [
  {
    key: "code",
    label: "CODE",
    sortable: true,
    accessor: (item: { colorCode?: string; productCode?: string }) =>
      item.colorCode ?? item.productCode ?? "",
  },
  {
    key: "name",
    label: "NAME",
    sortable: true,
    accessor: (item: { colorName: string }) => item.colorName,
  },
  {
    key: "brand",
    label: "BRAND",
    sortable: true,
    accessor: (item: { brand: { name: string }; lineName?: string | null }) =>
      brandWithLine(item.brand.name, item.lineName),
  },
  {
    key: "family",
    label: "COLOR FAMILY",
    sortable: true,
    accessor: (item: { colorFamily?: ColorFamily | null }) =>
      colorFamilyText("threads", item.colorFamily),
  },
];

const BEAD_COLUMNS = [
  {
    key: "code",
    label: "CODE",
    sortable: true,
    accessor: (item: { colorCode?: string; productCode?: string }) =>
      item.colorCode ?? item.productCode ?? "",
  },
  {
    key: "name",
    label: "NAME",
    sortable: true,
    accessor: (item: { colorName: string }) => item.colorName,
  },
  {
    key: "brand",
    label: "BRAND",
    sortable: true,
    accessor: (item: { brand: { name: string }; lineName?: string | null }) =>
      brandWithLine(item.brand.name, item.lineName),
  },
  {
    key: "family",
    label: "COLOR FAMILY",
    sortable: true,
    accessor: (item: { colorFamily?: ColorFamily | null }) =>
      colorFamilyText("beads", item.colorFamily),
  },
];

const SPECIALTY_COLUMNS = [
  {
    key: "code",
    label: "CODE",
    sortable: true,
    accessor: (item: { colorCode?: string; productCode?: string }) =>
      item.colorCode ?? item.productCode ?? "",
  },
  {
    key: "name",
    label: "NAME",
    sortable: true,
    accessor: (item: { colorName: string }) => item.colorName,
  },
  {
    key: "brand",
    label: "BRAND",
    sortable: true,
    accessor: (item: { brand: { name: string } }) => item.brand.name,
  },
  {
    key: "description",
    label: "DESCRIPTION",
    sortable: false,
    accessor: (item: { description?: string }) => item.description ?? "",
  },
];

export function SupplyCatalog({ list, counts, brands, initialView }: SupplyCatalogProps) {
  const router = useRouter();
  const topRef = useRef<HTMLDivElement>(null);
  const [isLoadingPage, startTransition] = useTransition();
  // Not shallow: the rows live on the server, and a shallow update would change only the address
  const [params, setParams] = useQueryStates(suppliesSearchParams, {
    shallow: false,
    startTransition,
  });
  const activeTab = params.tab;
  // The page asked for, not the one delivered, so a quick second click on Next is not lost
  const requestedPage = Math.max(1, Math.min(params.page, list.totalPages));

  // Fixed at the first load: later changes to the address come from the buttons below
  const [opened] = useState({ tab: list.tab, view: initialView });
  const [viewModes, setViewModes] = useState<Record<SupplyTab, ViewMode>>(() =>
    opened.view ? { ...DEFAULT_VIEWS, [opened.tab]: opened.view } : DEFAULT_VIEWS,
  );

  useEffect(() => {
    try {
      const updates: Partial<Record<SupplyTab, ViewMode>> = {};
      for (const tab of TAB_CONFIG) {
        if (tab.key === opened.tab && opened.view) continue;
        const stored = localStorage.getItem(STORAGE_KEYS[tab.key]);
        if (stored === "grid" || stored === "table") {
          updates[tab.key] = stored;
        }
      }
      if (Object.keys(updates).length > 0) {
        setViewModes((prev) => ({ ...prev, ...updates }));
      }
    } catch (error) {
      console.error("Load supply view modes failed:", error);
    }
  }, [opened]);

  function setActiveTab(tab: SupplyTab) {
    void setParams({
      tab,
      brand: null,
      family: null,
      q: null,
      sort: null,
      dir: null,
      page: null,
      view: null,
    });
  }

  function handleSearch(q: string) {
    // nuqs times each value's debounce separately, so sent together the word could reach the server
    // before the page number left. Held at Infinity, the page goes out in the word's own update.
    void setParams({ page: null }, { limitUrlUpdates: throttle(Infinity) });
    void setParams({ q }, { limitUrlUpdates: debounce(SEARCH_DELAY_MS) });
  }

  function handleSort(key: string) {
    const sort = optionFrom(SUPPLY_SORT_FIELDS, key);
    if (!sort) return;
    const dir = params.sort === sort && params.dir === "asc" ? "desc" : "asc";
    void setParams({ sort, dir, page: null });
  }

  function handlePageChange(page: number) {
    void setParams({ page });
    topRef.current?.scrollIntoView({ block: "start" });
  }

  // Modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  // Bumped on every open, so the add form starts blank instead of holding the last colour's
  // code, name and discontinued mark
  const [createCount, setCreateCount] = useState(0);
  function openCreateModal() {
    setCreateCount((n) => n + 1);
    setCreateModalOpen(true);
  }
  const [editingItem, setEditingItem] = useState<{
    type: "thread" | "bead" | "specialty";
    data: InitialData;
  } | null>(null);
  const [deletingItem, setDeletingItem] = useState<{
    type: "thread" | "bead" | "specialty";
    id: string;
    label: string;
    /** Set for a colour from its maker's list, whose delete the next deploy undoes. */
    catalogueBrand?: string;
    usedByParts: boolean;
    stitchesOnParts?: number;
  } | null>(null);

  function setViewMode(mode: ViewMode) {
    setViewModes((prev) => ({ ...prev, [activeTab]: mode }));
    try {
      localStorage.setItem(STORAGE_KEYS[activeTab], mode);
    } catch (error) {
      console.error("Save supply view mode failed:", error);
    }
    // The cards have no headers to show or undo an order, so they are always in code order
    const reordered = mode === "grid" && (params.sort !== "code" || params.dir !== "asc");
    void setParams(reordered ? { view: mode, sort: null, dir: null, page: null } : { view: mode });
  }

  const currentTabConfig = TAB_CONFIG.find((t) => t.key === activeTab)!;

  // Map items for grid/table (normalize colorCode/productCode)
  function getGridItems() {
    switch (list.tab) {
      case "threads":
        return list.items.map((t) => ({
          id: t.id,
          colorCode: t.colorCode,
          colorName: t.colorName,
          hexColor: t.hexColor,
          brand: t.brand,
          lineName: lineNameOf(t.line.name),
          discontinued: t.discontinued,
        }));
      case "beads":
        return list.items.map((b) => ({
          id: b.id,
          productCode: b.productCode,
          colorName: b.colorName,
          hexColor: b.hexColor,
          brand: b.brand,
          lineName: lineNameOf(b.line),
          discontinued: b.discontinued,
        }));
      case "specialty":
        return list.items.map((s) => ({
          id: s.id,
          productCode: s.productCode,
          colorName: s.colorName,
          hexColor: s.hexColor,
          brand: s.brand,
        }));
    }
  }

  function getTableItems() {
    switch (list.tab) {
      case "threads":
        return list.items.map((t) => ({
          id: t.id,
          colorCode: t.colorCode,
          colorName: t.colorName,
          hexColor: t.hexColor,
          colorFamily: t.colorFamily,
          brand: t.brand,
          lineName: lineNameOf(t.line.name),
          discontinued: t.discontinued,
          substituteNote: t.substituteNote,
        }));
      case "beads":
        return list.items.map((b) => ({
          id: b.id,
          productCode: b.productCode,
          colorName: b.colorName,
          hexColor: b.hexColor,
          colorFamily: b.colorFamily,
          brand: b.brand,
          lineName: lineNameOf(b.line),
          discontinued: b.discontinued,
          substituteNote: b.substituteNote,
        }));
      case "specialty":
        return list.items.map((s) => ({
          id: s.id,
          productCode: s.productCode,
          colorName: s.colorName,
          hexColor: s.hexColor,
          description: s.description ?? undefined,
          brand: s.brand,
        }));
    }
  }

  function getColumns() {
    switch (list.tab) {
      case "threads":
        return THREAD_COLUMNS;
      case "beads":
        return BEAD_COLUMNS;
      case "specialty":
        return SPECIALTY_COLUMNS;
    }
  }

  function handleEdit(id: string) {
    if (list.tab === "threads") {
      const thread = list.items.find((t) => t.id === id);
      if (!thread) return;
      setEditingItem({
        type: "thread",
        data: {
          id: thread.id,
          brandId: thread.brandId,
          colorCode: thread.colorCode,
          colorName: thread.colorName,
          hexColor: thread.hexColor,
          colorFamily: thread.colorFamily,
          lineId: thread.lineId,
          lineName: lineNameOf(thread.line.name),
          discontinued: thread.discontinued,
          substituteNote: thread.substituteNote,
          fromCatalogue: thread.fromCatalogue,
        },
      });
    } else if (list.tab === "beads") {
      const bead = list.items.find((b) => b.id === id);
      if (!bead) return;
      setEditingItem({
        type: "bead",
        data: {
          id: bead.id,
          brandId: bead.brandId,
          productCode: bead.productCode,
          colorName: bead.colorName,
          hexColor: bead.hexColor,
          colorFamily: bead.colorFamily,
          lineName: lineNameOf(bead.line),
          discontinued: bead.discontinued,
          substituteNote: bead.substituteNote,
          fromCatalogue: bead.fromCatalogue,
        },
      });
    } else {
      const item = list.items.find((s) => s.id === id);
      if (!item) return;
      setEditingItem({
        type: "specialty",
        data: {
          id: item.id,
          brandId: item.brandId,
          productCode: item.productCode,
          colorName: item.colorName,
          hexColor: item.hexColor,
          description: item.description ?? "",
        },
      });
    }
  }

  function handleDeleteClick(id: string) {
    const usedByParts = list.usedByParts.includes(id);
    if (list.tab === "threads") {
      const thread = list.items.find((t) => t.id === id);
      if (!thread) return;
      setDeletingItem({
        type: "thread",
        id,
        label: `${brandWithLine(thread.brand.name, thread.line.name)} ${thread.colorCode}`,
        catalogueBrand: thread.fromCatalogue ? thread.brand.name : undefined,
        usedByParts,
        stitchesOnParts: list.stitchesOnParts[id],
      });
    } else if (list.tab === "beads") {
      const bead = list.items.find((b) => b.id === id);
      if (!bead) return;
      setDeletingItem({
        type: "bead",
        id,
        label: `${brandWithLine(bead.brand.name, bead.line)} ${bead.productCode}`,
        catalogueBrand: bead.fromCatalogue ? bead.brand.name : undefined,
        usedByParts,
      });
    } else {
      const item = list.items.find((s) => s.id === id);
      if (!item) return;
      setDeletingItem({
        type: "specialty",
        id,
        label: `${item.brand.name} ${item.productCode}`,
        usedByParts,
      });
    }
  }

  async function handleDelete() {
    if (!deletingItem) return;
    try {
      let result: { success: boolean; error?: string };
      if (deletingItem.type === "thread") {
        result = await deleteThread(deletingItem.id);
      } else if (deletingItem.type === "bead") {
        result = await deleteBead(deletingItem.id);
      } else {
        result = await deleteSpecialtyItem(deletingItem.id);
      }

      if (result.success) {
        toast.success("Supply deleted");
        router.refresh();
      } else {
        toast.error(result.error ?? "Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("Delete supply failed:", error);
      toast.error("Something went wrong. Please try again.");
    }
  }

  // Empty state content
  function renderEmptyState() {
    if (list.items.length > 0) return null;

    // Check if the entire catalog is empty (not just filtered)
    if (counts[list.tab] > 0) {
      // Filtered empty
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Search className="text-muted-foreground/40 mb-3 h-12 w-12" />
          <p className="text-muted-foreground text-sm">No items match your search</p>
        </div>
      );
    }

    // Truly empty
    switch (list.tab) {
      case "threads":
        return (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <CircleDot className="text-muted-foreground/40 mb-3 h-12 w-12" />
            <h2 className="font-heading text-lg font-semibold">No threads in your catalog</h2>
            <p className="text-muted-foreground mt-1.5 max-w-xs text-sm">
              Your DMC thread catalog will appear here after seeding. Run the seed script to load
              ~500 colors.
            </p>
          </div>
        );
      case "beads":
        return (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Gem className="text-muted-foreground/40 mb-3 h-12 w-12" />
            <h2 className="font-heading text-lg font-semibold">No beads yet</h2>
            <p className="text-muted-foreground mt-1.5 max-w-xs text-sm">
              Add a bead to start building your bead catalog.
            </p>
            <Button className="mt-4" onClick={openCreateModal}>
              <Plus className="h-4 w-4" data-icon="inline-start" />
              Add Bead
            </Button>
          </div>
        );
      case "specialty":
        return (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Sparkles className="text-muted-foreground/40 mb-3 h-12 w-12" />
            <h2 className="font-heading text-lg font-semibold">No specialty items yet</h2>
            <p className="text-muted-foreground mt-1.5 max-w-xs text-sm">
              Track metallic threads, braids, ribbons, and other specialty supplies here.
            </p>
            <Button className="mt-4" onClick={openCreateModal}>
              <Plus className="h-4 w-4" data-icon="inline-start" />
              Add Item
            </Button>
          </div>
        );
    }
  }

  const currentViewMode = viewModes[activeTab];
  const emptyState = renderEmptyState();

  return (
    <div ref={topRef} className="space-y-6">
      <div
        className="border-border flex items-center gap-1 border-b"
        role="tablist"
        aria-label="Supply categories"
      >
        {TAB_CONFIG.map((tab) => {
          const isActive = activeTab === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.key}`}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground border-transparent"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label} ({counts[tab.key]})
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={params.brand}
          onChange={(e) => void setParams({ brand: e.target.value, page: null })}
          aria-label="Filter by brand"
          className="border-input bg-background ring-offset-background focus-visible:ring-ring rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <option value="">All Brands</option>
          {brands
            .filter((b) => {
              if (activeTab === "threads") return b.supplyType === "THREAD";
              if (activeTab === "beads") return b.supplyType === "BEAD";
              return b.supplyType === "SPECIALTY";
            })
            .map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
        </select>

        {activeTab === "threads" && (
          <select
            value={params.family ?? ""}
            onChange={(e) =>
              void setParams({
                family: optionFrom(FAMILY_FILTERS, e.target.value) ?? null,
                page: null,
              })
            }
            aria-label="Filter by color family"
            className="border-input bg-background ring-offset-background focus-visible:ring-ring rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <option value="">All Colors</option>
            {COLOR_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {COLOR_FAMILY_LABELS[f]}
              </option>
            ))}
            <option value={UNCLASSIFIED}>{UNCLASSIFIED_LABEL}</option>
          </select>
        )}

        <div className="relative max-w-xs min-w-[200px] flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2" />
          <Input
            type="text"
            value={params.q}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder={
              activeTab === "threads" ? "Search by code or name..." : "Search supplies..."
            }
            className="pl-9"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="border-border flex items-center rounded-lg border">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`rounded-l-lg p-2 transition-colors ${
                currentViewMode === "grid"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label="Grid view"
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`rounded-r-lg p-2 transition-colors ${
                currentViewMode === "table"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label="Table view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <LinkButton href="/supplies/brands" variant="outline" size="sm">
            <Tags className="h-4 w-4" data-icon="inline-start" />
            Manage Brands
          </LinkButton>

          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" data-icon="inline-start" />
            {currentTabConfig.addLabel}
          </Button>
        </div>
      </div>

      <div
        aria-busy={isLoadingPage}
        className={cn("transition-opacity", isLoadingPage && "opacity-60")}
      >
        {emptyState ? (
          emptyState
        ) : viewModes[list.tab] === "grid" ? (
          <SupplyGridView items={getGridItems()} onEdit={handleEdit} onDelete={handleDeleteClick} />
        ) : (
          <SupplyTableView
            items={getTableItems()}
            columns={getColumns()}
            sort={{ key: params.sort, dir: params.dir }}
            onSort={handleSort}
            onEdit={handleEdit}
            onDelete={handleDeleteClick}
          />
        )}
      </div>

      <PageControls
        page={requestedPage}
        totalPages={list.totalPages}
        onPageChange={handlePageChange}
      />

      <SupplyFormModal
        key={`create-${activeTab}-${createCount}`}
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        mode="create"
        supplyType={currentTabConfig.supplyType}
        brands={brands}
      />

      <SupplyFormModal
        key={editingItem?.data.id ?? "edit"}
        open={!!editingItem}
        onOpenChange={(open) => {
          if (!open) setEditingItem(null);
        }}
        mode="edit"
        supplyType={editingItem?.type ?? "thread"}
        brands={brands}
        initialData={editingItem?.data}
      />

      <DeleteConfirmationDialog
        open={!!deletingItem}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
        title={`Delete ${deletingItem?.label}?`}
        entityName={deletingItem?.label ?? ""}
        chartCount={0}
        entityType="supply"
        catalogueBrand={deletingItem?.catalogueBrand}
        usedByParts={deletingItem?.usedByParts}
        stitchesOnParts={deletingItem?.stitchesOnParts}
        onConfirm={handleDelete}
      />
    </div>
  );
}
