import { naturalSortByCode } from "@/lib/utils/natural-sort";
import { brandWithLine } from "@/lib/utils/supply-label";
import type { ChangePartColoursInput } from "@/lib/validations/part";
import type { PartData } from "@/types/chart";
import type { ProjectDetailProps } from "./types";

/** One of the project's threads, beads or specialty items, by its row on the project's list. */
export interface ProjectColour {
  id: string;
  /** The same supply's own row in the catalogue, which the supply search finds it by */
  supplyId: string;
  code: string;
  name: string;
  /** Null when every colour on the project is one brand's, which needs no telling apart */
  brand: string | null;
  /** Null when the maker publishes no colour value */
  hexColor: string | null;
}

/** The project's colours to tick from: threads by number, then beads, then specialty items. */
export function projectColours({
  threads,
  beads,
  specialty,
}: NonNullable<ProjectDetailProps["supplies"]>): ProjectColour[] {
  const byNumber = (a: { code: string }, b: { code: string }) => naturalSortByCode(a.code, b.code);
  const colours = [
    ...threads
      .map(({ id, thread }) => ({
        id,
        supplyId: thread.id,
        code: thread.colorCode,
        name: thread.colorName,
        brand: brandWithLine(thread.brand.name, thread.line.name),
        hexColor: thread.hexColor,
      }))
      .sort(byNumber),
    ...beads
      .map(({ id, bead }) => ({
        id,
        supplyId: bead.id,
        code: bead.productCode,
        name: bead.colorName,
        brand: brandWithLine(bead.brand.name, bead.line),
        hexColor: bead.hexColor,
      }))
      .sort(byNumber),
    ...specialty
      .map(({ id, specialtyItem }) => ({
        id,
        supplyId: specialtyItem.id,
        code: specialtyItem.productCode,
        name: specialtyItem.colorName,
        brand: specialtyItem.brand.name,
        hexColor: specialtyItem.hexColor,
      }))
      .sort(byNumber),
  ];
  const oneBrand = new Set(colours.map(({ brand }) => brand)).size === 1;
  return oneBrand ? colours.map((colour) => ({ ...colour, brand: null })) : colours;
}

/** The part "Same as" copies, or null when it has no colours: a copy would only empty the other. */
export const toCopy = (part: PartData | undefined): PartData | null =>
  part && part.colourIds.length > 0 ? part : null;

/** The part before this one, to copy colours from; null for the first. */
export const partBefore = (parts: PartData[], partId: string): PartData | null =>
  toCopy(parts[parts.findIndex(({ id }) => id === partId) - 1]);

export function countText(colourIds: readonly string[], colours: ProjectColour[]): string {
  const used = colours.filter(({ id }) => colourIds.includes(id)).length;
  return `${used === 0 ? "None" : used} of the project's ${colours.length}`;
}

/** What to save: only the ticks that changed, and nothing at all where none did. */
export function colourChange(
  before: readonly string[],
  after: readonly string[],
): ChangePartColoursInput {
  const colourIds = after.filter((id) => !before.includes(id));
  const untickedColourIds = before.filter((id) => !after.includes(id));
  return {
    ...(colourIds.length > 0 && { colourIds }),
    ...(untickedColourIds.length > 0 && { untickedColourIds }),
  };
}
