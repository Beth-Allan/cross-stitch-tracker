"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/features/charts/form-primitives/form-field";
import { SearchableSelect } from "@/components/features/charts/form-primitives/searchable-select";
import { StyledCheckbox } from "@/components/features/charts/form-primitives/styled-checkbox";
import { InlineBrandDialog } from "@/components/features/shared/inline-brand-dialog";
import { brandWithLine } from "@/lib/utils/supply-label";
import {
  createThread,
  updateThread,
  createBead,
  updateBead,
  createSpecialtyItem,
  updateSpecialtyItem,
  createSupplyBrand,
} from "@/lib/actions/supply-actions";
import { ColorSwatch } from "./color-swatch";
import type { ColorFamily } from "@/generated/prisma/client";
import { COLOR_FAMILIES, COLOR_FAMILY_LABELS, UNCLASSIFIED_LABEL } from "@/types/supply";
import { SUPPLY_TEXT_LIMITS } from "@/lib/validations/supply";
import { optionFrom } from "@/lib/utils/select-option";
import type { SupplyBrandWithLines, SupplyType } from "@/types/supply";

/** The lowercase prop the modal is opened with, as the enum the database stores. */
const SUPPLY_TYPE_BY_MODE: Record<"thread" | "bead" | "specialty", SupplyType> = {
  thread: "THREAD",
  bead: "BEAD",
  specialty: "SPECIALTY",
};

interface ThreadInitialData {
  id: string;
  brandId: string;
  /** The thread's own line, which the line picker opens on when its brand has several. */
  lineId?: string;
  colorCode: string;
  colorName: string;
  hexColor: string | null;
  colorFamily: ColorFamily | null;
  /** The line's name when the brand has several; shown in the summary, never edited here. */
  lineName?: string | null;
  /** Required, so an edit always sends the saved mark back rather than a default over it. */
  discontinued: boolean;
  substituteNote: string | null;
  /** Marked by the catalogue loader: its list owns the code and brand, so the form locks them. */
  fromCatalogue?: boolean;
}

interface BeadInitialData {
  id: string;
  brandId: string;
  productCode: string;
  colorName: string;
  hexColor: string | null;
  colorFamily: ColorFamily | null;
  /** The bead's own line (`Bead.line`); shown in the summary, never edited here. */
  lineName?: string | null;
  /** Required, as on a thread. */
  discontinued: boolean;
  substituteNote: string | null;
  /** As on a thread. */
  fromCatalogue?: boolean;
}

interface SpecialtyInitialData {
  id: string;
  brandId: string;
  productCode: string;
  colorName: string;
  description?: string;
  hexColor: string;
}

export type InitialData = ThreadInitialData | BeadInitialData | SpecialtyInitialData;

interface SupplyFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  supplyType: "thread" | "bead" | "specialty";
  brands: SupplyBrandWithLines[];
  initialData?: InitialData;
  onSuccess?: () => void;
}

const SUBMIT_LABELS: Record<string, Record<string, string>> = {
  create: { thread: "Add Thread", bead: "Add Bead", specialty: "Add Item" },
  edit: { thread: "Save Changes", bead: "Save Changes", specialty: "Save Changes" },
};

const TITLE_LABELS: Record<string, Record<string, string>> = {
  create: { thread: "Add Thread", bead: "Add Bead", specialty: "Add Specialty Item" },
  edit: { thread: "Edit Thread", bead: "Edit Bead", specialty: "Edit Specialty Item" },
};

export function SupplyFormModal({
  open,
  onOpenChange,
  mode,
  supplyType,
  brands,
  initialData,
  onSuccess,
}: SupplyFormModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Form state — initialized from props; parent uses key prop to remount on edit
  const initCode = initialData
    ? "colorCode" in initialData
      ? initialData.colorCode
      : "productCode" in initialData
        ? initialData.productCode
        : ""
    : "";
  const supplyTypeValue = SUPPLY_TYPE_BY_MODE[supplyType];
  // The list holds brands of every type, so a new supply starts on the first of its own
  const [brandId, setBrandId] = useState(
    initialData?.brandId ?? brands.find((b) => b.supplyType === supplyTypeValue)?.id ?? "",
  );
  const savedLineId = initialData && "lineId" in initialData ? (initialData.lineId ?? "") : "";
  const [lineId, setLineId] = useState(savedLineId);
  const [code, setCode] = useState(initCode);
  const [colorName, setColorName] = useState(initialData?.colorName ?? "");
  // A new supply starts from a grey to adjust. A saved one with no published colour starts blank
  // and stays colourless unless Beth picks one: a fallback here would save a stand-in swatch.
  const [hexColor, setHexColor] = useState(initialData ? (initialData.hexColor ?? "") : "#666666");
  const [colorFamily, setColorFamily] = useState<ColorFamily | "">(
    initialData ? ("colorFamily" in initialData ? (initialData.colorFamily ?? "") : "") : "GRAY",
  );
  const [description, setDescription] = useState(
    initialData && "description" in initialData ? (initialData.description ?? "") : "",
  );
  const [discontinued, setDiscontinued] = useState(
    initialData && "discontinued" in initialData ? initialData.discontinued : false,
  );
  // Kept while the box is unticked, so a note survives an untick and returns with the next tick
  const [substituteNote, setSubstituteNote] = useState(
    initialData && "substituteNote" in initialData ? (initialData.substituteNote ?? "") : "",
  );

  // Brand state
  const [localBrands, setLocalBrands] = useState(brands);
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);
  const [brandDialogName, setBrandDialogName] = useState("");

  // Errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  const chosenBrand = localBrands.find((b) => b.id === brandId);
  const brandLines = supplyType === "thread" ? (chosenBrand?.threadLines ?? []) : [];
  // Which line a thread is on changes its skein count, so a brand with several asks
  const asksForLine = brandLines.length > 1;

  const filteredBrandOptions = localBrands
    .filter((b) => b.supplyType === supplyTypeValue)
    .map((b) => ({ value: b.id, label: b.name }));

  async function handleAddBrand(name: string, website: string) {
    const result = await createSupplyBrand({
      name,
      supplyType: supplyTypeValue,
      website,
    });
    if (result.success && result.brand) {
      // A brand made here has no line yet: its first thread gets one
      setLocalBrands((prev) => [...prev, { ...result.brand!, threadLines: [] }]);
      chooseBrand(result.brand.id);
      toast.success(`Brand "${result.brand.name}" created`);
    } else {
      throw new Error(result.error ?? "Failed to create brand");
    }
  }

  // A line chosen belongs to its brand, so another brand starts unchosen; back on the saved
  // brand, the thread's own line returns
  function chooseBrand(next: string) {
    setBrandId(next);
    setLineId(next === initialData?.brandId ? savedLineId : "");
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (!brandId) newErrors.brandId = "Brand is required";
    if (asksForLine && !lineId) newErrors.lineId = "Choose the line this thread belongs to";
    if (!code.trim())
      newErrors.code =
        supplyType === "thread" ? "Color code is required" : "Product code is required";
    if (!colorName.trim()) newErrors.colorName = "Color name is required";
    const colourRequired = supplyType === "specialty";
    if ((colourRequired || hexColor.trim() !== "") && !/^#[0-9A-Fa-f]{6}$/.test(hexColor.trim())) {
      newErrors.hexColor = "Must be a valid hex color (e.g., #FF5733)";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!validate()) return;

    startTransition(async () => {
      try {
        let result: { success: boolean; error?: string };

        if (supplyType === "thread") {
          const formData = {
            brandId,
            // Sent only when asked for: a one-line brand's thread takes that line, and an edit
            // that sends none keeps the thread's own
            lineId: asksForLine ? lineId : undefined,
            colorCode: code.trim(),
            colorName: colorName.trim(),
            hexColor,
            colorFamily,
            discontinued,
            substituteNote,
          };
          result =
            mode === "edit" && initialData
              ? await updateThread(initialData.id, formData)
              : await createThread(formData);
        } else if (supplyType === "bead") {
          const formData = {
            brandId,
            productCode: code.trim(),
            colorName: colorName.trim(),
            hexColor,
            colorFamily,
            discontinued,
            substituteNote,
          };
          result =
            mode === "edit" && initialData
              ? await updateBead(initialData.id, formData)
              : await createBead(formData);
        } else {
          const formData = {
            brandId,
            productCode: code.trim(),
            colorName: colorName.trim(),
            hexColor,
            description: description.trim(),
          };
          result =
            mode === "edit" && initialData
              ? await updateSpecialtyItem(initialData.id, formData)
              : await createSpecialtyItem(formData);
        }

        if (result.success) {
          toast.success(mode === "edit" ? "Supply updated" : "Supply added");
          onSuccess?.();
          router.refresh();
          onOpenChange(false);
        } else {
          // Check for specific validation errors
          if (result.error?.includes("hex color")) {
            setErrors((prev) => ({ ...prev, hexColor: result.error! }));
          } else if (result.error?.includes("already exists")) {
            setErrors((prev) => ({ ...prev, code: result.error! }));
          } else {
            toast.error(result.error ?? "Something went wrong. Please try again.");
          }
        }
      } catch (error) {
        console.error("Save supply failed:", error);
        toast.error("Something went wrong. Please try again.");
      }
    });
  }

  // A thread's line is the one chosen, or its brand's only line, which may be named. A brand
  // with no line yet names none, and on the saved brand the saved name stands. A bead's line is
  // its own text and moves with it
  const savedLineName = initialData && "lineName" in initialData ? initialData.lineName : null;
  const threadLine =
    brandLines.length === 1 ? brandLines[0] : brandLines.find((l) => l.id === lineId);
  const summaryLineName =
    supplyType !== "thread"
      ? savedLineName
      : threadLine
        ? threadLine.name
        : brandId === initialData?.brandId && !asksForLine
          ? savedLineName
          : null;
  const submitLabel = SUBMIT_LABELS[mode][supplyType];
  const titleLabel = TITLE_LABELS[mode][supplyType];
  const codeLabel = supplyType === "thread" ? "Color Code" : "Product Code";
  // The server refuses a change to either; the form says so before Beth tries
  const codeLocked =
    initialData != null && "fromCatalogue" in initialData && !!initialData.fromCatalogue;
  const savedBrandName =
    localBrands.find((b) => b.id === initialData?.brandId)?.name ?? "The maker";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">{titleLabel}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-muted/50 flex items-center gap-4 rounded-lg p-3">
            <ColorSwatch hexColor={hexColor.trim() === "" ? null : hexColor} size="lg" />
            <div>
              <p className="text-foreground text-sm font-medium">
                {code || "Code"} &mdash; {colorName || "Color Name"}
              </p>
              <p className="text-muted-foreground text-xs">
                {brandWithLine(
                  localBrands.find((b) => b.id === brandId)?.name ?? "Brand",
                  summaryLineName,
                )}{" "}
                {colorFamily ? `\u00B7 ${COLOR_FAMILY_LABELS[colorFamily] ?? colorFamily}` : ""}
              </p>
            </div>
          </div>

          <FormField label="Brand" htmlFor="supply-brand" required error={errors.brandId}>
            <SearchableSelect
              options={filteredBrandOptions}
              value={brandId || null}
              onChange={(val) => chooseBrand(val ?? "")}
              placeholder="Select brand..."
              disabled={codeLocked}
              onAddNew={(searchTerm) => {
                setBrandDialogName(searchTerm);
                setBrandDialogOpen(true);
              }}
            />
            <InlineBrandDialog
              open={brandDialogOpen}
              onOpenChange={setBrandDialogOpen}
              initialName={brandDialogName}
              onSubmit={handleAddBrand}
            />
          </FormField>

          {asksForLine && (
            <FormField
              label="Line"
              htmlFor="supply-line"
              required
              error={errors.lineId}
              hint={codeLocked ? `${savedBrandName}'s list sets this colour's line` : undefined}
            >
              <select
                id="supply-line"
                aria-label="Line"
                aria-describedby={
                  errors.lineId ? "supply-line-error" : codeLocked ? "supply-line-hint" : undefined
                }
                value={lineId}
                onChange={(e) => setLineId(e.target.value)}
                disabled={codeLocked}
                aria-invalid={!!errors.lineId}
                className="border-input bg-background ring-offset-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Choose a line...</option>
                {brandLines.map((l) => (
                  <option key={l.id} value={l.id}>
                    {brandWithLine(chosenBrand?.name ?? "", l.name)}
                  </option>
                ))}
              </select>
            </FormField>
          )}

          <FormField
            label={codeLabel}
            htmlFor="supply-code"
            required
            error={errors.code}
            hint={
              codeLocked ? `${savedBrandName}'s list sets this colour's code and brand` : undefined
            }
          >
            <Input
              id="supply-code"
              aria-label={codeLabel}
              aria-describedby={
                errors.code ? "supply-code-error" : codeLocked ? "supply-code-hint" : undefined
              }
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={supplyType === "thread" ? "e.g., 310" : "e.g., 00123"}
              maxLength={SUPPLY_TEXT_LIMITS.code}
              disabled={codeLocked}
              autoFocus={!codeLocked}
            />
          </FormField>

          <FormField
            label="Color Name"
            htmlFor="supply-color-name"
            required
            error={errors.colorName}
          >
            <Input
              id="supply-color-name"
              aria-label="Color Name"
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              placeholder="e.g., Black"
              maxLength={SUPPLY_TEXT_LIMITS.name}
              autoFocus={codeLocked}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Hex Color"
              htmlFor="supply-hex-color"
              required={supplyType === "specialty"}
              error={errors.hexColor}
            >
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(hexColor) ? hexColor : "#666666"}
                  onChange={(e) => setHexColor(e.target.value)}
                  className="border-input h-8 w-8 cursor-pointer rounded border"
                />
                <Input
                  id="supply-hex-color"
                  aria-label="Hex Color"
                  value={hexColor}
                  onChange={(e) => setHexColor(e.target.value)}
                  placeholder="#000000"
                  className="font-mono text-sm"
                />
              </div>
            </FormField>

            {supplyType !== "specialty" && (
              <FormField label="Color Family" htmlFor="supply-color-family">
                <select
                  id="supply-color-family"
                  aria-label="Color Family"
                  value={colorFamily}
                  onChange={(e) => setColorFamily(optionFrom(COLOR_FAMILIES, e.target.value) ?? "")}
                  className="border-input bg-background ring-offset-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <option value="">{UNCLASSIFIED_LABEL}</option>
                  {COLOR_FAMILIES.map((f) => (
                    <option key={f} value={f}>
                      {COLOR_FAMILY_LABELS[f]}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
          </div>

          {supplyType !== "specialty" && (
            <div className="space-y-3">
              <StyledCheckbox
                label="Discontinued"
                checked={discontinued}
                onChange={setDiscontinued}
              />
              {discontinued && (
                <FormField
                  label="Substitute note"
                  htmlFor="supply-substitute-note"
                  hint="Shown under the colour's name, beside the mark"
                >
                  <Textarea
                    id="supply-substitute-note"
                    value={substituteNote}
                    onChange={(e) => setSubstituteNote(e.target.value)}
                    placeholder={supplyType === "thread" ? "e.g., Usual swap: 3813" : undefined}
                    maxLength={SUPPLY_TEXT_LIMITS.substituteNote}
                    rows={2}
                  />
                </FormField>
              )}
            </div>
          )}

          {supplyType === "specialty" && (
            <FormField
              label="Description"
              htmlFor="supply-description"
              hint="Product type, size, or other details"
            >
              <Textarea
                id="supply-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., #4 Very Fine Braid"
                maxLength={SUPPLY_TEXT_LIMITS.description}
                rows={2}
              />
            </FormField>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (mode === "edit" ? "Saving..." : "Adding...") : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
