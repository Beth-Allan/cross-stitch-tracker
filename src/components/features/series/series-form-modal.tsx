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
import { InlineDesignerDialog } from "@/components/features/charts/inline-designer-dialog";
import { MAX_SERIES_NAME_LENGTH } from "@/lib/validations/series";
import { tooBigToSave } from "@/lib/validations/fields";
import { createDesigner } from "@/lib/actions/designer-actions";
import { createSeries, updateSeries } from "@/lib/actions/series-actions";
import type { SeriesDesigner, SeriesWithStats } from "@/types/series";

interface SeriesFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  designers: SeriesDesigner[];
  /** The series being edited; left out, the form adds a new one */
  series?: Pick<SeriesWithStats, "id" | "name" | "totalCount" | "designerId" | "notes">;
}

export function SeriesFormModal({ open, onOpenChange, designers, series }: SeriesFormModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [totalCount, setTotalCount] = useState("");
  const [designerId, setDesignerId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [totalCountError, setTotalCountError] = useState<string | null>(null);

  const [addedDesigners, setAddedDesigners] = useState<SeriesDesigner[]>([]);
  const [designerDialogOpen, setDesignerDialogOpen] = useState(false);
  const [designerDialogName, setDesignerDialogName] = useState("");
  const designerOptions = [
    ...designers,
    ...addedDesigners.filter((added) => !designers.some((d) => d.id === added.id)),
  ].map((d) => ({ value: d.id, label: d.name }));

  // Filled when the form opens, never by a refreshed series alone: adding a designer from inside
  // the form can refresh the page behind it, and would wipe what Beth has typed
  const openFor = open ? (series?.id ?? "new") : null;
  const [filledFor, setFilledFor] = useState<string | null>(null);
  if (openFor !== filledFor) {
    setFilledFor(openFor);
    if (openFor !== null) {
      setName(series?.name ?? "");
      setTotalCount(series?.totalCount?.toString() ?? "");
      setDesignerId(series?.designerId ?? null);
      setNotes(series?.notes ?? "");
      setNameError(null);
      setTotalCountError(null);
      setDesignerDialogOpen(false);
      setDesignerDialogName("");
    }
  }

  async function handleAddDesigner(designerName: string, website: string) {
    const result = await createDesigner({ name: designerName, website });
    if (!result.success) throw new Error(result.error);
    setAddedDesigners((prev) => [...prev, result.designer]);
    setDesignerId(result.designer.id);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError("Series name is required");
      return;
    }
    setNameError(null);

    const parsedTotalCount = totalCount.trim() ? parseInt(totalCount.trim(), 10) : null;
    const tooBig = tooBigToSave("Total count", parsedTotalCount ?? 0);
    setTotalCountError(tooBig);
    if (tooBig) return;

    const formData = {
      name: trimmedName,
      totalCount:
        parsedTotalCount !== null && !isNaN(parsedTotalCount) && parsedTotalCount > 0
          ? parsedTotalCount
          : null,
      designerId,
      notes,
    };

    const failure = `Couldn't ${series ? "update" : "create"} series. Please try again.`;

    startTransition(async () => {
      try {
        const result = series
          ? await updateSeries(series.id, formData)
          : await createSeries(formData);

        if (result.success) {
          toast.success(series ? "Series updated" : "Series created");
          router.refresh();
          onOpenChange(false);
        } else {
          if (result.error?.includes("already exists")) {
            setNameError(result.error);
          } else {
            toast.error(failure);
          }
        }
      } catch (error) {
        console.error("SeriesFormModal save failed:", error);
        toast.error(failure);
      }
    });
  }

  const submitLabel = series ? "Save Changes" : "Create Series";
  const pendingLabel = series ? "Saving..." : "Creating...";

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isPending) onOpenChange(isOpen);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">
            {series ? "Edit Series" : "Add Series"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Name" htmlFor="series-name" required error={nameError ?? undefined}>
            <Input
              id="series-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mini Bottles"
              maxLength={MAX_SERIES_NAME_LENGTH}
              autoFocus
            />
          </FormField>

          <FormField label="Designer" htmlFor="series-designer">
            <SearchableSelect
              options={designerOptions}
              value={designerId}
              onChange={setDesignerId}
              onAddNew={(searchTerm) => {
                setDesignerDialogName(searchTerm);
                setDesignerDialogOpen(true);
              }}
              placeholder="Select designer..."
            />
            <InlineDesignerDialog
              open={designerDialogOpen}
              onOpenChange={setDesignerDialogOpen}
              initialName={designerDialogName}
              onSubmit={handleAddDesigner}
            />
          </FormField>

          <FormField
            label="Total Count"
            htmlFor="series-total-count"
            error={totalCountError ?? undefined}
          >
            <Input
              id="series-total-count"
              type="number"
              min={1}
              value={totalCount}
              onChange={(e) => setTotalCount(e.target.value)}
              placeholder="Total charts in series"
              aria-describedby={totalCountError ? "series-total-count-error" : undefined}
            />
          </FormField>

          <FormField label="Notes" htmlFor="series-notes">
            <Textarea
              id="series-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes about this series"
              maxLength={5000}
              rows={3}
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Never mind
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? pendingLabel : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
