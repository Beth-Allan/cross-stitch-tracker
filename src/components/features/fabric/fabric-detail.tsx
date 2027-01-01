"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Link2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FabricDeleteDialog } from "./fabric-delete-dialog";
import { FabricFormModal } from "./fabric-form-modal";
import { FabricSizeCalculator } from "./fabric-size-calculator";
import { SizesToScale } from "./sizes-to-scale";
import { deleteFabric } from "@/lib/actions/fabric-actions";
import { sharedByAll, sharedProjectsPath } from "@/lib/utils/shared-projects";
import type { FabricWithProjects, FabricBrandWithCounts } from "@/types/fabric";

const PROJECT_LINK = "text-primary hover:text-primary/80 font-medium transition-colors";

interface FabricDetailProps {
  fabric: FabricWithProjects;
  fabricBrands: FabricBrandWithCounts[];
  projects: Array<{ id: string; chartName: string }>;
}

export function FabricDetail({ fabric, fabricBrands, projects }: FabricDetailProps) {
  const router = useRouter();
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const { linkedProjects } = fabric;
  // One design's fit is judged; with more on the piece, whether they fit is hers to judge
  const onlyProject = linkedProjects.length === 1 ? linkedProjects[0] : null;
  const shared = linkedProjects.length > 1 ? sharedByAll(linkedProjects) : null;
  const hasDimensions = fabric.shortestEdgeInches > 0 && fabric.longestEdgeInches > 0;

  async function handleDelete() {
    try {
      const result = await deleteFabric(fabric.id);
      if (result.success) {
        toast.success("Fabric deleted");
        router.push("/fabric");
        router.refresh();
      } else {
        toast.error(result.error ?? "Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("Delete fabric failed:", error);
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <div className="space-y-6">
      <nav className="text-muted-foreground flex items-center gap-1 text-sm">
        <Link href="/fabric" className="hover:text-foreground transition-colors">
          Fabric
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium">{fabric.name}</span>
      </nav>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold">{fabric.name}</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {fabric.brand.name} &middot; {fabric.count}ct {fabric.type}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 md:min-h-0"
            onClick={() => setEditModalOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" data-icon="inline-start" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            className="text-destructive hover:text-destructive min-h-11 md:min-h-0"
          >
            <Trash2 className="h-3.5 w-3.5" data-icon="inline-start" />
            Delete
          </Button>
        </div>
      </div>

      <div className="border-border bg-card rounded-xl border p-6">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
          <MetadataField label="Brand">{fabric.brand.name}</MetadataField>
          <MetadataField label="Count">{fabric.count}ct</MetadataField>
          <MetadataField label="Type">{fabric.type}</MetadataField>
          <MetadataField label="Colour Family">{fabric.colorFamily}</MetadataField>
          <MetadataField label="Colour Type">{fabric.colorType}</MetadataField>
          <MetadataField label="Dimensions">
            {hasDimensions ? (
              <span>
                {fabric.shortestEdgeInches}&quot; x {fabric.longestEdgeInches}&quot;
              </span>
            ) : (
              <span className="text-muted-foreground italic">Not measured</span>
            )}
          </MetadataField>
          <MetadataField label="Need to Buy">
            {fabric.needToBuy ? (
              <Badge className="border-warning-border bg-warning-muted text-warning-muted-foreground">
                Yes
              </Badge>
            ) : (
              <Badge className="border-success-border bg-success-muted text-success-muted-foreground">
                No
              </Badge>
            )}
          </MetadataField>
          <MetadataField label="Linked Projects" className="col-span-2">
            <p className="wrap-anywhere">
              {linkedProjects.length === 0 && (
                <span className="text-muted-foreground">Unassigned</span>
              )}
              {linkedProjects.map(({ id, chart }, index) => (
                <Fragment key={id}>
                  {index > 0 && ", "}
                  <Link href={`/charts/${chart.id}`} className={PROJECT_LINK}>
                    {chart.name}
                  </Link>
                </Fragment>
              ))}
            </p>
            {shared && (
              <p className="text-muted-foreground mt-1 text-xs wrap-anywhere">
                <Link2 aria-hidden="true" className="mr-1 inline size-3 align-[-0.125em]" />
                Shared projects:{" "}
                <Link href={sharedProjectsPath(shared.id)} className={PROJECT_LINK}>
                  {shared.name}
                </Link>
              </p>
            )}
          </MetadataField>
        </div>

        {onlyProject && (
          <FabricSizeCalculator
            fabric={{
              count: fabric.count,
              shortestEdgeInches: fabric.shortestEdgeInches,
              longestEdgeInches: fabric.longestEdgeInches,
            }}
            project={{
              stitchesWide: onlyProject.chart.stitchesWide,
              stitchesHigh: onlyProject.chart.stitchesHigh,
              // Prisma types overCount as Int; the write boundary constrains it to 1 | 2.
              overCount: onlyProject.overCount as 1 | 2,
            }}
          />
        )}
        {linkedProjects.length > 1 && (
          <SizesToScale
            fabric={fabric}
            designs={linkedProjects.map(({ id, overCount, chart }) => ({
              id,
              overCount,
              name: chart.name,
              stitchesWide: chart.stitchesWide,
              stitchesHigh: chart.stitchesHigh,
            }))}
          />
        )}
      </div>

      <FabricFormModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        fabric={fabric}
        fabricBrands={fabricBrands}
        projects={projects}
      />

      <FabricDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        fabric={fabric}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function MetadataField({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        {label}
      </p>
      <div className="text-foreground mt-1 text-sm">{children}</div>
    </div>
  );
}
