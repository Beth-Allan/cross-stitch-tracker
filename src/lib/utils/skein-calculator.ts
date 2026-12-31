/**
 * Skein calculator for cross-stitch projects.
 *
 * Formula (CITED: mismatch.co.uk/cross.htm, thread-bare.com/tools — THR-006):
 *   stitches_per_skein = cuts * (usable inches per cut / (6/count)) * (working lengths per cut)
 *   where count = effectiveCount, the fabric's count as worked (FAB-004)
 *
 * A stitch takes ≈ 6/count inches of thread. Six-strand floss (THR-008, THR-009) yields
 * 6/strands working lengths per cut, so the 6s cancel:
 *   stitches_per_skein = usableInches * effectiveCount / strands
 * A line used whole (THR-010, THR-013) yields ONE working length per cut, so its strand term
 * is 6 — the same as floss stitched with all six strands, never the project's strand count:
 *   stitches_per_skein = usableInches * effectiveCount / 6
 *
 * Inverted: skeins = stitches * strandTerm / (effectiveCount * usableInches) * wasteFactor
 *
 * usableInches comes from the thread's own line: its skein length in whole cuts of the length
 * Beth cuts from it, each about 3 inches short after tie-off (THR-016) — an 8 m skein of DMC or
 * Anchor floss gives 13 24-inch cuts, 273 inches, and one of DMC Light Effects 20 15-inch cuts,
 * 240 inches (THR-021). These replace the cited source's 18-inch cut.
 * A line with no recorded length, strand structure or cut has no figure (THR-011, Q-009): the need
 * is unknown, never one worked out from a default.
 *
 * - effectiveCount comes from `calculateEffectiveCount` (over 2 for evenweave/linen)
 * - wasteFactor covers movement between areas and mistakes (user-configurable)
 */

import type { SkeinLine, StrandCount } from "@/types/supply";
import { calculateEffectiveCount } from "@/lib/utils/fabric-calculator";

const TENTH_MM_PER_INCH = 254;
/**
 * THR-016: what each length of floss, Kreinik or Light Effects loses, the three she has described
 * (THR-021).
 */
const INCHES_LOST_PER_CUT = 3;
const SIX_STRANDS = 6;

/**
 * Usable inches in one skein of the given length: whole cuts of the given length, never a
 * proportional share. Integer arithmetic, so a length that is an exact number of cuts stays exact.
 */
export function usableInchesPerSkein(skeinLengthMm: number, cutLengthInches: number): number {
  if (cutLengthInches <= INCHES_LOST_PER_CUT) return 0;
  const cuts = Math.floor((skeinLengthMm * 10) / (cutLengthInches * TENTH_MM_PER_INCH));
  return cuts * (cutLengthInches - INCHES_LOST_PER_CUT);
}

interface SkeinParams {
  stitchCount: number;
  strandCount: StrandCount;
  fabricCount: number; // stitches per inch (e.g., 14, 16, 18)
  overCount: 1 | 2;
  wastePercent: number; // 0-50, default 20
  line: SkeinLine;
}

/** Skeins before rounding, as a fraction of whole numbers, so that adding several stays exact. */
export interface SkeinFraction {
  numerator: bigint;
  denominator: bigint;
}

/** `usableInchesPerSkein` for a thread's line, or `null` when the line cannot be read. */
function knownUsableInches(line: SkeinLine): number | null {
  if (
    line.skeinLengthMm === null ||
    line.strandStructure === null ||
    line.cutLengthInches === null
  ) {
    return null;
  }
  const usableInches = usableInchesPerSkein(line.skeinLengthMm, line.cutLengthInches);
  // A field missing at runtime comes out as NaN, which is not above 0 and so reads unknown as well
  return usableInches > 0 ? usableInches : null;
}

function strandTermOf({ line, strandCount }: SkeinParams): number {
  return line.strandStructure === "USED_WHOLE" ? SIX_STRANDS : strandCount;
}

function needsNothing({ stitchCount, fabricCount, strandCount }: SkeinParams): boolean {
  return stitchCount <= 0 || fabricCount <= 0 || strandCount <= 0;
}

/**
 * Skeins (or spools) of one thread a project needs, or `null` when its line's length, strand
 * structure or cut is unknown — which every caller must show as unknown and count as still to buy.
 */
export function calculateSkeins(params: SkeinParams): number | null {
  const { stitchCount, fabricCount, overCount, wastePercent, line } = params;
  const usableInches = knownUsableInches(line);
  if (usableInches === null) return null;
  if (needsNothing(params)) return 0;

  const effectiveCount = calculateEffectiveCount(fabricCount, overCount);
  const wasteFactor = 1 + wastePercent / 100;
  const rawSkeins =
    (stitchCount * strandTermOf(params) * wasteFactor) / (effectiveCount * usableInches);
  return Math.ceil(rawSkeins);
}

/**
 * What `calculateSkeins` rounds up, for a thread several projects share: theirs are added first and
 * rounded once, by `roundedUpTogether`. `null` where `calculateSkeins` gives `null`.
 *
 * Added as decimals the sum can land a hair over a whole skein and buy one too many, so the formula
 * is kept in whole numbers here: over-count moves above the line, and waste is out of 100. Every
 * figure passed in must be a whole number.
 */
export function skeinsBeforeRounding(params: SkeinParams): SkeinFraction | null {
  const usableInches = knownUsableInches(params.line);
  if (usableInches === null) return null;
  if (needsNothing(params)) return { numerator: BigInt(0), denominator: BigInt(1) };

  return {
    numerator:
      BigInt(params.stitchCount) *
      BigInt(strandTermOf(params)) *
      BigInt(params.overCount) *
      BigInt(100 + params.wastePercent),
    denominator: BigInt(100) * BigInt(params.fabricCount) * BigInt(usableInches),
  };
}

/** Whole skeins for all of these together: added exactly, then rounded up once. */
export function roundedUpTogether(skeins: SkeinFraction[]): number {
  const { numerator, denominator } = skeins.reduce(
    (sum, next) => ({
      numerator: sum.numerator * next.denominator + next.numerator * sum.denominator,
      denominator: sum.denominator * next.denominator,
    }),
    { numerator: BigInt(0), denominator: BigInt(1) },
  );
  return Number((numerator + denominator - BigInt(1)) / denominator);
}
