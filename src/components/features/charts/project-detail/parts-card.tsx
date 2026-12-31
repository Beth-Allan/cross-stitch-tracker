"use client";

import { useState } from "react";
import { Check, Layers } from "lucide-react";
import { InfoCard } from "@/components/features/charts/info-card";
import { Button } from "@/components/ui/button";
import { useSteadyImageUrl } from "@/components/hooks/use-steady-image-url";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/utils/format-number";
import type { PartsOut } from "@/lib/utils/parts-out";
import { partsTally } from "@/lib/utils/parts-tally";
import { STATUS_CONFIG } from "@/lib/utils/status";
import type { PartData } from "@/types/chart";
import { partPercent } from "./part-size";

const FINISHED = STATUS_CONFIG.FINISHED;

/** A slip in "Parts expected" can ask for millions of squares, which would hang the page. */
const MAX_WAITING_SQUARES = 100;

interface PartsCardProps {
  /** In the parts' own order */
  parts: PartData[];
  partsExpected: number | null;
  /** Null where `partsOut` has nothing to say, and the card then leaves its line off */
  partsOut: PartsOut | null;
  /** Null when no session names an unfinished part */
  lastStitched: PartData | null;
  /** Addresses for the pictures, by storage key */
  imageUrls: Record<string, string>;
  /** Logged stitches given to no part, 0 where that is not known */
  noPartStitches: number;
  onSeeAll: () => void;
  onGiveToPart: () => void;
}

/** The reminder on the Overview: how many parts are finished, and how far along each one is. */
export function PartsCard({
  parts,
  partsExpected,
  partsOut,
  lastStitched,
  imageUrls,
  noPartStitches,
  onSeeAll,
  onGiveToPart,
}: PartsCardProps) {
  const { finished, all, toGo, toCome } = partsTally(parts, partsExpected);
  const waitingSquares = Math.min(toCome, MAX_WAITING_SQUARES);
  const lastPercent = lastStitched && partPercent(lastStitched);

  return (
    <InfoCard
      icon={Layers}
      title="Parts"
      action={
        <button
          type="button"
          onClick={onSeeAll}
          className="text-primary focus-visible:ring-ring -my-3 min-h-11 rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-2 md:-my-0.5 md:min-h-6"
        >
          See all parts
        </button>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-foreground text-sm">
            <span className="font-heading text-2xl font-semibold tabular-nums">{finished}</span> of{" "}
            {all} finished{" "}
            <span className="text-muted-foreground">
              · {toGo} to go{toCome > 0 && ` · ${toCome} not out yet`}
            </span>
          </p>
          {partsOut && <PartsOutLine {...partsOut} />}
        </div>
        {noPartStitches > 0 && <NoPartLine stitches={noPartStitches} onGive={onGiveToPart} />}
        <ol aria-label="Parts" className="flex flex-wrap gap-x-1.5 gap-y-3">
          {parts.map((part, index) => (
            <PartSquare
              key={part.id}
              part={part}
              number={index + 1}
              isLastStitched={part === lastStitched}
              pictureUrl={imageUrls[part.thumbnailKey ?? part.pictureKey ?? ""] ?? null}
            />
          ))}
          {Array.from({ length: waitingSquares }, (_, index) => parts.length + index + 1).map(
            (number) => (
              <Square
                key={number}
                label={`Part ${number}, not out yet`}
                percent={null}
                className="border-border text-muted-foreground border border-dashed font-normal"
              >
                {number}
              </Square>
            ),
          )}
          {toCome > waitingSquares && (
            <li className="text-muted-foreground flex h-9 items-center text-sm">
              +{formatNumber(toCome - waitingSquares)} more
            </li>
          )}
        </ol>
        {lastStitched && (
          <p className="text-muted-foreground text-sm">
            Last stitched: <span className="text-foreground font-medium">{lastStitched.name}</span>
            {lastPercent !== null && (
              <>
                {" · "}
                <span className="font-mono tabular-nums">{lastPercent}%</span>
              </>
            )}
          </p>
        )}
      </div>
    </InfoCard>
  );
}

function NoPartLine({ stitches, onGive }: { stitches: number; onGive: () => void }) {
  const isOne = stitches === 1;
  return (
    <div className="border-warning-border bg-warning-muted text-warning-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border p-3 text-sm">
      <p>
        <span className="font-mono font-semibold tabular-nums">{formatNumber(stitches)}</span>{" "}
        {isOne ? "stitch has" : "stitches have"} no part yet
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={onGive}
        className="text-foreground min-h-11 md:min-h-0"
      >
        Give {isOne ? "it" : "them"} to a part
      </Button>
    </div>
  );
}

function PartsOutLine({ caughtUp, count, percent, wholePercent }: PartsOut) {
  return (
    <p className="text-foreground text-sm">
      {caughtUp ? (
        <>
          <Check
            aria-hidden="true"
            className="text-primary mr-1 inline size-4 align-text-bottom"
            strokeWidth={2.5}
          />
          <span className="font-semibold">Caught up</span> · {count} of {count}{" "}
          {count === 1 ? "part" : "parts"} out
        </>
      ) : (
        <>
          <span className="font-semibold">{percent}%</span> of the parts out so far
        </>
      )}
      {wholePercent !== null && (
        <span className="text-muted-foreground"> · {wholePercent}% of the whole design</span>
      )}
    </p>
  );
}

function PartSquare({
  part,
  number,
  isLastStitched,
  pictureUrl,
}: {
  part: PartData;
  number: number;
  isLastStitched: boolean;
  pictureUrl: string | null;
}) {
  const percent = partPercent(part);

  if (part.finishedAt !== null) {
    return (
      <Square
        label={`${part.name}, finished`}
        percent={percent}
        className={cn(FINISHED.bgClass, FINISHED.textClass)}
      >
        <FinishedMark pictureUrl={pictureUrl} />
      </Square>
    );
  }
  return (
    <Square
      label={isLastStitched ? `${part.name}, last stitched` : part.name}
      percent={percent}
      className={
        isLastStitched ? "border-primary text-primary border-2" : "bg-muted text-muted-foreground"
      }
    >
      {number}
    </Square>
  );
}

/** Its picture with a small tick, or the tick alone where it has none that can be shown. */
function FinishedMark({ pictureUrl }: { pictureUrl: string | null }) {
  const steadyUrl = useSteadyImageUrl(pictureUrl);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!steadyUrl || steadyUrl === failedUrl) return <Check className="size-4" strokeWidth={2.5} />;
  return (
    <>
      <img
        src={steadyUrl}
        alt=""
        onError={() => setFailedUrl(steadyUrl)}
        className="size-full object-cover"
      />
      <span
        className={cn(
          "text-card absolute right-0 bottom-0 flex size-3.5 items-center justify-center rounded-tl-md",
          FINISHED.dotClass,
        )}
      >
        <Check className="size-2.5" strokeWidth={3} />
      </span>
    </>
  );
}

function Square({
  label,
  percent,
  className,
  children,
}: {
  label: string;
  /** Null leaves the space under the square empty */
  percent: number | null;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <li className="relative flex w-9 flex-col items-center gap-1">
      <span
        aria-hidden="true"
        title={label}
        className={cn(
          "relative flex size-9 items-center justify-center overflow-hidden rounded-lg font-mono text-xs font-bold",
          className,
        )}
      >
        {children}
      </span>
      <span className="sr-only">{label}</span>
      {percent !== null && (
        <span className="text-muted-foreground font-mono text-[10px] leading-none tabular-nums">
          {percent}%
        </span>
      )}
    </li>
  );
}
