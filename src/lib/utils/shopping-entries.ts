import type {
  SharedShoppingEntry,
  SharedShoppingNeed,
  ShoppingCartProject,
  ShoppingList,
} from "@/types/dashboard";
import type { ShoppingEntry, ShoppingFabricLine, ShoppingLine } from "@/types/shopping";

/** A list's lines, shared projects' first, each naming the entry it is bought for. */
export interface ShoppingLines {
  threads: ShoppingLine[];
  beads: ShoppingLine[];
  specialty: ShoppingLine[];
  fabrics: ShoppingFabricLine[];
}

function sharedLines(
  shared: SharedShoppingEntry[],
  kind: "threads" | "beads" | "specialty",
): ShoppingLine[] {
  return shared.flatMap(({ sharedProjectsId, name, projects, [kind]: needs }) =>
    needs.map((need: SharedShoppingNeed) => ({
      ...need,
      junctionId: `${sharedProjectsId}:${need.supplyId}`,
      projectId: sharedProjectsId,
      projectName: name,
      isShared: true,
      // With one project sharing, its reason comes without a name, and the line's is not its own
      soFar:
        need.soFar && projects.length === 1 ? `${projects[0].name}: ${need.soFar}` : need.soFar,
    })),
  );
}

export function shoppingLines({ unshared, shared }: ShoppingList): ShoppingLines {
  return {
    threads: [...sharedLines(shared, "threads"), ...unshared.threads],
    beads: [...sharedLines(shared, "beads"), ...unshared.beads],
    specialty: [...sharedLines(shared, "specialty"), ...unshared.specialty],
    fabrics: [
      ...shared.flatMap(({ sharedProjectsId, name, fabrics }) =>
        fabrics.map((fabric) => ({ ...fabric, sharedIn: { id: sharedProjectsId, name } })),
      ),
      ...unshared.fabrics,
    ],
  };
}

export function sharedNeedsAnything(entry: SharedShoppingEntry): boolean {
  return [entry.threads, entry.beads, entry.specialty, entry.fabrics].some(
    (needs) => needs.length > 0,
  );
}

export function shoppingEntries(
  shared: SharedShoppingEntry[],
  projects: ShoppingCartProject[],
): ShoppingEntry[] {
  return [
    ...shared.map(({ sharedProjectsId, name, projects }) => ({
      id: sharedProjectsId,
      name,
      isShared: true,
      projects: projects.map(({ id, name }) => ({ id, name })),
    })),
    ...projects.map(({ projectId, projectName }) => ({
      id: projectId,
      name: projectName,
      isShared: false,
      projects: [{ id: projectId, name: projectName }],
    })),
  ];
}

/** How many projects these entries stand for, each shared one counted. */
export function countProjects(entries: ShoppingEntry[]): number {
  return entries.reduce((sum, { projects }) => sum + projects.length, 0);
}
