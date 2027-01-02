"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  AlertTriangle,
  Package,
  ChevronDown,
  ChevronRight,
  Info,
  Link2,
} from "lucide-react";
import { toast } from "sonner";
import type { FabricRequirementCandidate, FabricRequirementRow } from "@/types/session";
import { FABRIC_COUNTS, type FabricCount } from "@/types/fabric";
import { assignFabricToProject } from "@/lib/actions/pattern-dive-actions";
import { pieceSpec } from "@/lib/utils/shared-fabric";
import { nameList } from "@/lib/utils/shared-projects";
import { formatSize, stitchedSize } from "@/lib/utils/stitched-size";
import type { SharedPiece } from "@/types/shared-projects";
import {
  FABRIC_MARGIN_INCHES,
  calculateEffectiveCount,
  calculateRequiredFabricEdge,
  calculateRequiredFabricSize,
  doesFabricFit,
  formatRequiredInches,
} from "@/lib/utils/fabric-calculator";

// The closed row's quick look: the three counts Beth chose for each over-count (her ruling,
// 2026-10-24), sized at the project's own over-count so they agree with the fit badge.
const ROW_SUMMARY_COUNTS = {
  1: [14, 18, 25],
  2: [28, 32, 36],
} as const satisfies Record<1 | 2, readonly FabricCount[]>;

function fabricFits(row: FabricRequirementRow): boolean {
  if (!row.assignedFabric || row.requiredWidth === null || row.requiredHeight === null) {
    return false;
  }
  return doesFabricFit(row.assignedFabric, {
    requiredWidthInches: row.requiredWidth,
    requiredHeightInches: row.requiredHeight,
  });
}

function hasFabric(row: FabricRequirementRow): boolean {
  return row.isFormalKit || row.assignedFabric !== null;
}

function CandidateDetails({
  fabric,
  children,
}: {
  fabric: FabricRequirementCandidate;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-foreground truncate text-sm font-medium">{fabric.name}</p>
      <p className="text-muted-foreground text-xs">
        {fabric.brandName} &middot; {fabric.count}ct &middot; {fabric.shortestEdgeInches}&quot; x{" "}
        {fabric.longestEdgeInches}&quot;
      </p>
      {children}
    </div>
  );
}

function AssignButton({
  fabricName,
  disabled,
  onClick,
}: {
  fabricName: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Assign ${fabricName}`}
      disabled={disabled}
      onClick={onClick}
      className="shrink-0 cursor-pointer rounded-full border border-emerald-300 px-3 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
    >
      Assign
    </button>
  );
}

/** The pieces this project's shared projects are on. Whether it fits on one with them is hers to judge. */
function SharedPieceOffer({
  row,
  isPending,
  onAssign,
}: {
  row: FabricRequirementRow;
  isPending: boolean;
  onAssign: (fabricId: string) => void;
}) {
  const pieces = row.sharedPieces;
  const isOnlyOne = pieces.length === 1;

  return (
    <div className="mb-4">
      <h4 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
        {isOnlyOne
          ? "The piece its shared projects are on"
          : "The pieces its shared projects are on"}
      </h4>
      <div className="flex flex-col gap-2">
        {pieces.map((piece) => (
          <div
            key={piece.id}
            className="border-border bg-muted/30 flex items-center gap-3 rounded-lg border p-3"
          >
            <Link2 aria-hidden="true" className="text-muted-foreground h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1 wrap-anywhere">
              <p className="text-foreground text-sm font-medium">{piece.name}</p>
              <p className="text-muted-foreground text-xs">
                {`${piece.brand} · ${pieceSpec(piece)} · with ${nameList(piece.projects.map(({ name }) => name))}`}
              </p>
            </div>
            <AssignButton
              fabricName={piece.name}
              disabled={isPending}
              onClick={() => onAssign(piece.id)}
            />
          </div>
        ))}
      </div>
      <p className="text-muted-foreground mt-2 text-xs wrap-anywhere">
        {`${row.chartName} would be ${sizesOn(row, pieces)}, with no margin added. The app doesn't check a shared piece for fit.`}
      </p>
    </div>
  );
}

/** The design's stitched size on each piece: `4.4" x 3.6" on it`, each piece named when there are several. */
function sizesOn(row: FabricRequirementRow, pieces: SharedPiece[]): string {
  return nameList(
    pieces.flatMap((piece) => {
      const size = stitchedSize(row, piece.count);
      return size ? [`${formatSize(size)} on ${pieces.length === 1 ? "it" : piece.name}`] : [];
    }),
  );
}

function StatusIcon({ row }: { row: FabricRequirementRow }) {
  if (row.assignedFabric && !row.isOnSharedPiece && !fabricFits(row)) {
    return (
      <AlertTriangle
        data-testid={`status-icon-${row.chartId}`}
        className="h-5 w-5 shrink-0 text-amber-500"
        strokeWidth={2}
      />
    );
  }
  if (hasFabric(row)) {
    return (
      <Check
        data-testid={`status-icon-${row.chartId}`}
        className="h-5 w-5 shrink-0 text-emerald-500"
        strokeWidth={2}
      />
    );
  }
  return (
    <Package
      data-testid={`status-icon-${row.chartId}`}
      className="h-5 w-5 shrink-0 text-stone-400"
      strokeWidth={1.5}
    />
  );
}

function SizeReferenceTable({
  stitchesWide,
  stitchesHigh,
  overCount,
}: {
  stitchesWide: number;
  stitchesHigh: number;
  overCount: 1 | 2;
}) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[500px] text-sm">
        <thead>
          <tr className="border-border border-b">
            <th className="text-muted-foreground pb-2 text-left text-xs font-semibold tracking-wider uppercase">
              Count
            </th>
            <th className="text-muted-foreground pb-2 text-right text-xs font-semibold tracking-wider uppercase">
              Design Size
            </th>
            <th className="text-muted-foreground pb-2 text-right text-xs font-semibold tracking-wider uppercase">
              With Margins
            </th>
          </tr>
        </thead>
        <tbody>
          {FABRIC_COUNTS.map((ct) => {
            const effectiveCount = calculateEffectiveCount(ct, overCount);
            const designW = stitchesWide / effectiveCount;
            const designH = stitchesHigh / effectiveCount;
            const totalW = calculateRequiredFabricEdge(stitchesWide, ct, overCount);
            const totalH = calculateRequiredFabricEdge(stitchesHigh, ct, overCount);
            return (
              <tr key={ct} className="border-border/30 border-b last:border-0">
                <td className="text-foreground py-2 font-medium">
                  {ct} count
                  {overCount === 2 && (
                    <span className="text-muted-foreground ml-2 text-xs font-normal">
                      works like {effectiveCount}
                    </span>
                  )}
                </td>
                <td className="text-muted-foreground py-2 text-right tabular-nums">
                  {formatRequiredInches(designW)}&quot; x {formatRequiredInches(designH)}&quot;
                </td>
                <td className="py-2 text-right font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                  {formatRequiredInches(totalW)}&quot; x {formatRequiredInches(totalH)}&quot;
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

type FabricFilter = "needs" | "all";

interface FabricRequirementsTabProps {
  rows: FabricRequirementRow[];
  imageUrls: Record<string, string>;
}

export function FabricRequirementsTab({ rows, imageUrls }: FabricRequirementsTabProps) {
  const [filter, setFilter] = useState<FabricFilter>("needs");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showSizeRef, setShowSizeRef] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();

  const filtered = filter === "needs" ? rows.filter((r) => !hasFabric(r)) : rows;

  function toggleSizeRef(chartId: string) {
    setShowSizeRef((prev) => {
      const next = new Set(prev);
      if (next.has(chartId)) {
        next.delete(chartId);
      } else {
        next.add(chartId);
      }
      return next;
    });
  }

  function handleAssign(fabricId: string, projectId: string) {
    startTransition(async () => {
      try {
        const result = await assignFabricToProject(fabricId, projectId);
        // A success needs no mark of its own: the action refreshes this list, which shows the
        // project with its fabric and stops offering the piece
        if (!result.success) toast.error(result.error);
      } catch (error) {
        console.error("Assign fabric to project failed:", error);
        toast.error("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          strokeWidth={2}
        />
        <div>
          <p className="text-sm text-emerald-800 dark:text-emerald-200">
            All sizes include <strong>{FABRIC_MARGIN_INCHES / 2}&quot; margins</strong> on each side
            for framing allowance.
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            Formula: (stitch count / fabric count) + {FABRIC_MARGIN_INCHES}&quot; per dimension,
            halving the fabric count for an over-2 project.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(["needs", "all"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                filter === f
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {f === "needs" ? "Needs Fabric" : "All Projects"}
            </button>
          ))}
        </div>
        <p className="text-muted-foreground text-sm">
          {filtered.length} project{filtered.length !== 1 ? "s" : ""}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="text-muted-foreground py-12 text-center text-sm">
          All projects have fabric assigned. Nice work!
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((row) => {
            const isExpanded = expandedId === row.chartId;
            const sizeRefOpen = showSizeRef.has(row.chartId);
            const kitFabricOnly = row.isFormalKit && !row.assignedFabric;

            return (
              <div
                key={row.chartId}
                className="border-border bg-card overflow-hidden rounded-xl border"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : row.chartId)}
                  className="hover:bg-muted/50 flex w-full cursor-pointer items-center gap-4 p-4 transition-colors"
                >
                  {(() => {
                    const thumbnailUrl = row.coverThumbnailUrl
                      ? imageUrls[row.coverThumbnailUrl]
                      : undefined;
                    return thumbnailUrl ? (
                      <img
                        src={thumbnailUrl}
                        alt={row.chartName}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <StatusIcon row={row} />
                    );
                  })()}

                  <div className="min-w-0 flex-1 text-left">
                    <p className="font-heading text-foreground truncate text-sm font-semibold">
                      {row.chartName}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {row.stitchesWide} x {row.stitchesHigh} stitches
                      {row.overCount === 2 && <span> &middot; stitched over 2</span>}
                    </p>
                  </div>

                  <div className="hidden shrink-0 gap-4 md:flex">
                    {ROW_SUMMARY_COUNTS[row.overCount].map((ct) => {
                      const { requiredWidthInches: w, requiredHeightInches: h } =
                        calculateRequiredFabricSize(
                          row.stitchesWide,
                          row.stitchesHigh,
                          ct,
                          row.overCount,
                        );
                      return (
                        <div key={ct} className="min-w-[70px] text-center">
                          <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                            {ct}ct
                          </span>
                          <p className="text-foreground text-xs tabular-nums">
                            {formatRequiredInches(w)}&quot; x {formatRequiredInches(h)}&quot;
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden shrink-0 sm:block">
                    {row.isOnSharedPiece ? (
                      <span className="bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs">
                        <Link2 aria-hidden="true" className="size-3" />
                        Shared piece
                      </span>
                    ) : row.assignedFabric ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          fabricFits(row)
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        }`}
                      >
                        {fabricFits(row) ? "Fabric fits" : "Fabric too small"}
                      </span>
                    ) : kitFabricOnly ? (
                      <span className="bg-success-muted text-success-muted-foreground rounded-full px-2 py-0.5 text-xs">
                        Fabric in the kit
                      </span>
                    ) : (
                      <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs">
                        Needs fabric
                      </span>
                    )}
                  </div>

                  <ChevronDown
                    className={`text-muted-foreground h-4 w-4 shrink-0 transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.5}
                  />
                </button>

                {isExpanded && (
                  <div className="border-border border-t p-5">
                    {kitFabricOnly && (
                      <div className="bg-muted text-muted-foreground mb-4 flex items-center gap-2 rounded-lg p-3 text-sm">
                        <Package className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>This project&apos;s fabric came in its kit.</span>
                      </div>
                    )}

                    {row.sharedPieces.length > 0 && (
                      <SharedPieceOffer
                        row={row}
                        isPending={isPending}
                        onAssign={(fabricId) => handleAssign(fabricId, row.projectId)}
                      />
                    )}

                    {row.matchingFabrics.length > 0 ? (
                      <div>
                        <h4 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                          Fabrics That Fit
                        </h4>
                        <div className="flex flex-col gap-2">
                          {row.matchingFabrics.map((fabric) => (
                            <div
                              key={fabric.id}
                              className="border-border bg-muted/30 flex items-center gap-3 rounded-lg border p-3"
                            >
                              <Check
                                className="h-4 w-4 shrink-0 text-emerald-500"
                                strokeWidth={2}
                              />

                              <CandidateDetails fabric={fabric} />

                              <AssignButton
                                fabricName={fabric.name}
                                disabled={isPending}
                                onClick={() => handleAssign(fabric.id, row.projectId)}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : kitFabricOnly ? null : (
                      <div className="bg-muted text-muted-foreground flex items-center gap-2 rounded-lg p-3 text-sm">
                        <Package className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>
                          {row.overOneOnlyFabrics.length > 0
                            ? "No fabrics in your stash fit this project as you are stitching it. See below for what would fit over 1, or check the size reference to know what to buy."
                            : "No fabrics in your stash fit this project. Check the size reference below to know what to buy."}
                        </span>
                      </div>
                    )}

                    {row.overOneOnlyFabrics.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                          Fits Only If You Stitch Over 1
                        </h4>
                        <div className="flex flex-col gap-2">
                          {row.overOneOnlyFabrics.map((fabric) => (
                            <div
                              key={fabric.id}
                              className="border-border bg-muted/30 flex items-start gap-3 rounded-lg border p-3"
                            >
                              <AlertTriangle
                                className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                                strokeWidth={2}
                              />
                              <CandidateDetails fabric={fabric}>
                                <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                                  Fits if you stitch it over 1 &mdash; too small at over 2.
                                </p>
                              </CandidateDetails>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {row.unmeasuredCandidateCount > 0 && (
                      <p className="text-muted-foreground mt-3 text-xs">
                        {row.unmeasuredCandidateCount === 1
                          ? "1 piece in your stash has no size recorded, so it could not be checked. Add its measurements to see whether it fits."
                          : `${row.unmeasuredCandidateCount} pieces in your stash have no size recorded, so they could not be checked. Add their measurements to see whether they fit.`}
                      </p>
                    )}

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSizeRef(row.chartId);
                        }}
                        className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2 text-xs transition-colors"
                      >
                        <ChevronRight
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            sizeRefOpen ? "rotate-90" : ""
                          }`}
                          strokeWidth={1.5}
                        />
                        <span className="font-semibold tracking-wider uppercase">
                          Size Reference — All Counts
                        </span>
                      </button>

                      {sizeRefOpen && (
                        <SizeReferenceTable
                          stitchesWide={row.stitchesWide}
                          stitchesHigh={row.stitchesHigh}
                          overCount={row.overCount}
                        />
                      )}
                    </div>

                    <Link
                      href={`/charts/${row.chartId}`}
                      className="mt-4 inline-block text-sm text-emerald-700 underline decoration-emerald-300 underline-offset-2 transition-colors hover:text-emerald-800 dark:text-emerald-400 dark:decoration-emerald-700 dark:hover:text-emerald-300"
                    >
                      View project details &rarr;
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
