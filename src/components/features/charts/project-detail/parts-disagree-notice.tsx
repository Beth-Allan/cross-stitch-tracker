"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { followPartsSum, keepOwnCount } from "@/lib/actions/part-actions";
import { formatNumber } from "@/lib/utils/format-number";
import type { CountDisagreement } from "@/lib/utils/size-category";
import { usePartWrite } from "./use-part-write";

interface PartsDisagreeNoticeProps {
  projectId: string;
  chartId: string;
  disagreement: CountDisagreement;
}

/** Either answer refreshes the page, and the notice goes because the two no longer disagree. */
const nothingToClose = () => {};

export function PartsDisagreeNotice({
  projectId,
  chartId,
  disagreement: { ownCount, partsSum, hasDimensions },
}: PartsDisagreeNoticeProps) {
  const { error, isPending, run } = usePartWrite();
  const own = formatNumber(ownCount);
  const sum = formatNumber(partsSum);

  return (
    <div className="bg-warning-muted border-warning-border mb-4 flex flex-wrap items-center gap-3 rounded-lg border p-3">
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-2.5">
        <TriangleAlert className="text-warning mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-foreground text-sm font-medium">The parts add up to {sum} stitches</p>
          <p className="text-muted-foreground text-sm">
            The project&apos;s own stitch count says {own}, so {own} is the one in use.
          </p>
          {!hasDimensions && (
            <p className="text-muted-foreground text-sm">
              To use {sum}, add the chart&apos;s width × height first.
            </p>
          )}
          {error && (
            <p role="alert" className="text-destructive mt-1 text-sm">
              {error}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          onClick={() => run(() => keepOwnCount(projectId, { ownCount, partsSum }), nothingToClose)}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Keep {own}
        </Button>
        {hasDimensions ? (
          <Button
            onClick={() =>
              run(() => followPartsSum(projectId, { ownCount, partsSum }), nothingToClose)
            }
            disabled={isPending}
            className="min-h-11 md:min-h-0"
          >
            Use {sum}
          </Button>
        ) : (
          <LinkButton href={`/charts/${chartId}/edit`} className="min-h-11 md:min-h-0">
            Add width × height
          </LinkButton>
        )}
      </div>
    </div>
  );
}
