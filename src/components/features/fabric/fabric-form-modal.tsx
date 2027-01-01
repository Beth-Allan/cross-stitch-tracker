"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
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
import { FormField } from "@/components/features/charts/form-primitives/form-field";
import { SearchableSelect } from "@/components/features/charts/form-primitives/searchable-select";
import { InlineBrandDialog } from "@/components/features/shared/inline-brand-dialog";
import { createFabric, updateFabric, createFabricBrand } from "@/lib/actions/fabric-actions";
import { optionFrom } from "@/lib/utils/select-option";
import { nameList, sharedByAll, sharedProjectsPath } from "@/lib/utils/shared-projects";
import {
  FABRIC_COUNTS,
  FABRIC_TYPES,
  FABRIC_COLOR_FAMILIES,
  FABRIC_COLOR_TYPES,
} from "@/types/fabric";
import type { Fabric, FabricBrandWithCounts, LinkedProject } from "@/types/fabric";

/**
 * A stored value the app's own lists do not contain, as an extra option.
 *
 * `Fabric.type`, `colorFamily` and `colorType` are plain `String` columns, so a row
 * written by a seed, Prisma Studio or SQL can hold anything. Rendering it keeps the
 * dropdown honest about what the row says; `handleSubmit` then refuses to save until
 * a real option is chosen, rather than quietly substituting a default.
 */
function UnlistedOption({ options, value }: { options: readonly string[]; value: string }) {
  if (optionFrom(options, value)) return null;
  return <option value={value}>{value} (not recognised)</option>;
}

/** The projects on a piece with several: named, and changed elsewhere. */
function ProjectsOnPiece({ projects }: { projects: LinkedProject[] }) {
  const shared = sharedByAll(projects);

  return (
    <div role="group" aria-labelledby="fabric-linked-projects">
      <p
        id="fabric-linked-projects"
        className="text-muted-foreground text-xs leading-none font-medium tracking-wider uppercase"
      >
        Linked Projects
      </p>
      <div className="bg-muted/50 border-border mt-1.5 rounded-lg border px-3 py-2 text-sm wrap-anywhere">
        <p className="text-foreground">{nameList(projects.map(({ chart }) => chart.name))}</p>
        <p className="text-muted-foreground mt-0.5 text-xs">
          {shared ? (
            <>
              Shared projects. To change which are on this piece, open{" "}
              <Link
                href={sharedProjectsPath(shared.id)}
                className="text-primary font-medium hover:underline"
              >
                {shared.name}
              </Link>
              .
            </>
          ) : (
            "They don't all share supplies now. To take one off this piece, change the fabric on its Supplies tab."
          )}
        </p>
      </div>
    </div>
  );
}

interface FabricFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fabric: Fabric | null;
  fabricBrands: FabricBrandWithCounts[];
  /** The projects a piece can go on. Left out, the form does not ask. */
  projects?: Array<{ id: string; chartName: string }>;
  /** Runs once a new piece is saved, with its id */
  onAdded?: (fabricId: string) => void;
}

export function FabricFormModal({
  open,
  onOpenChange,
  fabric,
  fabricBrands,
  projects,
  onAdded,
}: FabricFormModalProps) {
  const router = useRouter();
  const isEditing = !!fabric;
  const isOnSeveral = fabric !== null && fabric.linkedProjects.length > 1;
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [brandId, setBrandId] = useState("");
  const [count, setCount] = useState<number>(14);
  const [type, setType] = useState<string>("Aida");
  const [colorFamily, setColorFamily] = useState<string>("White");
  const [colorType, setColorType] = useState<string>("White");
  const [shortestEdgeInches, setShortestEdgeInches] = useState("");
  const [longestEdgeInches, setLongestEdgeInches] = useState("");
  const [linkedProjectId, setLinkedProjectId] = useState<string | null>(null);
  const [needToBuy, setNeedToBuy] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Brand state
  const [localBrands, setLocalBrands] = useState(fabricBrands);
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);
  const [brandDialogName, setBrandDialogName] = useState("");

  // Sync localBrands when fabricBrands prop changes (modal open/close)
  useEffect(() => {
    setLocalBrands(fabricBrands);
  }, [fabricBrands]);

  async function handleAddBrand(name: string, website: string) {
    const result = await createFabricBrand({ name, website });
    if (result.success && result.brand) {
      const newBrand: FabricBrandWithCounts = {
        ...result.brand,
        _count: { fabrics: 0 },
      };
      setLocalBrands((prev) => [...prev, newBrand]);
      setBrandId(result.brand.id);
      toast.success(`Brand "${result.brand.name}" created`);
    } else {
      throw new Error(result.error ?? "Failed to create brand");
    }
  }

  // Filled when the form opens, or its fabric is another one, a newer save of the same one, or now
  // on another project, which is saved on the project and leaves the fabric's own date alone. A
  // refreshed brand list alone never refills it: adding a brand from inside the form refreshes
  // that, and would wipe what Beth has typed
  const fabricVersion = fabric
    ? [fabric.id, fabric.updatedAt.getTime(), ...fabric.linkedProjects.map(({ id }) => id)].join()
    : "new";
  const openFor = open ? fabricVersion : null;
  const [filledFor, setFilledFor] = useState<string | null>(null);
  if (openFor !== filledFor) {
    setFilledFor(openFor);
    if (openFor !== null) {
      if (fabric) {
        setName(fabric.name);
        setBrandId(fabric.brandId);
        setCount(fabric.count);
        setType(fabric.type);
        setColorFamily(fabric.colorFamily);
        setColorType(fabric.colorType);
        setShortestEdgeInches(
          fabric.shortestEdgeInches > 0 ? String(fabric.shortestEdgeInches) : "",
        );
        setLongestEdgeInches(fabric.longestEdgeInches > 0 ? String(fabric.longestEdgeInches) : "");
        setLinkedProjectId(fabric.linkedProjects[0]?.id ?? null);
        setNeedToBuy(fabric.needToBuy);
      } else {
        setName("");
        setBrandId(fabricBrands[0]?.id ?? "");
        setCount(14);
        setType("Aida");
        setColorFamily("White");
        setColorType("White");
        setShortestEdgeInches("");
        setLongestEdgeInches("");
        setLinkedProjectId(null);
        setNeedToBuy(false);
      }
      setNameError(null);
      setGeneralError(null);
      setBrandDialogOpen(false);
      setBrandDialogName("");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError("Fabric name is required");
      return;
    }
    setNameError(null);
    setGeneralError(null);

    const narrowedType = optionFrom(FABRIC_TYPES, type);
    const narrowedColorFamily = optionFrom(FABRIC_COLOR_FAMILIES, colorFamily);
    const narrowedColorType = optionFrom(FABRIC_COLOR_TYPES, colorType);
    if (!narrowedType || !narrowedColorFamily || !narrowedColorType) {
      // These three columns are plain strings in the database, so a row written
      // outside the app can hold a value no dropdown offers. Say so rather than
      // substituting a default, which would rewrite the row on save.
      setGeneralError(
        "This fabric has a type or colour this app does not recognise. Pick one from the lists to save it.",
      );
      return;
    }

    const formData = {
      name: trimmedName,
      brandId,
      count,
      type: narrowedType,
      colorFamily: narrowedColorFamily,
      colorType: narrowedColorType,
      shortestEdgeInches: shortestEdgeInches ? Number(shortestEdgeInches) : 0,
      longestEdgeInches: longestEdgeInches ? Number(longestEdgeInches) : 0,
      // Left out, the piece keeps every project on it
      linkedProjectId: isOnSeveral ? undefined : linkedProjectId,
      needToBuy,
    };

    startTransition(async () => {
      try {
        const result = isEditing
          ? await updateFabric(fabric.id, formData)
          : await createFabric(formData);

        if (result.success) {
          toast.success(isEditing ? "Fabric updated" : "Fabric added");
          router.refresh();
          if (!isEditing) onAdded?.(result.fabric.id);
          onOpenChange(false);
        } else {
          if (result.error?.includes("already has fabric linked")) {
            setGeneralError(result.error);
          } else if (result.error?.includes("already exists")) {
            setNameError(result.error);
          } else {
            toast.error(result.error ?? "Something went wrong. Please try again.");
          }
        }
      } catch (error) {
        console.error("Save fabric failed:", error);
        toast.error("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">
            {isEditing ? "Edit Fabric" : "Add Fabric"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {generalError && (
            <p role="alert" className="text-destructive text-sm">
              {generalError}
            </p>
          )}

          <FormField label="Name" htmlFor="fabric-name" required error={nameError ?? undefined}>
            <Input
              id="fabric-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Driftwood Princess"
              autoFocus
            />
          </FormField>

          <FormField label="Brand" htmlFor="fabric-brand" required>
            <SearchableSelect
              options={localBrands.map((b) => ({ value: b.id, label: b.name }))}
              value={brandId || null}
              onChange={(val) => setBrandId(val ?? "")}
              placeholder="Select brand..."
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

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Count" htmlFor="fabric-count" required>
              <select
                id="fabric-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex h-8 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-3"
              >
                {FABRIC_COUNTS.map((c) => (
                  <option key={c} value={c}>
                    {c}ct
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Type" htmlFor="fabric-type" required>
              <select
                id="fabric-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex h-8 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-3"
              >
                <UnlistedOption options={FABRIC_TYPES} value={type} />
                {FABRIC_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Colour Family" htmlFor="fabric-color-family">
              <select
                id="fabric-color-family"
                value={colorFamily}
                onChange={(e) => setColorFamily(e.target.value)}
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex h-8 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-3"
              >
                <UnlistedOption options={FABRIC_COLOR_FAMILIES} value={colorFamily} />
                {FABRIC_COLOR_FAMILIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Colour Type" htmlFor="fabric-color-type">
              <select
                id="fabric-color-type"
                value={colorType}
                onChange={(e) => setColorType(e.target.value)}
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex h-8 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-3"
              >
                <UnlistedOption options={FABRIC_COLOR_TYPES} value={colorType} />
                {FABRIC_COLOR_TYPES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Shortest Edge (inches)" htmlFor="fabric-shortest-edge">
              <Input
                id="fabric-shortest-edge"
                type="number"
                value={shortestEdgeInches}
                onChange={(e) => setShortestEdgeInches(e.target.value)}
                placeholder="e.g. 18"
                min={0}
                step={0.5}
              />
            </FormField>

            <FormField label="Longest Edge (inches)" htmlFor="fabric-longest-edge">
              <Input
                id="fabric-longest-edge"
                type="number"
                value={longestEdgeInches}
                onChange={(e) => setLongestEdgeInches(e.target.value)}
                placeholder="e.g. 24"
                min={0}
                step={0.5}
              />
            </FormField>
          </div>

          {isOnSeveral ? (
            <ProjectsOnPiece projects={fabric.linkedProjects} />
          ) : projects ? (
            <FormField label="Linked Project" htmlFor="fabric-linked-project">
              <select
                id="fabric-linked-project"
                value={linkedProjectId ?? ""}
                onChange={(e) => setLinkedProjectId(e.target.value || null)}
                className="border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex h-8 w-full rounded-lg border px-3 text-sm transition-colors outline-none focus-visible:ring-3"
              >
                <option value="">Unassigned</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.chartName}
                  </option>
                ))}
              </select>
            </FormField>
          ) : null}

          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={needToBuy}
              onChange={(e) => setNeedToBuy(e.target.checked)}
              className="text-primary focus:ring-primary h-4 w-4 rounded border-2"
            />
            <span className="text-sm">Need to buy this fabric</span>
          </label>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? isEditing
                  ? "Saving..."
                  : "Adding..."
                : isEditing
                  ? "Save Changes"
                  : "Add Fabric"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
