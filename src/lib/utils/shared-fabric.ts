import type { FabricOption } from "@/components/features/supply-table/types";
import { nameList } from "@/lib/utils/shared-projects";
import type { SharedPiece, SharedProject } from "@/types/shared-projects";

/** A piece's size, `18" x 27"`, or null until both edges are known. */
export function pieceSize({
  shortestEdgeInches,
  longestEdgeInches,
}: Pick<SharedPiece, "shortestEdgeInches" | "longestEdgeInches">): string | null {
  const isMeasured = shortestEdgeInches > 0 && longestEdgeInches > 0;
  return isMeasured ? `${shortestEdgeInches}" x ${longestEdgeInches}"` : null;
}

/** A piece's count, type and size: `14ct Aida · 8" x 8"`. The size is left out until both edges are known. */
export function pieceSpec(piece: SharedPiece): string {
  const size = pieceSize(piece);
  return `${piece.count}ct ${piece.type}${size ? ` · ${size}` : ""}`;
}

/** What shared projects share, in one line, read from the piece each is on. */
export function whatIsShared(projects: Pick<SharedProject, "fabric">[]): string {
  const pieces = projects.map(({ fabric }) => fabric);
  const first = pieces[0];
  if (first && pieces.every((piece) => piece?.id === first.id)) {
    return "One supply list and one piece of fabric";
  }
  if (pieces.every((piece) => piece?.projects.length === 1)) {
    return "One supply list, a piece of fabric each";
  }
  return "One supply list";
}

/** The pieces these projects are on, each once, in the order of the projects on them. */
export function piecesOf(projects: Pick<SharedProject, "fabric">[]): SharedPiece[] {
  const pieces = new Map<string, SharedPiece>();
  for (const { fabric } of projects) {
    if (fabric) pieces.set(fabric.id, fabric);
  }
  return [...pieces.values()];
}

/** The pieces more than one project is on, each once, in the order of the projects on them. */
export function piecesWithSeveral(projects: Pick<SharedProject, "fabric">[]): SharedPiece[] {
  return piecesOf(projects).filter((piece) => piece.projects.length > 1);
}

/** What a design comes to on a shared piece. Whether it fits beside the others is hers to judge. */
export const sizeOnSharedPiece = (designName: string, sizeOnIt: string): string =>
  `${designName} would be ${sizeOnIt}, with no margin added. ${FIT_NOT_CHECKED}`;

export const FIT_NOT_CHECKED = "The app doesn't check a shared piece for fit.";

type PieceToPick = Pick<SharedPiece, "id" | "name" | "brand" | "count" | "type">;

/**
 * What a fabric picker offers: first the pieces another project is on, each naming who, then the
 * rest. `shared` is the pieces its shared projects are on. The project's own piece can be in both
 * lists, and counts as shared only while another project is on it too.
 */
export function fabricPickerOptions({
  shared,
  spare,
  label,
  projectId,
}: {
  shared: SharedPiece[];
  spare: (Omit<PieceToPick, "brand"> & { brand: { name: string } })[];
  label: (piece: PieceToPick) => string;
  /** Left out for a project not saved yet */
  projectId?: string;
}): FabricOption[] {
  const option = (piece: PieceToPick) => ({
    value: piece.id,
    label: label(piece),
    count: piece.count,
  });
  const withOthers = shared.flatMap((piece) => {
    const others = piece.projects.filter(({ id }) => id !== projectId).map(({ name }) => name);
    if (others.length === 0) return [];
    const note = ["Shared piece", pieceSize(piece), `with ${nameList(others)}`];
    return [{ ...option(piece), sharedNote: note.filter(Boolean).join(" · ") }];
  });
  const isListed = new Set(withOthers.map(({ value }) => value));

  return [
    ...withOthers,
    ...spare
      .filter(({ id }) => !isListed.has(id))
      .map((piece) => option({ ...piece, brand: piece.brand.name })),
  ];
}
