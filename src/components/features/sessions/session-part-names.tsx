import { Fragment } from "react";
import { formatNumber } from "@/lib/utils/format-number";
import { sumOfStitches } from "@/lib/utils/session-parts";
import type { LoggingPart, StitchSessionRow } from "@/types/session";

type PartedSession = Pick<StitchSessionRow, "stitchCount" | "parts">;

/** The parts a session was for, by name, with the stitches each one got. */
export function partsOfSession(session: PartedSession, projectParts: LoggingPart[]) {
  return session.parts.flatMap(({ partId, stitches }) => {
    const part = projectParts.find(({ id }) => id === partId);
    return part ? [{ id: partId, name: part.name, stitches }] : [];
  });
}

/** What is left of a session once its parts have theirs. */
export function stitchesForNoPart(session: PartedSession, projectParts: LoggingPart[]): number {
  return session.stitchCount - sumOfStitches(partsOfSession(session, projectParts));
}

/**
 * The parts a session was for, with each one's stitches where it was shared. Nothing on a project
 * that has no parts.
 */
export function SessionPartNames({
  session,
  projectParts,
}: {
  session: PartedSession;
  projectParts: LoggingPart[];
}) {
  if (projectParts.length === 0) return null;

  const given = partsOfSession(session, projectParts);
  if (given.length === 0) return <span className="text-muted-foreground">No part</span>;

  const left = stitchesForNoPart(session, projectParts);
  if (given.length === 1 && left <= 0) return given[0].name;

  return (
    <>
      {given.map(({ id, name, stitches }, index) => (
        <Fragment key={id}>
          {index > 0 && <Separator />}
          <span>
            {name}
            <Stitches count={stitches} />
          </span>
        </Fragment>
      ))}
      {left > 0 && (
        <>
          <Separator />
          <span className="text-muted-foreground">
            No part
            <Stitches count={left} />
          </span>
        </>
      )}
    </>
  );
}

function Separator() {
  return <span className="text-muted-foreground"> · </span>;
}

/** Held to its name by a space that cannot break, so a narrow column never strands the number. */
function Stitches({ count }: { count: number }) {
  return (
    <>
      {"\u00a0"}
      <span className="text-muted-foreground font-mono text-xs tabular-nums">
        {formatNumber(count)}
      </span>
    </>
  );
}
