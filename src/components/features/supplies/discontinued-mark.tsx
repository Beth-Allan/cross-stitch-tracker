import { Badge } from "@/components/ui/badge";

interface DiscontinuedMarkProps {
  discontinued: boolean;
  /** Free text, shown exactly as stored; kept but hidden while the thread is unmarked. */
  substituteNote?: string | null;
  /** For a surface too small for the note (the grid card): the word alone. */
  wordOnly?: boolean;
}

/**
 * The discontinued mark: the word in an outline badge, and the substitute note under the
 * colour's name. The word carries the meaning, never colour alone. Returns two siblings so the badge
 * sits beside the name and the note breaks onto its own line: place it in a `flex flex-wrap` row
 * after the name.
 */
export function DiscontinuedMark({
  discontinued,
  substituteNote,
  wordOnly,
}: DiscontinuedMarkProps) {
  if (!discontinued) return null;
  return (
    <>
      <Badge variant="outline">Discontinued</Badge>
      {!wordOnly && substituteNote && (
        <span className="text-muted-foreground min-w-0 basis-full text-xs break-words">
          {substituteNote}
        </span>
      )}
    </>
  );
}

interface DiscontinuedLineProps {
  /** Absent on a bead, a specialty item, and a row saved before rows carried the mark. */
  discontinued?: boolean;
  substituteNote?: string | null;
}

/**
 * The mark on a line of its own, for a row whose name truncates on one line: the note then wraps
 * under the word rather than being cut off or widening the row. Renders nothing when unmarked.
 */
export function DiscontinuedLine({ discontinued, substituteNote }: DiscontinuedLineProps) {
  if (!discontinued) return null;
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <DiscontinuedMark discontinued substituteNote={substituteNote} />
    </span>
  );
}
