/*
  DMC's second thread line, "Light Effects" (Beth's ruling, 2026-12-13): the same 8 m skein of six
  strands as DMC's ordinary floss, cut at about 15 inches, of which about 12 is stitched (THR-021).
  The cut is a property of the line, so her shorter cut needs a line of its own. No colour arrives
  here; a later fixture files them on this line by its exact name.

  It changes nothing unless there is exactly one DMC thread brand (case aside), holding its unnamed
  line, and no line of this name yet. So it is safe on a fresh database, where DMC does not exist
  when migrations run (`prisma/catalogues/seed-brands.ts` creates both lines there), and a second
  run finds the line already made.

  From here DMC has several lines, so a thread typed by hand under DMC, or moved to DMC, is refused
  until the brand form can ask which line it belongs to. Quick-add files under "Custom (Thread)" and
  is not affected; Beth accepted that pause in the same ruling.
*/

BEGIN;

INSERT INTO "ThreadLine" ("id", "brandId", "name", "skeinLengthMm", "strandStructure", "cutLengthInches", "updatedAt")
SELECT gen_random_uuid()::text, b."id", 'Light Effects', 8000, 'SIX_STRAND'::"StrandStructure", 15, CURRENT_TIMESTAMP
FROM "SupplyBrand" b
WHERE lower(b."name") = 'dmc'
  AND b."supplyType" = 'THREAD'
  AND (SELECT count(*) FROM "SupplyBrand" d WHERE lower(d."name") = 'dmc' AND d."supplyType" = 'THREAD') = 1
  AND EXISTS (SELECT 1 FROM "ThreadLine" l WHERE l."brandId" = b."id" AND l."name" = '')
  AND NOT EXISTS (SELECT 1 FROM "ThreadLine" l WHERE l."brandId" = b."id" AND l."name" = 'Light Effects');

COMMIT;
