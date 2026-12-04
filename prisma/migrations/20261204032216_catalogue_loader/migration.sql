/*
  The catalogue loader's schema, and the discontinued mark's data.

  A thread's or bead's colour value and colour family may be null, for a maker that publishes no
  colour (Kreinik, Mill Hill, Anchor's are screen guesses). A bead gains its line as plain text. A
  thread gains the discontinued mark and a free-text substitute note. No row is made null here: the
  first rows with no colour arrive with the Kreinik catalogue, one deploy later, once the code that
  can show an empty swatch is live. Nothing below is visible to the code this replaces, which never
  names the new columns.

  Then two data steps, both safe to run on a database that lacks what they look for:
  1. Kreinik's fourth line, "Size not listed", for the discontinued colours Kreinik gives no size.
  2. The mark on the DMC colours that already exist. The catalogue loader only ever inserts, so a
     mark on an existing row is this migration's to write and no one else's; the DMC fixture carries
     the same seven for a fresh database, where this runs before the seed and finds nothing.
*/

BEGIN;

-- AlterTable
ALTER TABLE "Bead" ADD COLUMN     "line" TEXT,
ALTER COLUMN "hexColor" DROP NOT NULL,
ALTER COLUMN "colorFamily" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Thread" ADD COLUMN     "discontinued" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "substituteNote" TEXT,
ALTER COLUMN "hexColor" DROP NOT NULL,
ALTER COLUMN "colorFamily" DROP NOT NULL;

-- 1. "Size not listed": no known length (THR-011), used whole like every Kreinik line (THR-013),
--    cut at about 15 inches like every Kreinik line (THR-016). Its three sibling lines are left as
--    they are.
INSERT INTO "ThreadLine" ("id", "brandId", "name", "skeinLengthMm", "strandStructure", "cutLengthInches", "updatedAt")
SELECT gen_random_uuid()::text, b."id", 'Size not listed', NULL, 'USED_WHOLE'::"StrandStructure", 15, CURRENT_TIMESTAMP
FROM "SupplyBrand" b
WHERE lower(b."name") = 'kreinik' AND b."supplyType" = 'THREAD'
ON CONFLICT ("brandId", "name") DO NOTHING;

-- 2. Seven colours every stitchers' list names as discontinued in 2015, each with the replacement
--    all of them give, and Beth's own 3887 with the two she named. Not 868, which DMC says never
--    existed.
UPDATE "Thread" t
SET "discontinued" = true, "substituteNote" = mark."note"
FROM (
  VALUES
    ('504',  'Usual swap: 3813'),
    ('731',  'Usual swap: 732'),
    ('776',  'Usual swap: 3326'),
    ('781',  'Usual swap: 782'),
    ('806',  'Usual swap: 3760'),
    ('971',  'Usual swap: 740'),
    ('3773', 'Usual swap: 407'),
    ('3887', 'Usual swap: 3837 or 208')
) AS mark("code", "note")
JOIN "SupplyBrand" b ON lower(b."name") = 'dmc' AND b."supplyType" = 'THREAD'
WHERE t."brandId" = b."id" AND t."colorCode" = mark."code";

COMMIT;
