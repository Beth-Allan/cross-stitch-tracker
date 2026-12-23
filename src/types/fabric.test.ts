import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FABRIC_COLOR_FAMILIES, FABRIC_COLOR_TYPES, FABRIC_TYPES } from "./fabric";

const MIGRATIONS = join(process.cwd(), "prisma/migrations");

/** The values the database holds this column to, once every migration has run; none if unchecked. */
function valuesTheDatabaseAccepts(constraint: string): string[] {
  const addedOrDropped = new RegExp(
    `ADD CONSTRAINT "${constraint}" CHECK \\("\\w+" IN \\(([^)]*)\\)\\)` +
      `|DROP CONSTRAINT (?:IF EXISTS )?"${constraint}"`,
    "g",
  );
  const lists = readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((name) => readFileSync(join(MIGRATIONS, name, "migration.sql"), "utf8"))
    .flatMap((sql) => [...sql.matchAll(addedOrDropped)].map((match) => match[1] ?? ""));
  return [...(lists.at(-1) ?? "").matchAll(/'([^']*)'/g)].map((match) => match[1]);
}

// A value added to the app's list alone would be offered in the form and refused on save.
describe("the fabric lists and the database's checks", () => {
  it.each([
    { constraint: "Fabric_type_check", offered: FABRIC_TYPES },
    { constraint: "Fabric_colorFamily_check", offered: FABRIC_COLOR_FAMILIES },
    { constraint: "Fabric_colorType_check", offered: FABRIC_COLOR_TYPES },
  ])("$constraint accepts exactly what the app offers", ({ constraint, offered }) => {
    expect(valuesTheDatabaseAccepts(constraint).sort()).toEqual([...offered].sort());
  });
});
