/**
 * The shape of a catalogue fixture in `prisma/fixtures/`: a self-describing file that names its
 * maker, its supply type and, for threads, the line each colour belongs to. A fixture is a
 * boundary like any form, so its rows are parsed with the same rules the app's own forms use
 * (`threadSchema`, `beadSchema`, `supplyBrandSchema`), less the brand id the loader resolves.
 *
 * Objects are strict: a misspelled key is an error, never a field silently dropped on the way in.
 */
import { z } from "zod";
import { beadSchema, supplyBrandSchema, threadSchema } from "../../src/lib/validations/supply";

const substituteNote = z.string().trim().min(1).max(300);

const fixtureThread = threadSchema
  .omit({ brandId: true })
  .extend({ discontinued: z.boolean().optional(), substituteNote: substituteNote.optional() })
  .strict();

const fixtureBead = beadSchema
  .omit({ brandId: true })
  .extend({ line: z.string().trim().min(1).max(200).optional() })
  .strict();

const fixtureLine = z
  .object({
    /** Exactly as the line is named in the app; blank for a brand's only, unnamed line. */
    line: z.string().trim().max(200),
    threads: z.array(fixtureThread),
  })
  .strict();

function duplicatesOf(values: string[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

const threadFixture = z
  .object({
    brand: supplyBrandSchema.shape.name,
    supplyType: z.literal("THREAD"),
    lines: z.array(fixtureLine).min(1),
  })
  .strict()
  .superRefine((fixture, ctx) => {
    for (const name of duplicatesOf(fixture.lines.map((line) => line.line))) {
      ctx.addIssue({ code: "custom", path: ["lines"], message: `line "${name}" appears twice` });
    }
    fixture.lines.forEach((line, index) => {
      for (const code of duplicatesOf(line.threads.map((thread) => thread.colorCode))) {
        ctx.addIssue({
          code: "custom",
          path: ["lines", index, "threads"],
          message: `code "${code}" appears twice in line "${line.line}"`,
        });
      }
    });
  });

const beadFixture = z
  .object({
    brand: supplyBrandSchema.shape.name,
    supplyType: z.literal("BEAD"),
    beads: z.array(fixtureBead),
  })
  .strict()
  .superRefine((fixture, ctx) => {
    for (const code of duplicatesOf(fixture.beads.map((bead) => bead.productCode))) {
      ctx.addIssue({ code: "custom", path: ["beads"], message: `code "${code}" appears twice` });
    }
  });

export const catalogueFixtureSchema = z.discriminatedUnion("supplyType", [
  threadFixture,
  beadFixture,
]);

export type CatalogueFixture = z.output<typeof catalogueFixtureSchema>;
