"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/features/charts/form-primitives/searchable-select";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";
import { brandWithLine, customBrandName } from "@/lib/utils/supply-label";
import { SUPPLY_TEXT_LIMITS } from "@/lib/validations/supply";
import { optionFrom } from "@/lib/utils/select-option";
import {
  COLOR_FAMILIES,
  COLOR_FAMILY_LABELS,
  type ColorFamily,
  type SupplyBrandWithLines,
} from "@/types/supply";
import type { SupplyType, CreateSupplyData } from "./types";

/** The brand picker's value for its type's "Custom" brand, which the server makes on first use. */
const CUSTOM_BRAND_ID = "default";

const LABEL_MAP: Record<
  SupplyType,
  {
    title: string;
    nameLabel: string;
    namePlaceholder?: string;
    codeLabel: string;
    codePlaceholder: string;
  }
> = {
  THREAD: {
    title: "Create Thread",
    nameLabel: "Color Name",
    namePlaceholder: "e.g. Christmas Red",
    codeLabel: "Color Code",
    codePlaceholder: "e.g. 321 (optional)",
  },
  BEAD: {
    title: "Create Bead",
    nameLabel: "Bead Name",
    namePlaceholder: "e.g. Glass Seed Bead",
    codeLabel: "Product Code",
    codePlaceholder: "e.g. 02013 (optional)",
  },
  SPECIALTY: {
    title: "Create Specialty Item",
    nameLabel: "Product Name",
    codeLabel: "Product Code",
    codePlaceholder: "Optional",
  },
};

interface FieldError {
  field: "name" | "colorFamily" | "lineId";
  message: string;
}

interface InlineCreateDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateSupplyData) => void;
  supplyType: SupplyType;
  defaultCode?: string;
  /** The thread brands a new thread can be filed under, fetched each time the dialog opens. */
  loadThreadBrands: () => Promise<SupplyBrandWithLines[]>;
  /** Where the new one goes, as the box words it */
  addsTo?: string;
  /** Why the last try was not saved, for a caller that says so here rather than in a toast */
  refusal?: string | null;
}

export function InlineCreateDialog({
  open,
  onClose,
  onSubmit,
  supplyType,
  defaultCode,
  loadThreadBrands,
  addsTo = "the table",
  refusal,
}: InlineCreateDialogProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(defaultCode ?? "");
  const [colorFamily, setColorFamily] = useState<ColorFamily | "">("");
  const [brandId, setBrandId] = useState(CUSTOM_BRAND_ID);
  const [lineId, setLineId] = useState("");
  const [threadBrands, setThreadBrands] = useState<SupplyBrandWithLines[]>([]);
  const [brandsFailed, setBrandsFailed] = useState(false);
  const [error, setError] = useState<FieldError | null>(null);

  // Specialty items carry no colour family, so there is nothing to ask them for
  const needsColorFamily = supplyType !== "SPECIALTY";
  // Only a thread's brand changes its figure (its line's length, strands and cut), so only a
  // thread is offered one; a bead or specialty item is filed under its type's Custom brand
  const offersBrand = supplyType === "THREAD";
  const customName = customBrandName(supplyType);

  // Reset form fields when dialog opens
  useEffect(() => {
    if (open) {
      setName("");
      setCode(defaultCode ?? "");
      setColorFamily("");
      setBrandId(CUSTOM_BRAND_ID);
      setLineId("");
      setError(null);
    }
  }, [open, defaultCode]);

  useEffect(() => {
    if (!open || !offersBrand) return;
    let current = true;
    loadThreadBrands().then(
      (brands) => {
        if (!current) return;
        setThreadBrands(brands);
        setBrandsFailed(false);
      },
      (loadError: unknown) => {
        console.error("Loading thread brands failed:", loadError);
        if (current) setBrandsFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [open, offersBrand, loadThreadBrands]);

  // Custom (Thread) leads the list under its "default" id, so a real brand of that name is not
  // listed twice: the server files "default" under that same brand
  const brandOptions = [
    { value: CUSTOM_BRAND_ID, label: customName },
    ...threadBrands
      .filter((b) => b.name !== customName)
      .map((b) => ({ value: b.id, label: b.name })),
  ];
  // "default" files under her own Custom (Thread) brand once it exists, so its lines are its own
  const chosenBrand = threadBrands.find((b) =>
    brandId === CUSTOM_BRAND_ID ? b.name === customName : b.id === brandId,
  );
  const brandLines = chosenBrand?.threadLines ?? [];
  // Which line a thread is on changes its skein count, so a brand with several asks
  const asksForLine = brandLines.length > 1;
  const lineIds = brandLines.map((l) => l.id);

  // A line chosen belongs to its brand, so another brand starts unchosen; a cleared brand is
  // Custom (Thread) again
  function chooseBrand(next: string | null) {
    setBrandId(next ?? CUSTOM_BRAND_ID);
    setLineId("");
    if (error?.field === "lineId") setError(null);
  }

  function handleSubmit() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError({ field: "name", message: "Name is required" });
      return;
    }
    // Reachable by Enter only -- the button is disabled -- but a silent no-op is worse
    if (needsColorFamily && !colorFamily) {
      setError({ field: "colorFamily", message: "Choose a color family" });
      return;
    }
    if (asksForLine && !lineId) {
      setError({ field: "lineId", message: "Choose the line this thread belongs to" });
      return;
    }

    setError(null);
    onSubmit({
      name: trimmedName,
      code: code.trim() || undefined,
      brandId,
      brandName: chosenBrand?.name ?? customName,
      // Sent only when asked for: a one-line brand's thread takes that line
      ...(asksForLine ? { lineId } : {}),
      hexColor: DEFAULT_SUPPLY_HEX,
      ...(colorFamily ? { colorFamily } : {}),
    });
  }

  const labels = LABEL_MAP[supplyType];
  const typeLabel =
    supplyType === "THREAD" ? "thread" : supplyType === "BEAD" ? "bead" : "specialty item";

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription>
            Create a new {typeLabel} and add it to {addsTo}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          {offersBrand && (
            <div role="group" aria-labelledby="inline-create-brand-label">
              <span
                id="inline-create-brand-label"
                className="text-foreground mb-1 block text-sm font-medium"
              >
                Brand
              </span>
              <SearchableSelect
                options={brandOptions}
                value={brandId}
                onChange={chooseBrand}
                placeholder={customName}
              />
              {brandsFailed && (
                <p className="text-destructive mt-1 text-xs">
                  Couldn&apos;t load your brands, so only {customName} is offered.
                </p>
              )}
            </div>
          )}

          {asksForLine && (
            <div>
              <label
                htmlFor="inline-create-line"
                className="text-foreground mb-1 block text-sm font-medium"
              >
                Line
              </label>
              <select
                id="inline-create-line"
                value={lineId}
                onChange={(e) => {
                  setLineId(optionFrom(lineIds, e.target.value) ?? "");
                  if (error?.field === "lineId") setError(null);
                }}
                aria-invalid={error?.field === "lineId"}
                aria-describedby={
                  error?.field === "lineId" ? "inline-create-line-error" : undefined
                }
                className="border-input bg-background ring-offset-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <option value="">Choose a line...</option>
                {brandLines.map((l) => (
                  <option key={l.id} value={l.id}>
                    {brandWithLine(chosenBrand?.name ?? "", l.name)}
                  </option>
                ))}
              </select>
              {error?.field === "lineId" && (
                <p id="inline-create-line-error" className="text-destructive mt-1 text-xs">
                  {error.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="inline-create-name"
              className="text-foreground mb-1 block text-sm font-medium"
            >
              {labels.nameLabel}
            </label>
            <Input
              id="inline-create-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error?.field === "name") setError(null);
              }}
              placeholder={labels.namePlaceholder}
              maxLength={SUPPLY_TEXT_LIMITS.name}
              aria-invalid={error?.field === "name"}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
            {error?.field === "name" && (
              <p className="text-destructive mt-1 text-xs">{error.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="inline-create-code"
              className="text-foreground mb-1 block text-sm font-medium"
            >
              {labels.codeLabel}
            </label>
            <Input
              id="inline-create-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={labels.codePlaceholder}
              maxLength={SUPPLY_TEXT_LIMITS.quickAddCode}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
          </div>

          {needsColorFamily && (
            <div>
              <label
                htmlFor="inline-create-color-family"
                className="text-foreground mb-1 block text-sm font-medium"
              >
                Color Family
              </label>
              <select
                id="inline-create-color-family"
                value={colorFamily}
                onChange={(e) => {
                  setColorFamily(optionFrom(COLOR_FAMILIES, e.target.value) ?? "");
                  if (error?.field === "colorFamily") setError(null);
                }}
                aria-invalid={error?.field === "colorFamily"}
                className="border-input bg-background ring-offset-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <option value="">Choose a family...</option>
                {COLOR_FAMILIES.map((f) => (
                  <option key={f} value={f}>
                    {COLOR_FAMILY_LABELS[f]}
                  </option>
                ))}
              </select>
              {error?.field === "colorFamily" && (
                <p className="text-destructive mt-1 text-xs">{error.message}</p>
              )}
            </div>
          )}
        </div>

        {refusal && (
          <p role="alert" className="text-destructive text-sm">
            {refusal}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={needsColorFamily && !colorFamily}
            className="disabled:opacity-40"
          >
            Create &amp; Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
