import { describe, expect, it } from "vitest";
import { matchKey, planCatalogue } from "../../../prisma/catalogues/reconcile";

function row(id: string, code: string, fromCatalogue = false) {
  return { id, code, fromCatalogue };
}

describe("matchKey", () => {
  it("ignores case, so DMC's Blanc matches a hand-typed BLANC", () => {
    expect(matchKey("BLANC")).toBe(matchKey("Blanc"));
    expect(matchKey("ecru")).toBe(matchKey("Ecru"));
  });

  it("ignores case in a Kreinik finish letter, so 002hl matches 002HL", () => {
    expect(matchKey("002hl")).toBe(matchKey("002HL"));
  });

  it("ignores spaces inside a code, so B 5200 matches B5200 and 002 HL matches 002HL", () => {
    expect(matchKey("B 5200")).toBe(matchKey("B5200"));
    expect(matchKey("002 HL")).toBe(matchKey("002HL"));
  });

  it("keeps leading zeros, so Kreinik's 001 and a plain 1 stay two colours", () => {
    expect(matchKey("1")).not.toBe(matchKey("001"));
    expect(matchKey("05")).not.toBe(matchKey("005"));
  });

  it("keeps a finish letter, so 002 and 002HL stay two colours", () => {
    expect(matchKey("002")).not.toBe(matchKey("002HL"));
  });
});

describe("planCatalogue", () => {
  it("inserts a colour no row matches", () => {
    const plan = planCatalogue([], [{ code: "310" }]);

    expect(plan.insert).toEqual([{ code: "310" }]);
    expect(plan.moves).toEqual([]);
  });

  it("leaves a row that already carries the list's code and mark untouched", () => {
    const plan = planCatalogue([row("t1", "310", true)], [{ code: "310" }]);

    expect(plan).toEqual({ insert: [], moves: [], mark: [], unmark: [], ambiguous: [] });
  });

  it("marks a hand-entered row with the list's exact code instead of adding a second", () => {
    const plan = planCatalogue([row("beths-967", "967")], [{ code: "967" }]);

    expect(plan.insert).toEqual([]);
    expect(plan.mark).toEqual(["beths-967"]);
  });

  it("moves a near-identical hand-entered code to the list's spelling, rather than adding a second", () => {
    const plan = planCatalogue([row("t1", "b 5200")], [{ code: "B5200" }]);

    expect(plan.insert).toEqual([]);
    expect(plan.moves).toEqual([{ id: "t1", from: "b 5200", to: "B5200" }]);
  });

  it("moves the row a corrected code names as its former code", () => {
    const plan = planCatalogue(
      [row("t1", "3800", true)],
      [{ code: "3880", formerCodes: ["3800"] }],
    );

    expect(plan.insert).toEqual([]);
    expect(plan.moves).toEqual([{ id: "t1", from: "3800", to: "3880" }]);
    expect(plan.unmark).toEqual([]);
  });

  it("prefers a row with the corrected code itself over the row its former code names", () => {
    const plan = planCatalogue(
      [row("old", "3800", true), row("new", "3880")],
      [{ code: "3880", formerCodes: ["3800"] }],
    );

    expect(plan.moves).toEqual([]);
    expect(plan.mark).toEqual(["new"]);
    expect(plan.unmark).toEqual(["old"]);
  });

  it("finds nothing to do on a second run after a move", () => {
    const plan = planCatalogue(
      [row("t1", "3880", true)],
      [{ code: "3880", formerCodes: ["3800"] }],
    );

    expect(plan).toEqual({ insert: [], moves: [], mark: [], unmark: [], ambiguous: [] });
  });

  it("does not match a plain 1 to Kreinik's 001, so 001 is added beside it", () => {
    const plan = planCatalogue([row("t1", "1")], [{ code: "001" }]);

    expect(plan.insert).toEqual([{ code: "001" }]);
    expect(plan.moves).toEqual([]);
  });

  it("leaves a colour alone when two rows match it, writing neither", () => {
    const plan = planCatalogue([row("a", "b5200"), row("b", "B 5200")], [{ code: "B5200" }]);

    expect(plan.insert).toEqual([]);
    expect(plan.moves).toEqual([]);
    expect(plan.mark).toEqual([]);
    expect(plan.ambiguous).toEqual([{ code: "B5200", matches: ["b5200", "B 5200"] }]);
  });

  it("unmarks a marked row that is no longer on the list, so it can be edited again", () => {
    const plan = planCatalogue(
      [row("t868", "868", true), row("t869", "869", true)],
      [{ code: "869" }],
    );

    expect(plan.unmark).toEqual(["t868"]);
  });

  it("matches the row holding the list's exact code when a near-duplicate sits beside it", () => {
    const plan = planCatalogue([row("list", "Ecru"), row("mine", "ecru")], [{ code: "Ecru" }]);

    expect(plan.ambiguous).toEqual([]);
    expect(plan.mark).toEqual(["list"]);
    expect(plan.moves).toEqual([]);
  });

  it("never unmarks a row it left alone as ambiguous", () => {
    const plan = planCatalogue([row("a", "b5200", true), row("b", "B 5200")], [{ code: "B5200" }]);

    expect(plan.unmark).toEqual([]);
  });

  it("never touches a hand-entered row the list does not name", () => {
    const plan = planCatalogue([row("mine", "Silk 12")], [{ code: "310" }]);

    expect(plan.mark).toEqual([]);
    expect(plan.unmark).toEqual([]);
    expect(plan.moves).toEqual([]);
  });
});
