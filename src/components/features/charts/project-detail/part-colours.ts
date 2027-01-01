import { colourStitches } from "@/lib/utils/colour-stitches";
import type { SupplyLine } from "@/lib/utils/kitting";
import { naturalSortByCode } from "@/lib/utils/natural-sort";
import { brandWithLine } from "@/lib/utils/supply-label";
import type { ChangePartColoursInput } from "@/lib/validations/part";
import type { PartData } from "@/types/chart";
import type { SharedSupplyRow } from "@/types/shared-projects";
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
  /** Only a thread's skeins are worked out from stitches */
  takesStitches: boolean;
}

/** What a part says of the project's colours: the ticked ones, and the stitches typed for them. */
export interface PartColours {
  ids: readonly string[];
  /** May still hold a colour she has unticked, so that ticking it again brings its figure back */
  stitches: Readonly<Record<string, number>>;
}

export const coloursOf = (part: PartData): PartColours => ({
  ids: part.colourIds,
  stitches: part.colourStitches,
});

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
        takesStitches: true,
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
        takesStitches: false,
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
        takesStitches: false,
      }))
      .sort(byNumber),
  ];
  const oneBrand = new Set(colours.map(({ brand }) => brand)).size === 1;
  return oneBrand ? colours.map((colour) => ({ ...colour, brand: null })) : colours;
}

type Supplies = NonNullable<ProjectDetailProps["supplies"]>;

export type ProjectParts = Pick<
  NonNullable<ProjectDetailProps["chart"]["project"]>,
  "parts" | "partsExpected"
>;

/** What a thread's stitches are read from besides its parts */
export type PartThread = Pick<
  Supplies["threads"][number],
  "id" | "stitchCount" | "isNeedOverridden"
>;

/** A thread's stitches, by the parts it is ticked on and how many parts she expects. */
export function threadStitches(thread: PartThread, { parts, partsExpected }: ProjectParts) {
  const partCounts = parts
    .filter(({ colourIds }) => colourIds.includes(thread.id))
    .map((part) => part.colourStitches[thread.id] ?? null);
  return colourStitches({ ...thread, partCounts }, { partsIn: parts.length, partsExpected });
}

/**
 * The supplies the project uses, and its parts with those alone ticked: what every part of its page
 * but the Supplies tab reads. A part keeps its tick and stitches for a colour left out here, so a
 * change must be worked out from these parts, or it would take that tick away.
 */
export function coloursInUse(supplies: Supplies, parts: PartData[]) {
  const isUsed = ({ notInUse }: { notInUse: boolean }) => !notInUse;
  const unusedIds = new Set(
    [...supplies.threads, ...supplies.beads, ...supplies.specialty]
      .filter((line) => !isUsed(line))
      .map(({ id }) => id),
  );
  return {
    supplies: {
      threads: supplies.threads.filter(isUsed),
      beads: supplies.beads.filter(isUsed),
      specialty: supplies.specialty.filter(isUsed),
    },
    parts: parts.map((part) => ({
      ...part,
      colourIds: part.colourIds.filter((id) => !unusedIds.has(id)),
      colourStitches: Object.fromEntries(
        Object.entries(part.colourStitches).filter(([id]) => !unusedIds.has(id)),
      ),
    })),
  };
}

/** A supply's figures on the list the shared projects have, if it is there. */
export const sharedRowOf = (
  sharedSupplies: SharedSupplyRow[] | null,
  kind: SharedSupplyRow["kind"],
  supplyId: string,
) => sharedSupplies?.find((each) => each.kind === kind && each.supplyId === supplyId);

/**
 * The supplies as the kitting rule reads them: a need that is only so far is still to buy, and on a
 * project that shares supplies each line has the need and have of them all. A line missing from the
 * shared list was added since that was read, and goes by its own.
 */
export function suppliesToKit(
  supplies: Supplies,
  project: ProjectParts,
  sharedSupplies: SharedSupplyRow[] | null,
) {
  const figuresOf = (kind: SharedSupplyRow["kind"], id: string, own: SupplyLine): SupplyLine => {
    const shared = sharedRowOf(sharedSupplies, kind, id);
    if (!shared) return own;
    const { need, have, soFar } = shared;
    return { quantityRequired: need, quantityAcquired: have, soFar: soFar[0] };
  };
  return {
    threads: supplies.threads.map((line) =>
      figuresOf("thread", line.threadId, { ...line, soFar: threadStitches(line, project).soFar }),
    ),
    beads: supplies.beads.map((line) => figuresOf("bead", line.beadId, line)),
    specialty: supplies.specialty.map((line) => figuresOf("specialty", line.specialtyItemId, line)),
  };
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

/** Whether these ticks would take away stitches she typed, which one tap never does unasked. */
export function dropsStitches({ ids, stitches }: PartColours, newIds: readonly string[]): boolean {
  return ids.some((id) => stitches[id] !== undefined && !newIds.includes(id));
}

/** What to save: only the ticks and stitches that changed, and nothing at all where none did. */
export function colourChange(before: PartColours, after: PartColours): ChangePartColoursInput {
  const colourIds = after.ids.filter((id) => !before.ids.includes(id));
  const untickedColourIds = before.ids.filter((id) => !after.ids.includes(id));
  const savedCount = (id: string) => (before.ids.includes(id) ? before.stitches[id] : undefined);
  const stitches = after.ids
    .filter((id) => after.stitches[id] !== savedCount(id))
    .map((id) => ({ colourId: id, stitchCount: after.stitches[id] ?? null }));
  return {
    ...(colourIds.length > 0 && { colourIds }),
    ...(untickedColourIds.length > 0 && { untickedColourIds }),
    ...(stitches.length > 0 && { stitches }),
  };
}
