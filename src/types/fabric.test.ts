import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FABRIC_COLOR_FAMILIES, FABRIC_COLOR_TYPES, FABRIC_TYPES } from "./fabric";

const MIGRATIONS = join(process.cwd(), "prisma/migrations");

/** The values the newest migration naming this check lets the database hold. */
function valuesTheDatabaseAccepts(constraint: string): string[] {
  const added = new RegExp(`ADD CONSTRAINT "${constraint}" CHECK \\("\\w+" IN \\(([^)]*)\\)\\)`);
  const lists = readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .flatMap((name) => {
      const sql = readFileSync(join(MIGRATIONS, name, "migration.sql"), "utf8");
      return added.exec(sql)?.[1] ?? [];
    });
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
