"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Designer, Genre, ProjectStatus } from "@/generated/prisma/client";
import type { ChartWithProject } from "@/types/chart";
import type { SizeCategory } from "@/lib/utils/size-category";
import { calculateSizeCategory, getEffectiveStitchCount } from "@/lib/utils/size-category";
import { chartFormSchema, newChartSchema } from "@/lib/validations/chart";
import { NAME_THEM, type SharesWith } from "@/lib/validations/shared-projects";
import { toast } from "sonner";
import { createChart, createChartWithSupplies, updateChart } from "@/lib/actions/chart-actions";
import type { CalcParams, SupplyRow } from "@/components/features/supply-table/types";
import { createDesigner } from "@/lib/actions/designer-actions";
import { createGenre } from "@/lib/actions/genre-actions";
import { createStorageLocation } from "@/lib/actions/storage-location-actions";
import { createStitchingApp } from "@/lib/actions/stitching-app-actions";
import { createSeries } from "@/lib/actions/series-actions";
import type { StorageLocationWithStats, StitchingAppWithStats } from "@/types/storage";
import type { SeriesWithStats } from "@/types/series";
import { z } from "zod";
import { isInCalendarDateRange, toCalendarDate } from "@/lib/utils/calendar-date";
import { brandWithLine } from "@/lib/utils/supply-label";

export interface ChartFormValues {
  name: string;
  designerId: string | null;
  seriesId: string | null;
  coverImageUrl: string | null;
  coverThumbnailUrl: string | null;
  uploadedFiles: Array<{ key: string; filename: string; mimeType: string; fileSize: number }>;
  stitchesWide: number;
  stitchesHigh: number;
  stitchCount: number;
  stitchCountApproximate: boolean;
  genreIds: string[];
  isPaperChart: boolean;
  isFormalKit: boolean;
  kitColorCount: number | null;
  isSAL: boolean;
  /** How many parts she expects, asked only while SAL is ticked. */
  partsExpected: number | null;
  notes: string;
  status: ProjectStatus;
  storageLocationId: string | null;
  stitchingAppId: string | null;
  fabricId: string | null;
  /** The count chosen in the supply calculator, kept as the new project's own. */
  plannedFabricCount: number | null;
  needsOnionSkinning: boolean;
  startDate: string;
  finishDate: string;
  ffoDate: string;
  wantToStartNext: boolean;
  preferredStartSeason: string | null;
  startingStitches: number;
  /** Asked on the Add Chart form only. */
  sharesWith: SharesWith;
}

interface UseChartFormOptions {
  mode: "create" | "edit";
  initialData?: ChartWithProject;
  designers: Designer[];
  genres: Genre[];
  storageLocations?: StorageLocationWithStats[];
  stitchingApps?: StitchingAppWithStats[];
  series?: SeriesWithStats[];
  onSuccess: (chartId: string) => void;
  getSupplyRows?: () => SupplyRow[];
  /** The supply calculator's settings, saved on the new project. Create mode only. */
  getCalcParams?: () => CalcParams;
  onValidationError?: () => void;
  /** True while a working copy is uploading; a save then would create the chart without it. */
  isUploadingFiles?: boolean;
}

const ERROR_MAP: Record<string, string> = {
  "chart.name": "Chart name is required",
  "chart.stitchCount": "Enter a stitch count or both width and height",
  "chart.kitColorCount": "Kit color count must be a positive number",
  "project.status": "Please select a status",
  "project.partsExpected": "Parts expected must be 1 or more, or left empty",
  "project.startingStitches": "Starting stitches must be 0 or more, or left empty",
  "sharesWith.name": NAME_THEM,
};

const STILL_UPLOADING = "A working copy is still uploading. Save once it has finished.";

/** The schema words its own limits and refinements; any other check gets this form's words. */
function friendlyMessage(issue: z.core.$ZodIssue, path: string): string {
  if (issue.code === "too_big") return issue.message;
  return ERROR_MAP[path] ?? (issue.code === "custom" ? issue.message : "This field has an error");
}

function formatErrors(zodError: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of zodError.issues) {
    const path = issue.path.join(".");
    errors[path] = friendlyMessage(issue, path);
  }
  return errors;
}

/**
 * A stored date as its box shows it. A date box shows a year past 9999 as blank, so the form holds
 * blank too: keeping the unreadable date would refuse every save over a box that looks empty.
 */
function dateBoxValue(stored: Date | null | undefined): string {
  if (!stored) return "";
  const date = new Date(stored);
  return isInCalendarDateRange(date) ? toCalendarDate(date) : "";
}

function buildInitialValues(data?: ChartWithProject): ChartFormValues {
  if (!data) {
    return {
      name: "",
      designerId: null,
      seriesId: null,
      coverImageUrl: null,
      coverThumbnailUrl: null,
      uploadedFiles: [],
      stitchesWide: 0,
      stitchesHigh: 0,
      stitchCount: 0,
      stitchCountApproximate: false,
      genreIds: [],
      isPaperChart: false,
      isFormalKit: false,
      kitColorCount: null,
      isSAL: false,
      partsExpected: null,
      notes: "",
      status: "UNSTARTED" as ProjectStatus,
      storageLocationId: null,
      stitchingAppId: null,
      fabricId: null,
      plannedFabricCount: null,
      needsOnionSkinning: false,
      startDate: "",
      finishDate: "",
      ffoDate: "",
      wantToStartNext: false,
      preferredStartSeason: null,
      startingStitches: 0,
      sharesWith: null,
    };
  }

  const project = data.project;
  return {
    name: data.name,
    designerId: data.designerId,
    seriesId: data.seriesId,
    coverImageUrl: data.coverImageUrl,
    coverThumbnailUrl: data.coverThumbnailUrl,
    uploadedFiles: [],
    stitchesWide: data.stitchesWide,
    stitchesHigh: data.stitchesHigh,
    stitchCount: data.stitchCount,
    stitchCountApproximate: data.stitchCountApproximate,
    genreIds: data.genres.map((g) => g.id),
    isPaperChart: data.isPaperChart,
    isFormalKit: data.isFormalKit,
    kitColorCount: data.kitColorCount,
    isSAL: data.isSAL,
    notes: data.notes ?? "",
    status: (project?.status ?? "UNSTARTED") as ProjectStatus,
    storageLocationId: project?.storageLocationId ?? null,
    stitchingAppId: project?.stitchingAppId ?? null,
    fabricId: project?.fabric?.id ?? null,
    plannedFabricCount: project?.plannedFabricCount ?? null,
    needsOnionSkinning: project?.needsOnionSkinning ?? false,
    startDate: dateBoxValue(project?.startDate),
    finishDate: dateBoxValue(project?.finishDate),
    ffoDate: dateBoxValue(project?.ffoDate),
    wantToStartNext: project?.wantToStartNext ?? false,
    preferredStartSeason: project?.preferredStartSeason ?? null,
    startingStitches: project?.startingStitches ?? 0,
    partsExpected: project?.partsExpected ?? null,
    sharesWith: null,
  };
}

/** The box shows, and saves, only while SAL is ticked. */
export function expectedParts(values: Pick<ChartFormValues, "isSAL" | "partsExpected">) {
  return values.isSAL ? values.partsExpected : null;
}

/**
 * True when anything a new chart's form shows has been filled in. A season, color count or parts
 * expected whose checkbox was unticked is hidden but still held, and a fabric count is a calculator
 * setting that cannot be emptied, so none of them keeps a form from counting as empty.
 */
function hasVisibleEntries(values: ChartFormValues): boolean {
  const shown: ChartFormValues = {
    ...values,
    preferredStartSeason: values.wantToStartNext ? values.preferredStartSeason : null,
    kitColorCount: values.isFormalKit ? values.kitColorCount : null,
    partsExpected: expectedParts(values),
    plannedFabricCount: null,
  };
  return JSON.stringify(shown) !== JSON.stringify(buildInitialValues());
}

export function useChartForm({
  mode,
  initialData,
  designers: initialDesigners,
  genres: initialGenres,
  storageLocations: initialStorageLocations = [],
  stitchingApps: initialStitchingApps = [],
  series: initialSeries = [],
  onSuccess,
  getSupplyRows,
  getCalcParams,
  onValidationError,
  isUploadingFiles = false,
}: UseChartFormOptions) {
  const initial = useMemo(() => buildInitialValues(initialData), [initialData]);
  const [values, setValues] = useState<ChartFormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, setIsPending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const isSubmitDisabled = isPending || isSuccess;
  const [designers, setDesigners] = useState<Designer[]>(initialDesigners);
  const [genres, setGenres] = useState<Genre[]>(initialGenres);
  const [storageLocationsList, setStorageLocationsList] =
    useState<StorageLocationWithStats[]>(initialStorageLocations);
  const [stitchingAppsList, setStitchingAppsList] =
    useState<StitchingAppWithStats[]>(initialStitchingApps);
  const [seriesList, setSeriesList] = useState<SeriesWithStats[]>(initialSeries);

  const isDirty = useMemo(() => {
    return JSON.stringify(values) !== JSON.stringify(initial);
  }, [values, initial]);

  const hasEntries = useMemo(() => hasVisibleEntries(values), [values]);

  const { count: effectiveStitchCount, approximate: isAutoCalculated } = useMemo(
    () => getEffectiveStitchCount(values.stitchCount, values.stitchesWide, values.stitchesHigh),
    [values.stitchCount, values.stitchesWide, values.stitchesHigh],
  );

  const sizeCategory: SizeCategory | null = useMemo(
    () => (effectiveStitchCount > 0 ? calculateSizeCategory(effectiveStitchCount) : null),
    [effectiveStitchCount],
  );

  const setField = useCallback(
    <K extends keyof ChartFormValues>(key: K, value: ChartFormValues[K]) => {
      setValues((prev) => ({ ...prev, [key]: value }));
      // Clear errors for this field -- check both chart.X and project.X paths
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[`chart.${key}`];
        delete updated[`project.${key}`];
        // The form's name for the files is not the schema's
        if (key === "uploadedFiles") delete updated["chart.fileKeys"];
        if (key === "sharesWith" || key === "isFormalKit") delete updated["sharesWith"];
        if (key === "sharesWith") delete updated["sharesWith.name"];
        return updated;
      });
    },
    [],
  );

  const suppressUnloadRef = useRef(false);

  const submitForm = useCallback(async () => {
    if (isUploadingFiles) {
      setErrors({ _form: STILL_UPLOADING });
      return;
    }
    const calcParams = getCalcParams?.();
    const formData = {
      chart: {
        name: values.name,
        designerId: values.designerId,
        seriesId: values.seriesId,
        coverImageUrl: values.coverImageUrl,
        coverThumbnailUrl: values.coverThumbnailUrl,
        fileKeys: values.uploadedFiles,
        stitchCount: values.stitchCount,
        stitchCountApproximate: values.stitchCountApproximate,
        stitchesWide: values.stitchesWide,
        stitchesHigh: values.stitchesHigh,
        genreIds: values.genreIds,
        isPaperChart: values.isPaperChart,
        isFormalKit: values.isFormalKit,
        isSAL: values.isSAL,
        kitColorCount: values.isFormalKit ? values.kitColorCount : null,
        notes: values.notes || null,
      },
      project: {
        status: values.status,
        storageLocationId: values.storageLocationId,
        stitchingAppId: values.stitchingAppId,
        // The edit screen has no fabric picker, so sending the fabric it loaded would undo a
        // link made on the chart's page since; left out, the project keeps what it holds.
        ...(mode === "create" && { fabricId: values.fabricId }),
        ...(mode === "create" &&
          values.plannedFabricCount !== null && { plannedFabricCount: values.plannedFabricCount }),
        needsOnionSkinning: values.needsOnionSkinning,
        startDate: values.startDate || null,
        finishDate: values.finishDate || null,
        ffoDate: values.ffoDate || null,
        wantToStartNext: values.wantToStartNext,
        preferredStartSeason: values.preferredStartSeason,
        startingStitches: values.startingStitches,
        partsExpected: expectedParts(values),
        ...(calcParams && {
          strandCount: calcParams.strandCount,
          overCount: calcParams.overCount,
          wastePercent: calcParams.wastePercent,
        }),
      },
      ...(mode === "create" && { sharesWith: values.sharesWith }),
    };

    const schema = mode === "create" ? newChartSchema : chartFormSchema;
    const result = schema.safeParse(formData);
    if (!result.success) {
      const formatted = formatErrors(result.error);
      setErrors(formatted);
      const firstError = Object.values(formatted)[0];
      if (firstError) toast.error(firstError);
      onValidationError?.();
      return;
    }

    setIsPending(true);
    suppressUnloadRef.current = true;
    try {
      if (mode === "create") {
        const supplyRows = getSupplyRows?.() ?? [];
        // A thread's need may be unknown (null) and is sent as unknown; anything else needs a
        // number of at least 1
        const zeroNeed = supplyRows.find((r) =>
          r.need === null ? r.type !== "THREAD" : r.need < 1,
        );
        if (zeroNeed) {
          const label =
            [brandWithLine(zeroNeed.brandName, zeroNeed.lineName), zeroNeed.code]
              .filter(Boolean)
              .join(" ") || zeroNeed.name;
          setErrors({ _form: `${label} needs at least 1 — change its Need in the supplies list.` });
          suppressUnloadRef.current = false;
          return;
        }
        let response;
        if (supplyRows.length > 0) {
          const supplyPayload = {
            threads: supplyRows
              .filter((r) => r.type === "THREAD")
              .map((r) => ({
                supplyId: r.supplyId,
                stitchCount: r.stitchCount,
                need: r.need,
                have: r.have,
                isNeedOverridden: r.isNeedOverridden,
              })),
            beads: supplyRows
              .filter((r) => r.type === "BEAD")
              .filter(hasKnownNeed)
              .map((r) => ({
                supplyId: r.supplyId,
                need: r.need,
                have: r.have,
              })),
            specialty: supplyRows
              .filter((r) => r.type === "SPECIALTY")
              .filter(hasKnownNeed)
              .map((r) => ({
                supplyId: r.supplyId,
                need: r.need,
                have: r.have,
              })),
          };
          response = await createChartWithSupplies(formData, supplyPayload);
        } else {
          response = await createChart(formData);
        }
        if (!response.success) {
          setErrors({ _form: response.error });
          suppressUnloadRef.current = false;
          return;
        }
        if (response.warning) {
          toast.warning(response.warning);
        }
        setIsSuccess(true);
        onSuccess(response.chartId);
      } else {
        const response = await updateChart(initialData!.id, formData);
        if (!response.success) {
          setErrors({ _form: response.error });
          suppressUnloadRef.current = false;
          return;
        }
        if (response.warning) {
          toast.warning(response.warning);
        }
        setIsSuccess(true);
        onSuccess(initialData!.id);
      }
    } catch (error) {
      console.error("Chart form submission error:", error);
      setErrors({ _form: "An unexpected error occurred" });
      suppressUnloadRef.current = false;
    } finally {
      setIsPending(false);
    }
  }, [
    values,
    mode,
    initialData,
    onSuccess,
    getSupplyRows,
    getCalcParams,
    onValidationError,
    isUploadingFiles,
  ]);

  /** Takes down the "still uploading" refusal once nothing is uploading; other errors stay. */
  const handleUploadsSettled = useCallback(() => {
    setErrors((prev) => {
      if (prev._form !== STILL_UPLOADING) return prev;
      const rest = { ...prev };
      delete rest._form;
      return rest;
    });
  }, []);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      await submitForm();
    },
    [submitForm],
  );

  const handleAddDesigner = useCallback(
    async (name: string, website: string) => {
      suppressUnloadRef.current = true;
      try {
        const result = await createDesigner({
          name,
          website,
        });
        if (!result.success) {
          throw new Error(result.error);
        }
        setDesigners((prev) => [...prev, result.designer]);
        setField("designerId", result.designer.id);
      } finally {
        suppressUnloadRef.current = false;
      }
    },
    [setField],
  );

  const handleAddGenre = useCallback(async (name: string) => {
    suppressUnloadRef.current = true;
    try {
      const result = await createGenre({ name });
      if (!result.success) {
        throw new Error(result.error);
      }
      setGenres((prev) => [...prev, result.genre]);
      setValues((prev) => ({
        ...prev,
        genreIds: [...prev.genreIds, result.genre.id],
      }));
    } finally {
      suppressUnloadRef.current = false;
    }
  }, []);

  const handleAddStorageLocation = useCallback(
    async (name: string) => {
      if (!name.trim()) return;
      suppressUnloadRef.current = true;
      try {
        const result = await createStorageLocation({ name: name.trim() });
        if (!result.success) throw new Error(result.error);
        const newItem: StorageLocationWithStats = {
          id: result.location.id,
          name: result.location.name,
          description: result.location.description,
          projectCount: 0,
        };
        setStorageLocationsList((prev) => [...prev, newItem]);
        setField("storageLocationId", result.location.id);
      } finally {
        suppressUnloadRef.current = false;
      }
    },
    [setField],
  );

  const handleAddStitchingApp = useCallback(
    async (name: string) => {
      if (!name.trim()) return;
      suppressUnloadRef.current = true;
      try {
        const result = await createStitchingApp({ name: name.trim() });
        if (!result.success) throw new Error(result.error);
        const newItem: StitchingAppWithStats = {
          id: result.app.id,
          name: result.app.name,
          description: result.app.description,
          projectCount: 0,
        };
        setStitchingAppsList((prev) => [...prev, newItem]);
        setField("stitchingAppId", result.app.id);
      } finally {
        suppressUnloadRef.current = false;
      }
    },
    [setField],
  );

  const handleAddSeries = useCallback(
    async (name: string) => {
      if (!name.trim()) return;
      suppressUnloadRef.current = true;
      try {
        const result = await createSeries({ name: name.trim() });
        if (!result.success) {
          throw new Error(result.error);
        }
        const newItem: SeriesWithStats = {
          id: result.series.id,
          name: result.series.name,
          totalCount: result.series.totalCount,
          designers: [],
          notes: result.series.notes,
          progress: { ownedCount: 0, finishedCount: 0, totalCount: result.series.totalCount },
          coverCharts: [],
        };
        setSeriesList((prev) => [...prev, newItem]);
        setField("seriesId", result.series.id);
      } finally {
        suppressUnloadRef.current = false;
      }
    },
    [setField],
  );

  /** Discarding the form is the answer to the browser's own "leave this page?" question. */
  const allowLeaving = useCallback(() => {
    suppressUnloadRef.current = true;
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      if (suppressUnloadRef.current) return;
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  return {
    values,
    setField,
    effectiveStitchCount,
    sizeCategory,
    isAutoCalculated,
    errors,
    isPending,
    isSuccess,
    isSubmitDisabled,
    isDirty,
    hasEntries,
    allowLeaving,
    handleSubmit,
    submitForm,
    handleUploadsSettled,
    designers,
    genres,
    handleAddDesigner,
    handleAddGenre,
    storageLocationsList,
    stitchingAppsList,
    seriesList,
    handleAddStorageLocation,
    handleAddStitchingApp,
    handleAddSeries,
  };
}

/** Narrows rather than drops: a bead or specialty row with no need was refused before the payload. */
function hasKnownNeed(row: SupplyRow): row is SupplyRow & { need: number } {
  return row.need !== null;
}
