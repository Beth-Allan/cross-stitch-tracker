/** The two units Beth gives a skein's length in (THR-008 to THR-010, THR-012). */
export const SKEIN_LENGTH_UNITS = ["m", "yd"] as const;
export type SkeinLengthUnit = (typeof SKEIN_LENGTH_UNITS)[number];

const MM_PER_UNIT: Record<SkeinLengthUnit, number> = { m: 1000, yd: 914.4 };

/** A length typed in metres or yards, as the whole millimetres `ThreadLine.skeinLengthMm` holds. */
export function skeinLengthToMm(value: number, unit: SkeinLengthUnit): number {
  return Math.round(value * MM_PER_UNIT[unit]);
}

/**
 * A saved length as the brand form shows it. The unit it was typed in is not saved, so it is read
 * back from the figure: metres when it is a round number of them (to a tenth), yards when a tenth
 * of a yard gives exactly the saved millimetres, and metres to the millimetre otherwise.
 */
export function skeinLengthForDisplay(skeinLengthMm: number | null): {
  value: string;
  unit: SkeinLengthUnit;
} {
  if (skeinLengthMm === null) return { value: "", unit: "m" };
  if (skeinLengthMm % 100 === 0) return { value: String(skeinLengthMm / 1000), unit: "m" };
  const yards = Math.round((skeinLengthMm / MM_PER_UNIT.yd) * 10) / 10;
  if (skeinLengthToMm(yards, "yd") === skeinLengthMm) return { value: String(yards), unit: "yd" };
  return { value: String(skeinLengthMm / 1000), unit: "m" };
}
