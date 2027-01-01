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

/** The pieces more than one project is on, each once, in the order of the projects on them. */
export function piecesWithSeveral(projects: Pick<SharedProject, "fabric">[]): SharedPiece[] {
  const pieces = new Map<string, SharedPiece>();
  for (const { fabric } of projects) {
    if (fabric && fabric.projects.length > 1) pieces.set(fabric.id, fabric);
  }
  return [...pieces.values()];
}
