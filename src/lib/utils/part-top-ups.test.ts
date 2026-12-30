import { describe, expect, it } from "vitest";
import { partTopUps, type TopUpPart, type TopUpSession } from "./part-top-ups";

const EDMONTON = "America/Edmonton";
const NO_PART = null;

function part(id: string, overrides: Partial<TopUpPart> = {}): TopUpPart {
  return {
    id,
    stitchCount: 1000,
    stitchesWide: null,
    stitchesHigh: null,
    finishedAt: null,
    finishDate: null,
    ...overrides,
  };
}

function finished(id: string, day: string, overrides: Partial<TopUpPart> = {}) {
  return part(id, {
    finishedAt: new Date("2026-12-29T19:00:00Z"),
    finishDate: new Date(`${day}T00:00:00Z`),
    ...overrides,
  });
}

/** One session, given to one part or to none. */
function session(date: string, stitchCount: number, partId: string | null): TopUpSession {
  return {
    date: new Date(`${date}T00:00:00Z`),
    stitchCount,
    parts: partId === null ? [] : [{ partId, stitches: stitchCount }],
  };
}

function topUps(parts: TopUpPart[], sessions: TopUpSession[], startingStitches = 0) {
  return Object.fromEntries(partTopUps({ startingStitches, parts, sessions, timeZone: EDMONTON }));
}

describe("partTopUps", () => {
  it("makes up what a finished part's sessions fell short by", () => {
    expect(topUps([finished("a", "2026-01-31")], [session("2026-01-10", 850, "a")])).toEqual({
      a: 150,
    });
  });

  it("tops up nothing for an unfinished part, an unsized one, or one logged in full", () => {
    expect(
      topUps(
        [
          part("a"),
          finished("b", "2026-01-31", { stitchCount: null }),
          finished("c", "2026-01-31"),
        ],
        [session("2026-01-10", 400, "a"), session("2026-01-11", 1000, "c")],
      ),
    ).toEqual({});
  });

  it("tops up nothing for a part with only a width × height, until it has a count", () => {
    const frame = { stitchCount: null, stitchesWide: 40, stitchesHigh: 30 };
    const logged = [session("2026-01-10", 500, "a")];
    expect(topUps([finished("a", "2026-01-31", frame)], logged)).toEqual({});
    expect(topUps([finished("a", "2026-01-31", { ...frame, stitchCount: 600 })], logged)).toEqual({
      a: 100,
    });
  });

  it("lets nothing logged past a width × height cover another part", () => {
    const byDimensions = part("a", { stitchCount: null, stitchesWide: 50, stitchesHigh: 60 });
    expect(
      topUps([byDimensions, finished("b", "2026-01-31")], [session("2026-01-10", 3500, "a")]),
    ).toEqual({ b: 1000 });
  });

  it("lets nothing logged to a part with no size at all cover another part", () => {
    const unsized = part("b", { stitchCount: null });
    expect(
      topUps([finished("a", "2026-01-31"), unsized], [session("2026-01-10", 400, "b")]),
    ).toEqual({ a: 1000 });
  });

  it("leaves a top-up alone when stitches are given to no part after the finish", () => {
    expect(
      topUps(
        [finished("a", "2026-01-31")],
        [session("2026-01-10", 850, "a"), session("2026-02-03", 150, NO_PART)],
      ),
    ).toEqual({ a: 150 });
  });

  it("counts a session dated on the finish day itself as before it", () => {
    expect(
      topUps(
        [finished("a", "2026-01-31")],
        [session("2026-01-10", 850, "a"), session("2026-01-31", 100, NO_PART)],
      ),
    ).toEqual({ a: 50 });
  });

  it("lets 5,000 given to no part cover five finished parts, once each", () => {
    const five = ["a", "b", "c", "d", "e"].map((id) => finished(id, "2026-01-31"));
    expect(topUps(five, [session("2026-01-10", 5000, NO_PART)])).toEqual({});
    expect(topUps(five, [session("2026-01-10", 4200, NO_PART)])).toEqual({ e: 800 });
  });

  it("lets what one part was logged past its size cover the others", () => {
    const five = ["a", "b", "c", "d", "e"].map((id) => finished(id, "2026-01-31"));
    expect(topUps(five, [session("2026-01-10", 5000, "a")])).toEqual({});
  });

  it("does not count an extra logged after the finish", () => {
    expect(
      topUps([finished("a", "2026-01-31"), part("b")], [session("2026-03-05", 1500, "b")]),
    ).toEqual({ a: 1000 });
  });

  it("takes starting stitches as already covering a finished part", () => {
    expect(topUps([finished("a", "2026-01-31")], [], 700)).toEqual({ a: 300 });
  });

  it("takes the parts in the order they were finished, not the order they are listed", () => {
    const sessions = [session("2026-01-10", 600, NO_PART), session("2026-02-10", 700, NO_PART)];
    expect(
      topUps([finished("later", "2026-02-28"), finished("earlier", "2026-01-31")], sessions),
    ).toEqual({ earlier: 400, later: 300 });
  });

  it("covers the one marked first when two were finished on one day", () => {
    const markedAt = (time: string) => ({ finishedAt: new Date(`2026-02-02T${time}Z`) });
    expect(
      topUps(
        [
          finished("second", "2026-01-31", markedAt("19:05:00")),
          finished("first", "2026-01-31", markedAt("19:00:00")),
        ],
        [session("2026-01-10", 1300, NO_PART)],
      ),
    ).toEqual({ second: 700 });
  });

  it("uses the day it was marked, on her calendar, when there is no finish date", () => {
    // 04:30 on Feb 1 in UTC is still the evening of Jan 31 in Edmonton
    const undated = part("a", { finishedAt: new Date("2026-02-01T04:30:00Z") });
    expect(topUps([undated], [session("2026-02-01", 1000, NO_PART)])).toEqual({ a: 1000 });
    expect(topUps([undated], [session("2026-01-31", 1000, NO_PART)])).toEqual({});
  });

  it("counts only the part of a shared session given to no part", () => {
    const shared: TopUpSession = {
      date: new Date("2026-01-10T00:00:00Z"),
      stitchCount: 230,
      parts: [{ partId: "a", stitches: 150 }],
    };
    expect(topUps([finished("a", "2026-01-31")], [shared])).toEqual({ a: 770 });
  });
});
