import { naturalSortByCode } from "@/lib/utils/natural-sort";
import type {
  ProjectWithLines,
  SharedLine,
  StoppingSharing,
  TakingOut,
} from "@/types/shared-projects";

const KIND_ORDER: SharedLine["kind"][] = ["thread", "bead", "specialty"];

const isSameSupply = (a: SharedLine, b: SharedLine) =>
  a.kind === b.kind && a.supplyId === b.supplyId;

export const lineFor = (project: ProjectWithLines, supply: SharedLine) =>
  project.lines.find((line) => isSameSupply(line, supply));

/** What a have is counted in, in a sentence. */
export const unitOf = (kind: SharedLine["kind"]) => (kind === "thread" ? "skein" : "pack");

const isMixed = (lines: SharedLine[]) => lines.some(({ kind }) => kind !== "thread");

/** Thread first, then beads, then specialty items, each by its code. */
export const inOrder = (lines: SharedLine[]) =>
  lines.toSorted(
    (a, b) =>
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || naturalSortByCode(a.code, b.code),
  );

/**
 * The project that takes over what is in hand on another's unticked line: the first that is ticked
 * for the supply, and failing that the first that goes on sharing. Null when sharing stops with no
 * project ticked for it. Both lists are in the order the projects joined.
 */
export function whoTakesOver(
  supply: SharedLine,
  { leaving, staying }: { leaving: ProjectWithLines[]; staying: ProjectWithLines[] },
): ProjectWithLines | null {
  const candidates = staying.length > 0 ? staying : leaving;
  const ticked = candidates.find((project) => lineFor(project, supply)?.notInUse === false);
  return ticked ?? staying[0] ?? null;
}

/** What the box that takes one project out says. A ticked supply goes with it; the rest stays. */
export function takingOutFigures(project: ProjectWithLines, others: ProjectWithLines[]): TakingOut {
  const ticked = project.lines.filter(({ notInUse }) => !notInUse);
  const shown = project.lines.filter(({ notInUse, inHand }) => !notInUse || inHand > 0);

  return {
    others: others.map(({ name }) => name),
    hasFabric: project.hasFabric,
    ticked: ticked.length,
    isMixed: isMixed(shown),
    rows: inOrder(shown).map((line) => {
      const { id, label, name, hexColor, inHand, notInUse } = line;
      const onOthers = others.reduce((sum, other) => sum + (lineFor(other, line)?.inHand ?? 0), 0);
      return {
        id,
        label,
        name,
        hexColor,
        goes: notInUse ? 0 : inHand,
        stays: notInUse ? onOthers + inHand : onOthers,
      };
    }),
  };
}

/** What the box that stops sharing says. */
export function stoppingFigures(projects: ProjectWithLines[]): StoppingSharing {
  const lines = projects.flatMap((project) => project.lines);
  const nobodys = lines.filter(
    (line) => line.inHand > 0 && !whoTakesOver(line, { leaving: projects, staying: [] }),
  );
  const oncePerSupply = nobodys.filter(
    (line, index) => nobodys.findIndex((each) => isSameSupply(each, line)) === index,
  );

  return {
    projects: projects.map(({ name }) => name),
    hasFabric: projects.some(({ hasFabric }) => hasFabric),
    isMixed: isMixed(lines),
    unrecorded: inOrder(oncePerSupply).map((line) => ({
      id: line.id,
      label: line.label,
      name: line.name,
      inHand: nobodys
        .filter((each) => isSameSupply(each, line))
        .reduce((sum, { inHand }) => sum + inHand, 0),
      unit: unitOf(line.kind),
    })),
  };
}
