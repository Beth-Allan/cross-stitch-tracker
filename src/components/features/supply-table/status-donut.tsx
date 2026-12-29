import { isStillToBuy } from "@/lib/utils/kitting";

const CIRCUMFERENCE = 2 * Math.PI * 6; // 37.699...

export function haveOfNeed(row: {
  have: number;
  need: number | null;
  soFar?: string | null;
}): string {
  if (row.need === null) return `${row.have} of Unknown`;
  return `${row.have} of ${row.need}${row.soFar ? " so far" : ""}`;
}

/**
 * 16x16 SVG donut ring showing the have/need ratio for a supply row.
 *
 * Three visual states:
 * - Empty (have=0): background ring only
 * - Partial (0 < have < need): background + warning-colored arc
 * - Complete (have >= need): background + primary-colored full ring
 *
 * An unknown need (null) is never complete, nor one that is only so far: more is still to buy.
 *
 * Server-compatible: no "use client" needed (pure SVG, no hooks).
 */
export function StatusDonut({
  have,
  need,
  soFar = null,
}: {
  have: number;
  need: number | null;
  soFar?: string | null;
}) {
  const ratio = need !== null && need > 0 ? Math.min(have / need, 1) : 0;
  const isComplete =
    need !== 0 && !isStillToBuy({ quantityRequired: need, quantityAcquired: have, soFar });
  const isEmpty = have === 0;

  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="false" className="shrink-0">
      <title>{haveOfNeed({ have, need, soFar })}</title>
      <circle cx="8" cy="8" r="6" fill="none" className="stroke-muted" strokeWidth="2" />
      {!isEmpty && (
        <circle
          cx="8"
          cy="8"
          r="6"
          fill="none"
          className={isComplete ? "stroke-primary" : "stroke-warning"}
          strokeWidth="2"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={isComplete ? 0 : CIRCUMFERENCE * (1 - ratio)}
          transform="rotate(-90 8 8)"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
