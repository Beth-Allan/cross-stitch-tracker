import { describe, expect, it } from "vitest";
import { createMockPart } from "@/__tests__/mocks";
import { lastStitchedPart, partsForLogging } from "./logging-parts";

const JANUARY = { id: "jan", name: "January" };
const FEBRUARY = { id: "feb", name: "February" };
const MARCH = { id: "mar", name: "March" };
const APRIL = { id: "apr", name: "April" };
const MAY = { id: "may", name: "May" };
const NO_FIGURES = { stitched: 0, untracked: 0, finishDay: null, size: 0, stitchCount: null };

/** A part whose newest session is the one given, or that no session names. */
function part(
  named: { id: string; name: string },
  newest?: { on: string; stitches: number; session?: string; loggedAt?: string },
  finished = false,
) {
  return createMockPart({
    ...named,
    finishedAt: finished ? new Date("2026-06-01T12:00:00Z") : null,
    sessions: newest
      ? [
          {
            stitches: newest.stitches,
            session: {
              id: newest.session ?? `session-${named.id}`,
              date: new Date(newest.on),
              createdAt: new Date(newest.loggedAt ?? "2026-05-01T12:00:00Z"),
            },
          },
        ]
      : [],
  });
}

describe("lastStitchedPart", () => {
  it("is the part the newest session names", () => {
    const parts = [
      part(JANUARY, { on: "2026-03-01", stitches: 500 }),
      part(FEBRUARY),
      part(MARCH, { on: "2026-03-09", stitches: 20 }),
    ];

    expect(lastStitchedPart(parts)?.id).toBe("mar");
  });

  it("moves to the unfinished part stitched before it once March is finished", () => {
    const parts = [
      part(JANUARY, { on: "2026-01-20", stitches: 100 }),
      part(FEBRUARY, { on: "2026-02-20", stitches: 100 }),
      part(MARCH, { on: "2026-03-09", stitches: 100 }, true),
    ];

    expect(lastStitchedPart(parts)?.id).toBe("feb");
  });

  it("is the part with the most stitches in a shared session", () => {
    const shared = { on: "2026-03-09", session: "shared" };
    const parts = [
      part(MARCH, { ...shared, stitches: 80 }),
      part(APRIL, { ...shared, stitches: 150 }),
    ];

    expect(lastStitchedPart(parts)?.id).toBe("apr");
  });

  it("is the earlier part when a shared session is a tie", () => {
    const shared = { on: "2026-03-09", session: "shared", stitches: 100 };

    expect(lastStitchedPart([part(MARCH, shared), part(APRIL, shared)])?.id).toBe("mar");
  });

  it("takes the session logged later when two are on one day", () => {
    const parts = [
      part(MARCH, { on: "2026-03-09", stitches: 10, loggedAt: "2026-03-09T20:00:00Z" }),
      part(APRIL, { on: "2026-03-09", stitches: 900, loggedAt: "2026-03-09T18:00:00Z" }),
    ];

    expect(lastStitchedPart(parts)?.id).toBe("mar");
  });

  it("is nothing when no session names a part, or only finished ones are named", () => {
    expect(lastStitchedPart([part(JANUARY), part(FEBRUARY)])).toBeNull();
    expect(
      lastStitchedPart([part(JANUARY, { on: "2026-01-20", stitches: 100 }, true), part(FEBRUARY)]),
    ).toBeNull();
    expect(lastStitchedPart([])).toBeNull();
  });
});

describe("partsForLogging", () => {
  it("puts the last part stitched first, then the unfinished in order, then the finished", () => {
    const parts = [
      part(JANUARY, { on: "2026-01-20", stitches: 100 }, true),
      part(FEBRUARY),
      part(MARCH),
      part(APRIL, { on: "2026-03-09", stitches: 100 }),
      part(MAY),
    ];

    expect(partsForLogging(parts)).toEqual([
      { ...APRIL, finished: false, ...NO_FIGURES },
      { ...FEBRUARY, finished: false, ...NO_FIGURES },
      { ...MARCH, finished: false, ...NO_FIGURES },
      { ...MAY, finished: false, ...NO_FIGURES },
      { ...JANUARY, finished: true, ...NO_FIGURES },
    ]);
  });

  it("keeps the parts' own order when none has been stitched", () => {
    const listed = partsForLogging([part(JANUARY), part(FEBRUARY), part(MARCH)]);

    expect(listed.map(({ name }) => name)).toEqual(["January", "February", "March"]);
  });
});
