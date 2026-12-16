/*
  The discontinued mark on a bead, as a thread has: a mark and a free-text substitute note, the
  note on Beth's word. Nothing below is visible to the code this replaces, which never names the
  new columns.

  Then the mark on the 22 Mill Hill beads on the 2010 sheet and gone from the 2026 one, where they
  already exist. The catalogue loader only ever inserts, so a mark on an existing row is this
  migration's to write and no one else's; `mill-hill-beads.json` carries the same 22 for a fresh
  database, where this runs before the seed and finds nothing. It runs once, so a bead Beth
  unticks later stays unticked. Mill Hill names no substitutes, so no note is written.
*/

BEGIN;

-- AlterTable
ALTER TABLE "Bead" ADD COLUMN     "discontinued" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "substituteNote" TEXT;

UPDATE "Bead" bead
SET "discontinued" = true
FROM "SupplyBrand" b
WHERE lower(b."name") = 'mill hill' AND b."supplyType" = 'BEAD'
  AND bead."brandId" = b."id"
  AND bead."productCode" IN (
    '02037', '02043', '02044', '02057', '02075', '02083', '02086', '02093', '02094',
    '03040', '03052', '03060', '03063',
    '62035',
    '72003', '72005', '72006', '72008', '72009', '72035',
    '10056', '10115'
  );

COMMIT;
