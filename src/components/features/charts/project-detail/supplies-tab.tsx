"use client";

import { useState, useMemo, useCallback, useTransition, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  SupplyTable,
  newestFirst,
  projectCalcParams,
  skeinLineOf,
} from "@/components/features/supply-table";
import { lineNameOf } from "@/lib/utils/supply-label";
import { naturalSortByCode } from "@/lib/utils/natural-sort";
import type { SupplyRow, CalcParams, FabricOption } from "@/components/features/supply-table";
import { ServerActionAdapter } from "@/components/features/supply-table/server-action-adapter";
import { CalculatorCard } from "@/components/features/charts/form-primitives/calculator-card";
import { updateProjectSettings } from "@/lib/actions/chart-actions";
import type { UpdateProjectSettingsInput } from "@/lib/validations/supply";
import {
  assignFabricToProject,
  unassignFabricFromProject,
} from "@/lib/actions/pattern-dive-actions";
import { threadStitches, type ProjectParts } from "./part-colours";
import type { ProjectDetailProps, SupplySortOption } from "./types";
import type {
  ProjectThreadWithThread,
  ProjectBeadWithBead,
  ProjectSpecialtyWithItem,
} from "@/types/supply";

interface SuppliesTabProps {
  project: NonNullable<ProjectDetailProps["chart"]["project"]>;
  supplies: NonNullable<ProjectDetailProps["supplies"]>;
  calculator?: { fabricOptions: FabricOption[] | null; chartId: string };
  /** Left out on a project that shares already, and on a formal kit, which cannot */
  onShareSupplies?: () => void;
}

function threadToSupplyRow(pt: ProjectThreadWithThread, project: ProjectParts): SupplyRow {
  const { count, partsSum, soFar } = threadStitches(pt, project);
  return {
    id: pt.id,
    supplyId: pt.threadId,
    type: "THREAD",
    code: pt.thread.colorCode,
    name: pt.thread.colorName,
    brandName: pt.thread.brand.name,
    lineName: lineNameOf(pt.thread.line.name),
    hexColor: pt.thread.hexColor,
    stitchCount: count,
    partsSum,
    isPartsSum: pt.stitchCount === 0 && partsSum > 0,
    soFar,
    need: pt.quantityRequired,
    have: pt.quantityAcquired,
    isNeedOverridden: pt.isNeedOverridden,
    line: skeinLineOf(pt.thread.line),
    discontinued: pt.thread.discontinued,
    substituteNote: pt.thread.substituteNote,
  };
}

function beadToSupplyRow(pb: ProjectBeadWithBead): SupplyRow {
  return {
    id: pb.id,
    supplyId: pb.beadId,
    type: "BEAD",
    code: pb.bead.productCode,
    name: pb.bead.colorName,
    brandName: pb.bead.brand.name,
    lineName: lineNameOf(pb.bead.line),
    hexColor: pb.bead.hexColor,
    stitchCount: 0,
    need: pb.quantityRequired,
    have: pb.quantityAcquired,
    isNeedOverridden: false,
    line: null,
    discontinued: pb.bead.discontinued,
    substituteNote: pb.bead.substituteNote,
  };
}

function specialtyToSupplyRow(ps: ProjectSpecialtyWithItem): SupplyRow {
  return {
    id: ps.id,
    supplyId: ps.specialtyItemId,
    type: "SPECIALTY",
    code: ps.specialtyItem.productCode,
    name: ps.specialtyItem.description
      ? `${ps.specialtyItem.colorName} — ${ps.specialtyItem.description}`
      : ps.specialtyItem.colorName,
    brandName: ps.specialtyItem.brand.name,
    lineName: null,
    hexColor: ps.specialtyItem.hexColor,
    stitchCount: 0,
    need: ps.quantityRequired,
    have: ps.quantityAcquired,
    isNeedOverridden: false,
    line: null,
  };
}

function sortSupplyRows(items: SupplyRow[], sortOption: SupplySortOption): SupplyRow[] {
  if (sortOption === "alpha") {
    return [...items].sort((a, b) => naturalSortByCode(a.code, b.code));
  }
  return newestFirst(items);
}

export function SuppliesTab({ project, supplies, calculator, onShareSupplies }: SuppliesTabProps) {
  const router = useRouter();
  const [sortOption, setSortOption] = useState<SupplySortOption>("added");
  const [isPending, startTransition] = useTransition();

  // Stabilize router.refresh reference to prevent adapter recreation
  const stableRefresh = useCallback(() => router.refresh(), [router]);

  // Instantiate ServerActionAdapter with project.id and stable refresh
  const adapter = useMemo(
    () => new ServerActionAdapter(project.id, stableRefresh),
    [project.id, stableRefresh],
  );

  // Server-authoritative calc params (source of truth for rollback)
  const serverCalcParams: CalcParams = useMemo(
    () =>
      projectCalcParams({
        fabricCount: project.fabric?.count,
        plannedFabricCount: project.plannedFabricCount,
        strandCount: project.strandCount,
        overCount: project.overCount,
        wastePercent: project.wastePercent,
      }),
    [
      project.fabric?.count,
      project.plannedFabricCount,
      project.strandCount,
      project.overCount,
      project.wastePercent,
    ],
  );

  const [calcParams, setCalcParams] = useState<CalcParams>(serverCalcParams);
  const serverFabricId = project.fabric?.id ?? null;
  const [localFabricId, setLocalFabricId] = useState<string | null>(serverFabricId);

  const localFabricIdRef = useRef(localFabricId);
  const shownCountRef = useRef(calcParams.fabricCount);
  useEffect(() => {
    localFabricIdRef.current = localFabricId;
    shownCountRef.current = calcParams.fabricCount;
  }, [localFabricId, calcParams.fabricCount]);

  const serverParamsRef = useRef(serverCalcParams);
  const serverFabricIdRef = useRef(serverFabricId);
  useEffect(() => {
    serverParamsRef.current = serverCalcParams;
    serverFabricIdRef.current = serverFabricId;
  }, [serverCalcParams, serverFabricId]);

  // Sync local state from server when server data changes (after successful save)
  useEffect(() => {
    if (!isPending) {
      setCalcParams(serverCalcParams);
      setLocalFabricId(serverFabricId);
    }
  }, [serverCalcParams, serverFabricId, isPending]);

  const chartId = calculator?.chartId;
  const handleCalcParamsChange = useCallback(
    (newParams: CalcParams) => {
      if (!chartId) return;
      const shownCount = shownCountRef.current;
      setCalcParams(newParams);

      const persistFields: UpdateProjectSettingsInput = {};
      // The COUNT box takes a choice only while no fabric is linked, and saves it as the
      // project's own count, which the server reworks the saved needs at. Compared with the count
      // on screen, not the saved one: while a fabric is still being linked or unlinked the two
      // differ, and only a count she picked is hers to keep.
      if (localFabricIdRef.current === null && newParams.fabricCount !== shownCount) {
        persistFields.plannedFabricCount = newParams.fabricCount;
      }
      if (newParams.strandCount !== serverParamsRef.current.strandCount) {
        persistFields.strandCount = newParams.strandCount;
      }
      if (newParams.overCount !== serverParamsRef.current.overCount) {
        persistFields.overCount = newParams.overCount;
      }
      if (newParams.wastePercent !== serverParamsRef.current.wastePercent) {
        persistFields.wastePercent = newParams.wastePercent;
      }

      if (Object.keys(persistFields).length === 0) return;

      startTransition(async () => {
        try {
          const result = await updateProjectSettings(chartId, persistFields);
          if (result.success) return;
        } catch (error) {
          console.error("SuppliesTab calc param save failed:", error);
        }
        setCalcParams(serverParamsRef.current);
        toast.error("Couldn't save settings. Please try again.");
      });
    },
    [chartId],
  );

  const projectId = project.id;
  const handleFabricChange = useCallback(
    (fabricId: string | null, fabricCount?: number) => {
      setLocalFabricId(fabricId);
      if (fabricCount != null) {
        setCalcParams((prev) => ({ ...prev, fabricCount }));
      }

      startTransition(async () => {
        let message = "Couldn't save the fabric. Please try again.";
        try {
          const result = fabricId
            ? await assignFabricToProject(fabricId, projectId)
            : await unassignFabricFromProject(projectId);
          if (result.success) return;
          message = result.error;
        } catch (error) {
          console.error("SuppliesTab fabric save failed:", error);
        }
        setLocalFabricId(serverFabricIdRef.current);
        setCalcParams(serverParamsRef.current);
        toast.error(message);
      });
    },
    [projectId],
  );

  const { parts, partsExpected } = project;

  // Transform + sort supply rows (parent pre-sorts, table is sort-unaware)
  const threads = useMemo(
    () =>
      sortSupplyRows(
        supplies.threads.map((pt) => threadToSupplyRow(pt, { parts, partsExpected })),
        sortOption,
      ),
    [supplies.threads, parts, partsExpected, sortOption],
  );
  const beads = useMemo(
    () => sortSupplyRows(supplies.beads.map(beadToSupplyRow), sortOption),
    [supplies.beads, sortOption],
  );
  const specialty = useMemo(
    () => sortSupplyRows(supplies.specialty.map(specialtyToSupplyRow), sortOption),
    [supplies.specialty, sortOption],
  );

  const partsUsing = useCallback(
    (rowId: string) =>
      parts
        .filter(({ colourIds }) => colourIds.includes(rowId))
        .map(({ name, colourStitches }) => ({ name, stitches: colourStitches[rowId] ?? 0 })),
    [parts],
  );

  return (
    <div className="space-y-4">
      {onShareSupplies && (
        <div className="border-border flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-dashed p-3">
          <p className="text-muted-foreground min-w-0 flex-1 basis-56 text-sm">
            Buying thread for this and other projects in one go?
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onShareSupplies}
            className="min-h-11 md:min-h-0"
          >
            <Link2 className="size-4" data-icon="inline-start" />
            Share supplies…
          </Button>
        </div>
      )}
      {calculator && (
        <CalculatorCard
          calcParams={calcParams}
          onCalcParamsChange={handleCalcParamsChange}
          fabricId={localFabricId}
          onFabricChange={handleFabricChange}
          fabricOptions={calculator.fabricOptions}
          plannedFabricCount={project.plannedFabricCount}
        />
      )}

      <div className="flex items-center justify-end gap-1">
        <button
          onClick={() => setSortOption("added")}
          aria-pressed={sortOption === "added"}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            sortOption === "added"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          Added
        </button>
        <button
          onClick={() => setSortOption("alpha")}
          aria-pressed={sortOption === "alpha"}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            sortOption === "alpha"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          A-Z
        </button>
      </div>

      <SupplyTable
        threads={threads}
        beads={beads}
        specialty={specialty}
        adapter={adapter}
        calcParams={calcParams}
        partsUsing={partsUsing}
      />
    </div>
  );
}
