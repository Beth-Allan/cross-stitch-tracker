import type { ChartFormValues } from "./use-chart-form";
import type { SupplyRow, CalcParams } from "@/components/features/supply-table/types";
import { DEFAULT_CALC_PARAMS } from "@/components/features/supply-table/types";
import type { SkeinLine, StrandStructure } from "@/types/supply";
import { lineNameOf } from "@/lib/utils/supply-label";
import { countFor, threadNeed } from "@/components/features/supply-table/thread-need";
import { FABRIC_COUNTS } from "@/types/fabric";

export const DRAFT_KEY = "chart-draft";

const SUPPLY_TYPES = new Set(["THREAD", "BEAD", "SPECIALTY"]);

/** Keyed by the enum, so a strand structure added to the schema fails the type check here. */
const STRAND_STRUCTURES: Record<StrandStructure, true> = { SIX_STRAND: true, USED_WHOLE: true };

const isStrandStructure = (v: unknown): v is StrandStructure =>
  typeof v === "string" && Object.hasOwn(STRAND_STRUCTURES, v);

/**
 * A stored row as the guard vouches for it: its line, line name and discontinued mark are
 * `restoreSupplyRow`'s.
 */
type StoredSupplyRow = Omit<SupplyRow, "line" | "lineName" | "discontinued" | "substituteNote"> & {
  line?: unknown;
  lineName?: unknown;
  discontinued?: unknown;
  substituteNote?: unknown;
};

/**
 * Lightweight runtime guard — rejects malformed supply rows from localStorage. Only a thread's
 * need may be null (unknown). The row's line, line name and mark are not checked here:
 * `restoreSupplyRow` reads a missing or malformed one as unknown, absent or unmarked.
 */
function isValidSupplyRow(s: unknown): s is StoredSupplyRow {
  if (typeof s !== "object" || s === null) return false;
  const r = s as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.supplyId === "string" &&
    typeof r.type === "string" &&
    SUPPLY_TYPES.has(r.type) &&
    typeof r.code === "string" &&
    typeof r.name === "string" &&
    typeof r.brandName === "string" &&
    (typeof r.hexColor === "string" || r.hexColor === null) &&
    typeof r.stitchCount === "number" &&
    (typeof r.need === "number" || (r.need === null && r.type === "THREAD")) &&
    typeof r.have === "number" &&
    typeof r.isNeedOverridden === "boolean"
  );
}

/**
 * A stored line only when every field is one the calculator can read; anything else is unknown.
 * A row saved before rows carried their thread's line has none, and a field that is missing
 * would reach the calculator as `undefined`, pass its `=== null` check, and come out as NaN.
 */
function restoreLine(line: unknown): SkeinLine | null {
  if (typeof line !== "object" || line === null) return null;
  const { skeinLengthMm, strandStructure, cutLengthInches } = line as Record<string, unknown>;
  if (skeinLengthMm !== null && typeof skeinLengthMm !== "number") return null;
  if (strandStructure !== null && !isStrandStructure(strandStructure)) return null;
  if (cutLengthInches !== null && typeof cutLengthInches !== "number") return null;
  return { skeinLengthMm, strandStructure, cutLengthInches };
}

/**
 * A row saved before rows carried their line's name has none, and shows its brand alone. A thread
 * or bead row shows the discontinued mark it was saved with, unmarked if saved before rows carried
 * one; a mark changed since shows once the chart is saved and its project tab reads the supply.
 * Specialty items carry no mark.
 */
function restoreSupplyRow(row: StoredSupplyRow): SupplyRow {
  const { discontinued, substituteNote, ...rest } = row;
  return {
    ...rest,
    line: restoreLine(row.line),
    lineName: typeof row.lineName === "string" ? lineNameOf(row.lineName) : null,
    ...(row.type !== "SPECIALTY" && {
      discontinued: discontinued === true,
      substituteNote: typeof substituteNote === "string" ? substituteNote : null,
    }),
  };
}

/**
 * V2 draft format that includes supply rows and calc params
 * alongside the form values. Backward-compatible with V1 drafts.
 */
export interface DraftV2 {
  version: 2;
  form: ChartFormValues;
  supplies: SupplyRow[];
  calcParams: CalcParams;
}

/**
 * Serialize current form values to localStorage under the draft key.
 * Fails silently if localStorage is full or unavailable.
 */
export function saveDraft(values: ChartFormValues): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(values));
  } catch {
    // localStorage may be full or unavailable -- fail silently
  }
}

/**
 * Read draft from localStorage, parse JSON, merge with defaults for schema
 * evolution resilience, and null out stale reference IDs.
 *
 * Returns ChartFormValues if a valid draft exists, null otherwise.
 */
export function loadDraft(
  defaults: ChartFormValues,
  validDesignerIds: string[],
  validStorageIds: string[],
  validAppIds: string[],
  validFabricIds: string[] = [],
): ChartFormValues | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ChartFormValues>;

    // Merge with defaults so missing fields from old drafts get safe values
    const merged: ChartFormValues = { ...defaults, ...parsed };

    // Stale ID detection: null out IDs that no longer exist
    if (merged.designerId && !validDesignerIds.includes(merged.designerId)) {
      merged.designerId = null;
    }
    if (merged.storageLocationId && !validStorageIds.includes(merged.storageLocationId)) {
      merged.storageLocationId = null;
    }
    if (merged.stitchingAppId && !validAppIds.includes(merged.stitchingAppId)) {
      merged.stitchingAppId = null;
    }
    if (merged.fabricId && !validFabricIds.includes(merged.fabricId)) {
      merged.fabricId = null;
    }

    return merged;
  } catch {
    // Invalid JSON or localStorage unavailable
    return null;
  }
}

/**
 * Remove the draft key from localStorage on successful Create.
 * Fails silently if localStorage is unavailable.
 */
export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // localStorage may be unavailable -- fail silently
  }
}

/**
 * Serialize current form values, supply rows, and calc params to localStorage
 * as a versioned V2 draft. Supersedes saveDraft for the creation flow.
 */
export function saveDraftV2(
  form: ChartFormValues,
  supplies: SupplyRow[],
  calcParams: CalcParams,
): void {
  try {
    const draft: DraftV2 = { version: 2, form, supplies, calcParams };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // localStorage full or unavailable -- fail silently
  }
}

/**
 * Read draft from localStorage with V2 format support.
 *
 * - V2 format (has `version: 2`): returns form + supplies + calcParams
 * - V1 format (no version field): wraps in V2 shape with empty supplies
 * - Invalid/missing: returns null
 *
 * Applies stale ID detection same as loadDraft.
 */
export function loadDraftV2(
  defaults: ChartFormValues,
  validDesignerIds: string[],
  validStorageIds: string[],
  validAppIds: string[],
  validFabricIds: string[] = [],
): { form: ChartFormValues; supplies: SupplyRow[]; calcParams: CalcParams } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    // V1 format (no version field) -- delegate to existing loadDraft, wrap result
    if (!parsed.version) {
      const form = loadDraft(
        defaults,
        validDesignerIds,
        validStorageIds,
        validAppIds,
        validFabricIds,
      );
      if (!form) return null;
      return { form, supplies: [], calcParams: DEFAULT_CALC_PARAMS };
    }

    // V2 format
    const draft = parsed as DraftV2;
    const merged: ChartFormValues = { ...defaults, ...draft.form };

    // Stale ID detection (same pattern as loadDraft)
    if (merged.designerId && !validDesignerIds.includes(merged.designerId)) {
      merged.designerId = null;
    }
    if (merged.storageLocationId && !validStorageIds.includes(merged.storageLocationId)) {
      merged.storageLocationId = null;
    }
    if (merged.stitchingAppId && !validAppIds.includes(merged.stitchingAppId)) {
      merged.stitchingAppId = null;
    }
    const fabricGone = merged.fabricId !== null && !validFabricIds.includes(merged.fabricId);
    if (fabricGone) merged.fabricId = null;

    const validSupplies = (draft.supplies ?? []).filter(isValidSupplyRow).map(restoreSupplyRow);
    const savedParams = draft.calcParams ?? DEFAULT_CALC_PARAMS;
    if (merged.fabricId !== null) {
      return { form: merged, supplies: validSupplies, calcParams: savedParams };
    }

    const calcParams = {
      ...savedParams,
      fabricCount: restoredCount(merged, savedParams, fabricGone),
    };
    const supplies =
      calcParams.fabricCount === savedParams.fabricCount
        ? validSupplies
        : validSupplies.map((row) => reworkedRow(row, calcParams));
    return { form: merged, supplies, calcParams };
  } catch {
    return null;
  }
}

const isOfferedCount = (count: number) => (FABRIC_COUNTS as readonly number[]).includes(count);

/**
 * The count a draft with no fabric is restored at, setting `form.plannedFabricCount` to match, so
 * the COUNT box, the figures and the count the new project keeps all agree. A fabric that has gone
 * since is unlinked, which brings the draft's own count back, or the default. A draft saved before
 * the count was kept on its own holds the count Beth chose in `calcParams`, which becomes her
 * count when the box offers it; one it does not offer goes back to the default.
 */
function restoredCount(form: ChartFormValues, saved: CalcParams, fabricGone: boolean): number {
  if (!fabricGone && form.plannedFabricCount === null && isOfferedCount(saved.fabricCount)) {
    if (saved.fabricCount !== DEFAULT_CALC_PARAMS.fabricCount) {
      form.plannedFabricCount = saved.fabricCount;
    }
    return saved.fabricCount;
  }
  return countFor({ fabricCount: undefined, plannedFabricCount: form.plannedFabricCount });
}

/** A calculated thread line worked out again at the restored count; a typed need keeps its figure. */
function reworkedRow(row: SupplyRow, calcParams: CalcParams): SupplyRow {
  if (row.type !== "THREAD" || row.isNeedOverridden || row.stitchCount <= 0) return row;
  const need = threadNeed(row.stitchCount, calcParams, row.line);
  return need === null ? row : { ...row, need };
}
